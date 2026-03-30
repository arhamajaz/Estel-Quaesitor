import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { scrapeArticle } from "@/services/scraper";
import { findRelevantFactChecks } from "@/lib/factChecker";
import prisma from "@/lib/prisma";

// ---------------------------------------------------------------------------
// SDK & Config
// ---------------------------------------------------------------------------

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

/**
 * Fallback to Gemini key if the dedicated Fact Check key is missing or uses
 * an unsupported prefix (AQ.* keys are Prisma Accelerate tokens, not Google).
 */
const FACT_CHECK_KEY =
  process.env.GOOGLE_FACT_CHECK_API_KEY &&
  !process.env.GOOGLE_FACT_CHECK_API_KEY.startsWith("AQ.")
    ? process.env.GOOGLE_FACT_CHECK_API_KEY
    : process.env.GEMINI_API_KEY!;

const MAX_TEXT_LENGTH = 15_000;
const FACT_CHECK_API_URL =
  "https://factchecktools.googleapis.com/v1alpha1/claims:search";

/** Vercel Hobby tier hard timeout guard. */
export const maxDuration = 60;

// ---------------------------------------------------------------------------
// Response Interfaces
// ---------------------------------------------------------------------------

interface GeminiAnalysis {
  credibilityScore: number;
  clickbaitScore: number;
  clickbaitReasoning: string;
  sourceTrustScore: number;
  domainAnalysis: string;
  biasLeaning: "Left" | "Center-Left" | "Center" | "Center-Right" | "Right";
  biasReasoning: string;
  biasDetection: string;
  emotionalTone: string;
  grammarScore: number;
  grammarFeedback: string;
  writingQualityScore: number;
  writingQualityAnalysis: string;
  authorTransparency: string;
  referenceQuality: string;
  newsSummary: string;
  flashcards: Array<{ question: string; answer: string }>;
  quiz: Array<{
    question: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  }>;
  extractedClaims: Array<{ claim: string; searchQuery: string }>;
}

interface FactCheckResult {
  claim: string;
  verdict: string;
  sourceUrl: string | null;
  publisher: string | null;
}

interface AnalyzeApiResponse {
  credibilityScore: number;
  clickbaitScore: number;
  clickbaitReasoning: string;
  sourceTrustScore: number;
  domainAnalysis: string;
  biasLeaning: string;
  biasReasoning: string;
  biasDetection: string;
  emotionalTone: string;
  grammarScore: number;
  grammarFeedback: string;
  writingQualityScore: number;
  writingQualityAnalysis: string;
  authorTransparency: string;
  referenceQuality: string;
  newsSummary: string;
  flashcards: GeminiAnalysis["flashcards"];
  quiz: GeminiAnalysis["quiz"];
  extractedClaims: FactCheckResult[];
  // Raw scraper metadata for frontend display
  author: string | null;
  articleTitle: string | null;
  externalLinks: string[];
}

// ---------------------------------------------------------------------------
// POST /api/analyze
// ---------------------------------------------------------------------------

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    let { text } = body;
    const { url, title } = body;

    // ─── Detect if user pasted a URL directly into the text field ─────────
    let targetUrl: string | null = url ?? null;
    if (
      !targetUrl &&
      text &&
      typeof text === "string" &&
      /^https?:\/\/\S+$/.test(text.trim())
    ) {
      targetUrl = text.trim();
      text = "";
    }

    // ─── Variables populated by scraper or direct text input ──────────────
    let articleTitle: string | null = title ?? null;
    let author: string | null = null;
    let externalLinks: string[] = [];

    // ───────────────────────────────────────────────────────────────────────
    // 1. SCRAPER INTEGRATION (OR MANUAL FALLBACK)
    // ───────────────────────────────────────────────────────────────────────
    if (targetUrl) {
      try {
        const scraped = await scrapeArticle(targetUrl);
        text = scraped.text;
        articleTitle = articleTitle ?? scraped.title;
        author = scraped.author;
        externalLinks = scraped.externalLinks;
      } catch (scrapeError: unknown) {
        const message =
          scrapeError instanceof Error
            ? scrapeError.message
            : "Unknown scraping failure";
        return NextResponse.json(
          {
            error: `400 Bad Request: Could not scrape the article. ${message}`,
          },
          { status: 400 }
        );
      }
    } else if (text) {
      // Manual Text Fallback logic
      author = "Manual Submission";
      externalLinks = [];
      targetUrl = "manual-text-entry";
      // articleTitle is already set to 'title' from body above
    }

    // ─── Strict input validation ─────────────────────────────────────────
    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return NextResponse.json(
        {
          error:
            "Missing or invalid input. Please provide article text or a valid URL.",
        },
        { status: 400 }
      );
    }

    if (text.length > MAX_TEXT_LENGTH) {
      text = text.substring(0, MAX_TEXT_LENGTH);
    }

    // ───────────────────────────────────────────────────────────────────────
    // 2. PASS 1: EXTRACTION (Lightning Pass for RAG)
    // ───────────────────────────────────────────────────────────────────────
    let historicalContext: string | null = null;

    try {
      const extractionPrompt = `
Analyze the text provided and strictly extract the primary speaker/subject making claims and up to 5 core keywords.
Return valid JSON only.

TEXT: "${text.substring(0, 3000)}"

SCHEMA: { "speaker": "string | null", "keywords": ["string"] }
      `;

      const extractionResp = await ai.models.generateContent({
        model: "gemini-1.5-flash",
        contents: extractionPrompt,
        config: { responseMimeType: "application/json" },
      });

      const extractedPayload = JSON.parse(extractionResp.text || "{}");

      // ───────────────────────────────────────────────────────────────────────
      // 3. RETRIEVAL (LIAR Database Search)
      // ───────────────────────────────────────────────────────────────────────
      if (extractedPayload.keywords?.length > 0) {
        historicalContext = await findRelevantFactChecks(
          extractedPayload.speaker,
          extractedPayload.keywords
        );
      }
    } catch (err) {
      console.warn("[TruthLens] Phase 1: Context extraction/retrieval failed.", err);
      // Fail gracefully — the analysis can continue without historical RAG context
    }

    // ───────────────────────────────────────────────────────────────────────
    // 4. BUILD SOURCE CONTEXT BLOCK (injected into Gemini prompt)
    // ───────────────────────────────────────────────────────────────────────
    const sourceContextParts: string[] = [];

    if (targetUrl) {
      sourceContextParts.push(`Source URL: ${targetUrl}`);
    }
    if (articleTitle) {
      sourceContextParts.push(`Article Title: ${articleTitle}`);
    }

    // Author context for Feature 6 — Author Credibility
    if (author) {
      sourceContextParts.push(`Author Name: ${author}`);
    } else if (targetUrl) {
      sourceContextParts.push(
        "Author Name: NOT FOUND — The article does not attribute an author."
      );
    }

    // External links context for Feature 8 — Link & Reference Evaluation
    if (externalLinks.length > 0) {
      const linkList = externalLinks
        .slice(0, 15)
        .map((link, i) => `  ${i + 1}. ${link}`)
        .join("\n");
      sourceContextParts.push(
        `External Outbound Links (${externalLinks.length} found):\n${linkList}`
      );
    } else if (targetUrl) {
      sourceContextParts.push(
        "External Outbound Links: NONE FOUND — The article contains no outbound references."
      );
    }

    const sourceContext =
      sourceContextParts.length > 0
        ? `\n\n--- SOURCE METADATA ---\n${sourceContextParts.join("\n")}\n--- END SOURCE METADATA ---\n`
        : "";

    // ───────────────────────────────────────────────────────────────────────
    // 5. PASS 2: MAIN ANALYSIS (Full Analysis with Historical RAG)
    // ───────────────────────────────────────────────────────────────────────
    const prompt = `
You are TruthLens, an expert journalist, fact-checker, and writing-quality analyst. Analyze the following article text and its source metadata (if provided).

${historicalContext ? `
CRITICAL: HISTORICAL VERIFICATION
The following historical fact-check records from our database are relevant to this article:
${historicalContext}

INSTRUCTION: If the article repeats claims that were previously rated as 'false' or 'pants-fire' in our database, you MUST:
1. Severely penalize the "credibilityScore" (likely below 40).
2. Explicitly mention these historical lies in the "biasReasoning" section.
` : ""}

YOUR EVALUATION MUST COVER THESE 9 PILLARS:

═══ PILLAR 1: CREDIBILITY ═══
Evaluate the overall truthfulness and reliability of the claims made. Score from 0 (entirely fabricated) to 100 (verified and well-sourced).

═══ PILLAR 2: CLICKBAIT & SENSATIONALISM ═══
Score from 0 (completely measured, factual headline/body) to 100 (extreme clickbait, withholding, outrage-bait). Explain your reasoning.

═══ PILLAR 3: BIAS & POLITICAL LEANING ═══
Classify the bias as exactly one of: "Left", "Center-Left", "Center", "Center-Right", "Right".
Provide reasoning and a short detection summary (e.g., "Balanced but skeptical", "Advocacy framing").

═══ PILLAR 4: EMOTIONAL TONE ═══
Summarize the emotional state of the language (e.g., "Calm", "Alarmist", "Sensationalist", "Aggressive", "Neutral", "Optimistic").

═══ PILLAR 5: CONTENT QUALITY (Feature 5) ═══
Analyze the article's WRITING QUALITY. Evaluate:
- Grammar correctness and spelling
- Logical structure and paragraph flow
- Fact-density (does the text contain verifiable data, statistics, named sources, or is it opinion-only?)
- Professional journalistic standards (inverted pyramid, attribution, balance of perspectives)
Score "writingQualityScore" from 0 (unreadable, riddled with errors) to 100 (publication-grade prose).
Provide a "writingQualityAnalysis" explanation (1-3 sentences).
Also produce a "grammarScore" (0-100) and "grammarFeedback" (1 sentence).

═══ PILLAR 6: AUTHOR TRANSPARENCY (Feature 6) ═══
Examine the "Author Name" from the source metadata.
- If an author IS provided: comment on the transparency. A named, identifiable author is a trust signal.
- If the author is "NOT FOUND" or null: flag the article for lacking author attribution, which is a journalistic red flag that reduces credibility.
Return a string "authorTransparency" (1-3 sentences).

═══ PILLAR 7: SOURCE & DOMAIN TRUST ═══
Evaluate the source domain (if a URL was analyzed). Consider domain maturity, reputation, and the overall trust environment. Score "sourceTrustScore" from 0 to 100 (use 50 if no source metadata is available). Provide "domainAnalysis" (1-2 sentences).

═══ PILLAR 8: REFERENCE QUALITY (Feature 8) ═══
Examine the "External Outbound Links" array from the source metadata.
- Are the links pointing to reputable, high-authority sources (.gov, .edu, AP News, Reuters, academic journals, official organizations)?
- Or are they linking to sketchy, unknown, or low-tier domains (random blogs, content mills, domains with many many numbers/hyphens)?
- If ZERO external links are found, flag the article for lacking external references, which suggests poor sourcing.
Return a string "referenceQuality" (1-3 sentences).

═══ PILLAR 9: LEARNING TOOLS ═══
Generate quiz questions and flashcards about the article content.

═══ CLAIM EXTRACTION (for Fact-Check API) ═══
Extract the 2-5 most important factual claims from the article. For each claim, provide a concise 3-5 word search query optimized for the Google Fact Check API.

RETURN EXACTLY THIS JSON STRUCTURE AND NOTHING ELSE:
{
  "credibilityScore": <number 0-100>,
  "clickbaitScore": <number 0-100>,
  "clickbaitReasoning": "<string>",
  "sourceTrustScore": <number 0-100>,
  "domainAnalysis": "<string>",
  "biasLeaning": "<Left|Center-Left|Center|Center-Right|Right>",
  "biasReasoning": "<string>",
  "biasDetection": "<string>",
  "emotionalTone": "<string>",
  "grammarScore": <number 0-100>,
  "grammarFeedback": "<string>",
  "writingQualityScore": <number 0-100>,
  "writingQualityAnalysis": "<string>",
  "authorTransparency": "<string>",
  "referenceQuality": "<string>",
  "newsSummary": "<string, 50-100 words>",
  "flashcards": [
    { "question": "<string>", "answer": "<string>" }
  ],
  "quiz": [
    {
      "question": "<string>",
      "options": ["<A>", "<B>", "<C>", "<D>"],
      "correctAnswer": "<string>",
      "explanation": "<string>"
    }
  ],
  "extractedClaims": [
    { "claim": "<full claim text>", "searchQuery": "<concise 3-5 word query>" }
  ]
}

CRITICAL RULES:
- Return VALID JSON only. Do NOT wrap in markdown code blocks.
- Do NOT add extra keys beyond the schema above.
- Generate between 3-5 flashcards, 2-4 quiz questions, and 2-5 extractedClaims.
- Every number field MUST be an integer between 0 and 100.
- "biasLeaning" MUST be exactly one of: "Left", "Center-Left", "Center", "Center-Right", "Right".
${sourceContext}
Article Text:
"${text}"
    `.trim();

    // ───────────────────────────────────────────────────────────────────────
    // 6. CALL GEMINI
    // ───────────────────────────────────────────────────────────────────────
    const geminiResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });

    const rawText = geminiResponse.text || "{}";

    let llmResult: GeminiAnalysis;
    try {
      const cleaned = rawText
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .replace(/^[\s\n]*\{/, "{")
        .replace(/\}[\s\n]*$/, "}")
        .trim();

      llmResult = JSON.parse(cleaned) as GeminiAnalysis;
    } catch (parseError) {
      console.error(
        "[TruthLens] Gemini JSON parse error:",
        parseError,
        "\nRaw content:",
        rawText.substring(0, 500)
      );
      return NextResponse.json(
        {
          error:
            "AI returned an unreadable response. Please try again with different text.",
        },
        { status: 502 }
      );
    }

    // Validate the critical extractedClaims array exists
    if (
      !llmResult.extractedClaims ||
      !Array.isArray(llmResult.extractedClaims)
    ) {
      llmResult.extractedClaims = [];
    }

    // ───────────────────────────────────────────────────────────────────────
    // 7. GOOGLE FACT CHECK API — Concurrent claim verification
    // ───────────────────────────────────────────────────────────────────────
    const factCheckResults = await verifyClaimsWithFactCheckApi(
      llmResult.extractedClaims
    );

    // ───────────────────────────────────────────────────────────────────────
    // 8. ASSEMBLE FINAL RESPONSE
    // ───────────────────────────────────────────────────────────────────────
    const response: AnalyzeApiResponse = {
      credibilityScore: clampScore(llmResult.credibilityScore),
      clickbaitScore: clampScore(llmResult.clickbaitScore),
      clickbaitReasoning:
        llmResult.clickbaitReasoning || "No clickbait analysis available.",
      biasLeaning: llmResult.biasLeaning || "Center",
      biasReasoning:
        llmResult.biasReasoning || "No bias reasoning available.",
      biasDetection: llmResult.biasDetection || "Neutral",
      emotionalTone: llmResult.emotionalTone || "Neutral",
      grammarScore: clampScore(llmResult.grammarScore),
      grammarFeedback:
        llmResult.grammarFeedback || "No grammar feedback available.",
      writingQualityScore: clampScore(llmResult.writingQualityScore),
      writingQualityAnalysis:
        llmResult.writingQualityAnalysis ||
        "No writing quality analysis available.",
      authorTransparency:
        llmResult.authorTransparency ||
        (author
          ? `Author "${author}" is identified.`
          : "No author attribution found — transparency concern."),
      sourceTrustScore: clampScore(llmResult.sourceTrustScore),
      domainAnalysis:
        llmResult.domainAnalysis || "No domain analysis available.",
      referenceQuality:
        llmResult.referenceQuality ||
        (externalLinks.length > 0
          ? `${externalLinks.length} external links detected.`
          : "No external references found in the article."),
      newsSummary: llmResult.newsSummary || "No summary available.",
      flashcards: Array.isArray(llmResult.flashcards)
        ? llmResult.flashcards
        : [],
      quiz: Array.isArray(llmResult.quiz) ? llmResult.quiz : [],
      extractedClaims: factCheckResults,
      author,
      articleTitle,
      externalLinks,
    };

    // ───────────────────────────────────────────────────────────────────────
    // 9. PERSISTENCE (Step 3: Database Save)
    // ───────────────────────────────────────────────────────────────────────
    try {
      // Non-blocking database creation
      // We do not await this if we want maximum speed, but standard practice is 
      // to await it to ensure consistency unless latency is a critical blocker.
      await (prisma as any).analysisHistory.create({
        data: {
          url: targetUrl,
          articleTitle: articleTitle,
          author: author,
          authorTransparency: response.authorTransparency,
          textAnalyzed: text,
          externalLinks: externalLinks,
          
          credibilityScore: response.credibilityScore,
          clickbaitScore: response.clickbaitScore,
          clickbaitReasoning: response.clickbaitReasoning,
          sourceTrustScore: response.sourceTrustScore,
          domainAnalysis: response.domainAnalysis,
          biasLeaning: response.biasLeaning,
          biasReasoning: response.biasReasoning,
          biasDetection: response.biasDetection,
          emotionalTone: response.emotionalTone,
          writingQualityScore: response.writingQualityScore,
          writingQualityAnalysis: response.writingQualityAnalysis,
          grammarScore: response.grammarScore,
          grammarFeedback: response.grammarFeedback,
          referenceQuality: response.referenceQuality,
          
          extractedClaims: factCheckResults as any,
          newsSummary: response.newsSummary,
          flashcards: response.flashcards as any,
          quiz: response.quiz as any,
        },
      });
    } catch (dbError) {
      console.error("[TruthLens] Database persistence failed:", dbError);
      // We do NOT return an error to the user here; the analysis is valid 
      // even if the history record failed to save.
    }

    return NextResponse.json(
      { success: true, data: response },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("[TruthLens] Analysis pipeline error:", error);
    const message =
      error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ---------------------------------------------------------------------------
// Fact-Check Verification
// ---------------------------------------------------------------------------

async function verifyClaimsWithFactCheckApi(
  claims: GeminiAnalysis["extractedClaims"]
): Promise<FactCheckResult[]> {
  if (!claims || claims.length === 0) {
    return [];
  }

  const promises = claims.map(async (claimObj) => {
    try {
      const query = (claimObj.searchQuery || claimObj.claim).substring(0, 500);

      const response = await fetchWithRetry(FACT_CHECK_API_URL, {
        query,
        key: FACT_CHECK_KEY,
        languageCode: "en-US",
      });

      if (response?.claims && response.claims.length > 0) {
        const bestMatch = response.claims[0].claimReview?.[0];
        return {
          claim: claimObj.claim,
          verdict: bestMatch?.textualRating || "Unverified",
          sourceUrl: bestMatch?.url || null,
          publisher: bestMatch?.publisher?.name || null,
        };
      }
    } catch (err) {
      console.warn(
        `[TruthLens] Fact check failed for: "${claimObj.claim.substring(0, 80)}"`,
        err instanceof Error ? err.message : err
      );
    }

    return {
      claim: claimObj.claim,
      verdict: "Unverified (No matches found)",
      sourceUrl: null,
      publisher: null,
    };
  });

  try {
    return await Promise.all(promises);
  } catch {
    return claims.map((c) => ({
      claim: c.claim || "Unknown Claim",
      verdict: "Unverified",
      sourceUrl: null,
      publisher: null,
    }));
  }
}

// ---------------------------------------------------------------------------
// Retry Utility
// ---------------------------------------------------------------------------

async function fetchWithRetry(
  url: string,
  params: Record<string, string>,
  retries = 2,
  backoff = 1000
): Promise<any> {
  const queryString = new URLSearchParams(params).toString();
  const fullUrl = `${url}?${queryString}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(fullUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) {
      const isRetryable = response.status >= 500 || response.status === 429;
      if (isRetryable && retries > 0) {
        await sleep(backoff);
        return fetchWithRetry(url, params, retries - 1, backoff * 2);
      }
      if (response.status >= 400 && response.status < 500) {
        return { claims: [] };
      }
      throw new Error(`Fact Check API returned HTTP ${response.status}`);
    }

    return await response.json();
  } catch (error: unknown) {
    clearTimeout(timeoutId);

    const isAbort =
      error instanceof Error &&
      (error.name === "AbortError" || error.message.includes("aborted"));
    const isRetryable =
      isAbort || (error instanceof Error && error.message.includes("500"));

    if (isRetryable && retries > 0) {
      await sleep(backoff);
      return fetchWithRetry(url, params, retries - 1, backoff * 2);
    }

    throw error;
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function clampScore(value: unknown): number {
  const num = typeof value === "number" ? value : Number(value) || 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}
