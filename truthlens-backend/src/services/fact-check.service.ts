import { FactCheckClient } from "../clients/fact-check.client";
import { AnalyzeInputType } from "../dto/analyze-request.dto";
import { FactCheckVerdict } from "../dto/analyze-response.dto";
import { extractDomain } from "../utils/url.util";
import {
  FactCheckAnalysisResult,
  FactCheckVerdictCounts,
  GoogleFactCheckClaim,
  StandardizedFactCheckClaim,
} from "./fact-check.types";

export interface FactCheckService {
  findClaims(
    type: AnalyzeInputType,
    content: string
  ): Promise<FactCheckAnalysisResult>;
}

/**
 * Publisher-specific ratings are highly non-standard.
 * This dictionary maps common phrases into our internal verdict enum.
 * The list intentionally includes mixed wording from PolitiFact, Snopes,
 * Reuters, Washington Post Fact Checker (Pinocchio), and others.
 */
const RATING_NORMALIZATION_TABLE: Array<{
  pattern: RegExp;
  verdict: FactCheckVerdict;
}> = [
  { pattern: /\bpants on fire\b/i, verdict: "false" },
  { pattern: /\bfour pinocchios\b/i, verdict: "false" },
  { pattern: /\bthree pinocchios\b/i, verdict: "mixed" },
  { pattern: /\btwo pinocchios\b/i, verdict: "mixed" },
  { pattern: /\bone pinocchio\b/i, verdict: "true" },
  { pattern: /\bmostly false\b/i, verdict: "false" },
  { pattern: /\bmostly true\b/i, verdict: "true" },
  { pattern: /\bhalf true\b/i, verdict: "mixed" },
  { pattern: /\bpartly true\b/i, verdict: "mixed" },
  { pattern: /\bpartially true\b/i, verdict: "mixed" },
  { pattern: /\bmixed\b/i, verdict: "mixed" },
  { pattern: /\bmixture\b/i, verdict: "mixed" },
  { pattern: /\bmisleading\b/i, verdict: "mixed" },
  { pattern: /\bout of context\b/i, verdict: "mixed" },
  { pattern: /\bmissing context\b/i, verdict: "mixed" },
  { pattern: /\bneeds context\b/i, verdict: "mixed" },
  { pattern: /\bno evidence\b/i, verdict: "false" },
  { pattern: /\bincorrect\b/i, verdict: "false" },
  { pattern: /\bwrong\b/i, verdict: "false" },
  { pattern: /\bfabricated\b/i, verdict: "false" },
  { pattern: /\bhoax\b/i, verdict: "false" },
  { pattern: /\bfake\b/i, verdict: "false" },
  { pattern: /\bdebunked\b/i, verdict: "false" },
  { pattern: /\bunverified\b/i, verdict: "unverified" },
  { pattern: /\bunproven\b/i, verdict: "unverified" },
  { pattern: /\bnot yet rated\b/i, verdict: "unverified" },
  { pattern: /\bno rating\b/i, verdict: "unverified" },
  { pattern: /\btrue\b/i, verdict: "true" },
  { pattern: /\bfalse\b/i, verdict: "false" },
];

const STOP_WORDS = new Set([
  "the",
  "is",
  "are",
  "a",
  "an",
  "and",
  "or",
  "to",
  "of",
  "in",
  "on",
  "for",
  "with",
  "that",
  "this",
  "was",
  "were",
  "be",
  "by",
  "as",
  "at",
  "from",
  "it",
  "its",
  "has",
  "have",
  "had",
  "will",
  "would",
  "about",
  "after",
  "before",
  "into",
  "over",
  "under",
  "they",
  "their",
  "them",
]);

export class DefaultFactCheckService implements FactCheckService {
  constructor(private readonly factCheckClient: FactCheckClient) {}

  async findClaims(
    type: AnalyzeInputType,
    content: string
  ): Promise<FactCheckAnalysisResult> {
    const query = this.buildQuery(type, content);
    const response = await this.factCheckClient.searchClaims(query);
    const claims = this.normalizeClaims(response.claims ?? []);
    const summary = this.buildSummary(query, claims);

    return {
      query,
      claims,
      summary,
    };
  }

  /**
   * Build a query string tuned for Google Fact Check search.
   *
   * Why:
   * - Very long free text performs poorly and may trigger API rejections.
   * - Short, focused phrases (headline-like) improve recall and precision.
   *
   * Strategy:
   * - URL input: derive terms from domain + URL slug keywords.
   * - Text input: mix first sentence + high-frequency keywords.
   * - Hard cap query length to keep requests stable.
   */
  private buildQuery(type: AnalyzeInputType, content: string): string {
    if (type === "url") {
      return this.buildUrlQuery(content);
    }
    return this.buildTextQuery(content);
  }

  private buildUrlQuery(url: string): string {
    let domain = "news";
    let slugText = "";

    try {
      const parsed = new URL(url);
      domain = extractDomain(url);
      slugText = decodeURIComponent(parsed.pathname)
        .replace(/\.[a-z0-9]+$/i, "")
        .replace(/[-_/]+/g, " ")
        .trim();
    } catch {
      return "latest news claim";
    }

    const slugKeywords = this.extractKeywords(slugText, 6);
    const parts = [`${domain} claim`, ...slugKeywords];
    return this.limitQuery(parts.join(" "), 100);
  }

  private buildTextQuery(text: string): string {
    const normalized = text.replace(/\s+/g, " ").trim();
    if (!normalized) {
      return "news fact check";
    }

    const firstSentence = normalized.split(/[.!?]/)[0]?.trim() ?? normalized;
    const keywords = this.extractKeywords(normalized, 8);
    const combined = `${firstSentence} ${keywords.join(" ")}`.trim();
    return this.limitQuery(combined, 100);
  }

  private extractKeywords(text: string, limit: number): string[] {
    const tokens = text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((token) => token.length > 3 && !STOP_WORDS.has(token));

    const frequencies = new Map<string, number>();
    for (const token of tokens) {
      frequencies.set(token, (frequencies.get(token) ?? 0) + 1);
    }

    return [...frequencies.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([term]) => term);
  }

  private limitQuery(query: string, maxLength: number): string {
    const compact = query.replace(/\s+/g, " ").trim();
    if (compact.length <= maxLength) {
      return compact;
    }
    return compact.slice(0, maxLength).trim();
  }

  private normalizeClaims(claims: GoogleFactCheckClaim[]): StandardizedFactCheckClaim[] {
    const normalized: StandardizedFactCheckClaim[] = [];

    for (const claim of claims) {
      const claimText = claim.text?.trim() || "Claim not provided";
      const reviews = claim.claimReview ?? [];

      if (reviews.length === 0) {
        normalized.push({
          claim: claimText,
          verdict: "unverified",
          confidence: 0.35,
        });
        continue;
      }

      for (const review of reviews) {
        const rawRating = review.textualRating?.trim();
        const verdict = normalizePublisherRating(rawRating);
        normalized.push({
          claim: claimText,
          verdict,
          confidence: confidenceFromVerdict(verdict),
          publisher: review.publisher?.name,
          source_url: review.url ?? review.publisher?.site,
          reviewed_at: review.reviewDate,
          raw_rating: rawRating,
        });
      }
    }

    return normalized;
  }

  private buildSummary(query: string, claims: StandardizedFactCheckClaim[]) {
    const counts = claims.reduce<FactCheckVerdictCounts>(
      (acc, item) => {
        acc[item.verdict] += 1;
        return acc;
      },
      { true: 0, false: 0, mixed: 0, unverified: 0 }
    );

    return {
      query,
      overall_verdict: aggregateOverallVerdict(claims),
      total_claims: claims.length,
      counts,
    };
  }
}

function normalizePublisherRating(rawRating?: string): FactCheckVerdict {
  if (!rawRating || !rawRating.trim()) {
    return "unverified";
  }

  const normalized = rawRating.toLowerCase().replace(/\s+/g, " ").trim();
  for (const { pattern, verdict } of RATING_NORMALIZATION_TABLE) {
    if (pattern.test(normalized)) {
      return verdict;
    }
  }

  return "unverified";
}

function confidenceFromVerdict(verdict: FactCheckVerdict): number {
  switch (verdict) {
    case "true":
    case "false":
      return 0.9;
    case "mixed":
      return 0.7;
    default:
      return 0.45;
  }
}

function aggregateOverallVerdict(
  claims: StandardizedFactCheckClaim[]
): FactCheckVerdict {
  if (claims.length === 0) {
    return "unverified";
  }

  const allUnverified = claims.every((claim) => claim.verdict === "unverified");
  if (allUnverified) {
    return "unverified";
  }

  // Weighted vote model.
  // true: +2, mixed: 0, false: -2, unverified: -0.5
  const verdictScore: Record<FactCheckVerdict, number> = {
    true: 2,
    mixed: 0,
    false: -2,
    unverified: -0.5,
  };

  let total = 0;
  let weightSum = 0;
  for (const claim of claims) {
    const weight = Math.max(0.1, claim.confidence);
    total += verdictScore[claim.verdict] * weight;
    weightSum += weight;
  }

  const average = weightSum > 0 ? total / weightSum : 0;
  if (average >= 0.8) {
    return "true";
  }
  if (average <= -0.8) {
    return "false";
  }
  return "mixed";
}
