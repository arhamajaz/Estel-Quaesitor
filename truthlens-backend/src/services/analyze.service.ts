import { createHash } from "node:crypto";
import { env } from "../config/env";
import { AiClient } from "../clients/ai.client";
import { AnalyzeRequestDto, AnalyzeInputType } from "../dto/analyze-request.dto";
import { AnalyzeResponseDto } from "../dto/analyze-response.dto";
import { ValidationError } from "../errors/validation-error";
import {
  AnalysisHistoryItemDto,
  AnalysisRepository,
} from "../repositories/analysis.repository";
import { sanitizeText } from "../utils/text.util";
import { isLikelyUrl } from "../utils/url.util";
import { logger } from "../utils/logger";
import { DomainAnalysisService } from "./domain-analysis.service";
import { FactCheckService } from "./fact-check.service";
import { ScoringService } from "./scoring.service";

export interface AnalyzeService {
  analyze(input: AnalyzeRequestDto, userId?: string | null): Promise<AnalyzeResponseDto>;
  getHistory(userId: string, limit?: number): Promise<AnalysisHistoryItemDto[]>;
}

export class DefaultAnalyzeService implements AnalyzeService {
  constructor(
    private readonly aiClient: AiClient,
    private readonly factCheckService: FactCheckService,
    private readonly domainAnalysisService: DomainAnalysisService,
    private readonly scoringService: ScoringService,
    private readonly analysisRepository: AnalysisRepository
  ) {}

  async analyze(
    input: AnalyzeRequestDto,
    userId: string | null = null
  ): Promise<AnalyzeResponseDto> {
    const normalized = this.normalizeAndValidateInput(input);

    if (normalized.type === "url") {
      const cached = await this.analysisRepository.findRecentByUrl(
        normalized.content,
        env.ANALYSIS_CACHE_TTL_HOURS
      );
      if (cached) {
        if (userId) {
          await this.persistReport({
            normalized,
            userId,
            response: cached,
            factCheckSummary: null,
          });
        }
        return cached;
      }
    }

    const [mlAnalysis, factCheckAnalysis] = await Promise.all([
      this.aiClient.analyze(normalized),
      this.factCheckService.findClaims(normalized.type, normalized.content),
    ]);

    const domainAnalysis = await this.domainAnalysisService.analyze(
      normalized.type,
      normalized.content
    );

    const domainInputForScoring =
      domainAnalysis.skipped || !domainAnalysis.domain
        ? undefined
        : {
            reputationScore: domainAnalysis.reputation_score,
            domainAgeYears: domainAnalysis.domain_age_years ?? null,
            hasSsl: domainAnalysis.ssl_valid ?? null,
            isBlacklisted: domainAnalysis.blacklist_hit ?? null,
            trustLevel: domainAnalysis.trust_level,
          };

    const trustScoreResult = this.scoringService.calculateTrustScore({
      ml: {
        fakeNewsProbability: mlAnalysis.fake_news_probability,
        clickbaitScore: mlAnalysis.clickbait_score,
        biasLabel: mlAnalysis.bias.label,
        confidence: mlAnalysis.confidence,
      },
      factCheck: {
        claims: factCheckAnalysis.claims.map((fact) => ({
          verdict: fact.verdict,
          confidence: fact.confidence,
        })),
      },
      domain: domainInputForScoring,
    });

    const response: AnalyzeResponseDto = {
      final_trust_score: trustScoreResult.finalScore,
      trust_score_explanation: trustScoreResult,
      ml_analysis: mlAnalysis,
      fact_check_results: factCheckAnalysis.claims,
      domain_analysis: domainAnalysis,
    };

    const textHash =
      normalized.type === "text" ? this.hashContent(normalized.content) : null;
    const cacheKey =
      normalized.type === "url"
        ? `url:${normalized.content.toLowerCase()}`
        : `text:${textHash ?? this.hashContent(normalized.content)}`;

    await this.analysisRepository.saveAnalysis({
      inputType: normalized.type,
      url: normalized.type === "url" ? normalized.content : null,
      textHash,
      cacheKey,
      finalScore: response.final_trust_score,
      category: response.trust_score_explanation.category,
      aiBreakdown: response.ml_analysis,
      factCheckBreakdown: {
        summary: factCheckAnalysis.summary,
        claims: response.fact_check_results,
      },
      domainFlags: response.domain_analysis.domain_flags ?? response.domain_analysis.reasons,
      deductions: response.trust_score_explanation.deductions,
      responsePayload: response,
      userId,
    });

    return response;
  }

  async getHistory(
    userId: string,
    limit = env.HISTORY_DEFAULT_LIMIT
  ): Promise<AnalysisHistoryItemDto[]> {
    return this.analysisRepository.findRecentHistoryByUser(userId, limit);
  }

  private normalizeAndValidateInput(input: AnalyzeRequestDto): AnalyzeRequestDto {
    const content = sanitizeText(input.content);
    const inferredType: AnalyzeInputType = isLikelyUrl(content) ? "url" : "text";

    if (input.type !== inferredType) {
      throw new ValidationError(
        `Input type mismatch. Received '${input.type}' but content appears to be '${inferredType}'.`
      );
    }

    if (input.type === "url") {
      const canonicalUrl = this.validateAndNormalizeUrl(content);
      return { type: "url", content: canonicalUrl };
    }

    if (content.length < 30) {
      throw new ValidationError("Text input must contain at least 30 characters.");
    }
    return { type: "text", content };
  }

  private validateAndNormalizeUrl(value: string): string {
    try {
      const parsed = new URL(value);
      if (!["http:", "https:"].includes(parsed.protocol)) {
        throw new ValidationError("Only HTTP/HTTPS URLs are supported.");
      }
      return parsed.toString();
    } catch {
      throw new ValidationError("Invalid URL provided.");
    }
  }

  private hashContent(content: string): string {
    try {
      return createHash("sha256").update(content).digest("hex");
    } catch (error) {
      logger.warn({ err: error }, "Failed to hash content, falling back to empty hash");
      return "";
    }
  }

  private async persistReport(input: {
    normalized: AnalyzeRequestDto;
    userId: string;
    response: AnalyzeResponseDto;
    factCheckSummary: unknown;
  }): Promise<void> {
    const textHash =
      input.normalized.type === "text"
        ? this.hashContent(input.normalized.content)
        : null;
    const cacheKey =
      input.normalized.type === "url"
        ? `url:${input.normalized.content.toLowerCase()}`
        : `text:${textHash ?? this.hashContent(input.normalized.content)}`;

    await this.analysisRepository.saveAnalysis({
      inputType: input.normalized.type,
      url: input.normalized.type === "url" ? input.normalized.content : null,
      textHash,
      cacheKey,
      finalScore: input.response.final_trust_score,
      category: input.response.trust_score_explanation.category,
      aiBreakdown: input.response.ml_analysis,
      factCheckBreakdown: {
        summary: input.factCheckSummary,
        claims: input.response.fact_check_results,
      },
      domainFlags:
        input.response.domain_analysis.domain_flags ??
        input.response.domain_analysis.reasons,
      deductions: input.response.trust_score_explanation.deductions,
      responsePayload: input.response,
      userId: input.userId,
    });
  }
}
