import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import axios from "axios";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";
import { scrapeArticle, ScrapedArticle } from "@/lib/scrapeArticle";
import { checkDomainReputation, DomainReputation } from "@/lib/checkDomainReputation";
import prisma from "@/lib/prisma";
import { generateUrlHash } from "@/utils/hashUrl";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Fallback to Gemini key if the dedicated Fact Check key is missing or invalid
const FACT_CHECK_KEY = (process.env.GOOGLE_FACT_CHECK_API_KEY && !process.env.GOOGLE_FACT_CHECK_API_KEY.startsWith('AQ.')) 
  ? process.env.GOOGLE_FACT_CHECK_API_KEY 
  : process.env.GEMINI_API_KEY;

const MAX_TEXT_LENGTH = 15000;

export const maxDuration = 60; // Mitigating Vercel Hobby tier timeout limit

export async function POST(req: NextRequest) {
  try {
    // Read NextAuth session
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string })?.id;

    const body = await req.json();
    let { text } = body;
    const { url } = body;

    // Detect if user pasted a URL directly into the text field
    let targetUrl = url;
    if (!targetUrl && text && typeof text === "string" && text.trim().match(/^https?:\/\/[^\s]+$/)) {
      targetUrl = text.trim();
      text = "";
    }

    // --- SMART CACHING LAYER ---
    let urlHash = null;
    if (targetUrl) {
      urlHash = generateUrlHash(targetUrl);
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      try {
        const cachedAnalysis = await prisma.analysisHistory.findFirst({
          where: { 
            urlHash: urlHash,
            createdAt: { gte: twentyFourHoursAgo }
          },
          orderBy: { createdAt: 'desc' }
        });

        if (cachedAnalysis) {
          console.log("CACHE HIT: Returning existing analysis for", targetUrl);
          return NextResponse.json({ 
            success: true, 
            data: {
              credibilityScore: cachedAnalysis.credibilityScore,
              clickbaitScore: cachedAnalysis.clickbaitScore,
              clickbaitReasoning: cachedAnalysis.clickbaitReasoning,
              sourceTrustScore: cachedAnalysis.sourceTrustScore,
              domainAnalysis: cachedAnalysis.domainAnalysis,
              linkQuality: cachedAnalysis.linkQuality,
              biasDetection: cachedAnalysis.biasDetection,
              emotionalTone: cachedAnalysis.emotionalTone,
              grammarScore: cachedAnalysis.grammarScore,
              grammarFeedback: cachedAnalysis.grammarFeedback,
              biasLeaning: cachedAnalysis.biasLeaning,
              biasReasoning: cachedAnalysis.biasReasoning,
              newsSummary: cachedAnalysis.newsSummary,
              flashcards: cachedAnalysis.flashcards,
              quiz: cachedAnalysis.quiz,
              extractedClaims: cachedAnalysis.extractedClaims,
              author: cachedAnalysis.author,
              publishDate: cachedAnalysis.publishDate,
              // Note: Domain Age/Safety Status could be updated, but for cache speed we return stored values
              isSafeBrowsingFlagged: cachedAnalysis.credibilityScore <= 15, 
            }, 
            recordId: cachedAnalysis.id,
            cached: true 
          }, { status: 200 });
        }
      } catch (cacheErr) {
        console.error("Cache Check Error:", cacheErr);
      }
    }

    // --- SOURCE METADATA (populated when a URL is provided) ---
    let articleMeta: ScrapedArticle | null = null;
    let domainRep: DomainReputation | null = null;

    // --- ENHANCED URL SCRAPING + DOMAIN CHECK (parallel) ---
    if (targetUrl) {
      try {
        const [scraped, reputation] = await Promise.all([
          scrapeArticle(targetUrl),
          checkDomainReputation(targetUrl),
        ]);

        articleMeta = scraped;
        domainRep = reputation;
        text = scraped.text;
      } catch (scrapeErr) {
        console.error("Scraping error:", scrapeErr);
        return NextResponse.json({ error: "400 Bad Request: Could not scrape URL. The website might be blocking us or the URL is invalid." }, { status: 400 });
      }
    }

    // --- STRICT VALIDATION ---
    if (!text || typeof text !== "string" || text.trim() === "") {
      return NextResponse.json({ error: "Missing or invalid text property after parsing." }, { status: 400 });
    }

    if (text.length > MAX_TEXT_LENGTH) {
      text = text.substring(0, MAX_TEXT_LENGTH);
    }

    // --- RAG PASS 1: EXTRACTION ---
    let historicalContext: string | null = null;
    try {
      const extractionPrompt = `
        Analyze the following text and extract the primary speaker/subject (the person or organization making the claims) 
        and exactly 2-3 specific keywords or subjects for fact-checking.
        Return STRICT JSON format: { "speaker": "Full Name or null", "keywords": ["keyword1", "keyword2"] }
        
        Text: "${text.substring(0, 3000)}"
      `;

      const extractionResp = await ai.models.generateContent({
        model: "gemini-1.5-flash", 
        contents: extractionPrompt,
        config: { responseMimeType: "application/json" },
      });

      const extractedPayload = JSON.parse(extractionResp.text || "{}");
      
      // --- RAG PASS 2: RETRIEVAL ---
      if (extractedPayload.keywords && extractedPayload.keywords.length > 0) {
        const { findRelevantFactChecks } = await import("@/lib/factChecker");
        historicalContext = await findRelevantFactChecks(
          extractedPayload.speaker,
          extractedPayload.keywords
        );
      }
    } catch (err) {
      console.warn("RAG Extraction/Retrieval failed, proceeding with pure AI analysis.", err);
    }

    // --- BUILD SOURCE CONTEXT for the LLM ---
    let sourceContext = "";
    if (targetUrl) {
      const parts: string[] = [];
      parts.push(`Source URL: ${targetUrl}`);
      if (articleMeta?.author) parts.push(`Author: ${articleMeta.author}`);
      if (articleMeta?.publishDate) parts.push(`Published: ${articleMeta.publishDate}`);
      if (domainRep?.domainAge) parts.push(`Domain Age: ${domainRep.domainAge}`);
      if (domainRep?.registrationDate) parts.push(`Registration Date: ${domainRep.registrationDate}`);
      parts.push(`Safe Browsing Flagged: ${domainRep?.isSafeBrowsingFlagged ? "YES — " + domainRep.safeBrowsingThreats.join(", ") : "No"}`);
      if (articleMeta?.outboundLinks && articleMeta.outboundLinks.length > 0) {
        parts.push(`Outbound Links (${articleMeta.outboundLinks.length}): ${articleMeta.outboundLinks.slice(0, 10).join(", ")}`);
      }
      sourceContext = `\n\n--- SOURCE METADATA ---\n${parts.join("\n")}\n--- END SOURCE METADATA ---\n`;
    }

    // --- GEMINI PROMPT (with source analysis and historical RAG context) ---
    const prompt = `
      Act as an expert journalist and fact-checker. Analyze the following text and its source metadata (if provided).
      
      ${historicalContext ? `
      IMPORTANT: DATABASE CROSS-REFERENCE
      The following historical fact-check data from PolitiFact is relevant to this article:
      ${historicalContext}
      
      CRITICAL INSTRUCTION: If the article repeats claims previously rated as 'false' or 'pants-fire' in the database, 
      you MUST severely penalize the credibilityScore (below 40) and flag it in the biasReasoning.
      ` : ""}

      Return EXACTLY this JSON format:
      {
        "credibilityScore": number from 0-100,

        "clickbaitScore": number from 0-100,
        "clickbaitReasoning": "1-2 sentence explanation of sensationalism or withholding tactics",
        "sourceTrustScore": number from 0-100 (based on domain age, safety status, author presence, and link quality; use 50 if no source metadata is available),
        "domainAnalysis": "1-2 sentence evaluation of the domain's history, safety, and author credibility",
        "linkQuality": "1-2 sentence evaluation of whether outbound links point to credible sources or echo-chamber blogs",
        "grammarScore": number from 0-100,
        "grammarFeedback": "short sentence about quality",
        "biasLeaning": "Left" | "Center" | "Right",
        "biasReasoning": "1-2 sentences explaining the political leaning",
        "biasDetection": "A short summary of the overall bias and tone (e.g., 'Balanced but skeptical')",
        "emotionalTone": "A short summary of the emotional state (e.g., 'Calm', 'Sensationalist', 'Aggressive')",
        "newsSummary": "A concise 50-100 word summary of the news content",
        "flashcards": [
          { "question": "string", "answer": "string" }
        ],
        "quiz": [
          { 
            "question": "string", 
            "options": ["string", "string", "string", "string"], 
            "correctAnswer": "string", 
            "explanation": "string" 
          }
        ],
        "extractedClaims": [
          { "claim": "The full claim text", "searchQuery": "concise 3-5 word search query" }
        ]
      }
      ${sourceContext}
      Text: "${text}"
    `;

    const geminiResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });

    let rawText = geminiResponse.text || "{}";
    
    // --- ROBUST JSON PARSING ---
    let llmResult;
    try {
      // Stripping Markdown wrappers and cleaning whitespace
      const cleanedJson = rawText
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .replace(/^[\s\n]*\{/, "{")
        .replace(/\}[\s\n]*$/, "}")
        .trim();
        
      llmResult = JSON.parse(cleanedJson);
    } catch (parseErr) {
      console.error("LLM JSON Parse Error:", parseErr, "Raw Content:", rawText);
      throw new Error("AI returned an unreadable response. Please try again with different text.");
    }

    if (!llmResult.extractedClaims || !Array.isArray(llmResult.extractedClaims)) {
      throw new Error("LLM failed to generate a valid response structure.");
    }

    // --- RETRY UTILITY WITH EXPONENTIAL BACKOFF ---
    async function fetchWithRetry(url: string, params: any, retries = 2, backoff = 1000): Promise<any> {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5s strict timeout

      try {
        const response = await axios.get(url, {
          params,
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
        return response.data;
      } catch (err: any) {
        clearTimeout(timeoutId);
        const isRetryable = err.response?.status >= 500 || err.name === "AbortError" || err.code === "ECONNABORTED";
        
        if (retries > 0 && isRetryable) {
          console.warn(`Retrying fetch... Attempts left: ${retries}. Waiting ${backoff}ms`);
          await new Promise(resolve => setTimeout(resolve, backoff));
          return fetchWithRetry(url, params, retries - 1, backoff * 2);
        }
        throw err;
      }
    }

    // --- FACT CHECK CONCURRENCY ---
    const factCheckPromises = llmResult.extractedClaims.map(async (claimObj: { claim: string; searchQuery: string }) => {
      try {
        console.log("Original Claim:", claimObj.claim);
        // Payload Optimization: Max 500 chars for the search query
        const optimizedQuery = claimObj.searchQuery.substring(0, 500);
        console.log("Searching Google For:", optimizedQuery);

        const factCheckApiUrl = `https://factchecktools.googleapis.com/v1alpha1/claims:search`;
        const data = await fetchWithRetry(factCheckApiUrl, { 
          query: optimizedQuery, 
          key: FACT_CHECK_KEY 
        });

        if (data.claims && data.claims.length > 0) {
          const bestMatch = data.claims[0].claimReview[0];
          return {
            claim: claimObj.claim,
            verdict: bestMatch.textualRating || "Unverified",
            sourceUrl: bestMatch.url,
            publisher: bestMatch.publisher?.name || "Unknown Source",
          };
        }
      } catch (err) {
        console.error(`Fact check failed for claim: ${claimObj.claim}`, err);
      }

      return {
        claim: claimObj.claim,
        verdict: "Unverified (No matches found)",
        sourceUrl: null,
        publisher: null,
      };
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const factCheckResults = await Promise.all(factCheckPromises).catch(err => {
      console.error("Promise.all Fact check failure:", err);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return llmResult.extractedClaims.map((c: any) => ({ 
        claim: c.claim || "Unknown Claim", 
        verdict: "Unverified", 
        sourceUrl: null, 
        publisher: null 
      }));
    });

    const isUnsafe = domainRep?.isSafeBrowsingFlagged || false;
    let finalCredibilityScore = llmResult.credibilityScore;
    let finalDomainAnalysis = llmResult.domainAnalysis;

    // --- HARD-PENALTY OVERRIDE ---
    if (isUnsafe) {
      console.warn("CRITICAL: Domain flagged by Safe Browsing. Applying hard penalty.");
      finalCredibilityScore = Math.min(finalCredibilityScore, 15);
      finalDomainAnalysis = `CRITICAL WARNING: This domain has been flagged for malware or phishing by Google Safe Browsing. ${finalDomainAnalysis}`;
    }

    const finalPayload = {
      credibilityScore: finalCredibilityScore,
      clickbaitScore: llmResult.clickbaitScore,
      clickbaitReasoning: llmResult.clickbaitReasoning,
      sourceTrustScore: llmResult.sourceTrustScore,
      domainAnalysis: finalDomainAnalysis,
      linkQuality: llmResult.linkQuality,
      biasDetection: llmResult.biasDetection || "Neutral",
      emotionalTone: llmResult.emotionalTone || "Calm",
      grammarScore: llmResult.grammarScore,
      grammarFeedback: llmResult.grammarFeedback,
      biasLeaning: llmResult.biasLeaning,
      biasReasoning: llmResult.biasReasoning,
      newsSummary: llmResult.newsSummary,
      flashcards: llmResult.flashcards,
      quiz: llmResult.quiz,
      extractedClaims: factCheckResults,
      // Pass-through metadata for frontend display
      author: articleMeta?.author || null,
      publishDate: articleMeta?.publishDate || null,
      outboundLinks: articleMeta?.outboundLinks || [],
      domainAge: domainRep?.domainAge || null,
      isSafeBrowsingFlagged: isUnsafe,
    };

    // --- DATABASE PERSISTENCE ---
    let recordId = null;
    try {
      const historyRecord = await prisma.analysisHistory.create({
        data: {
          userId: userId || null,
          urlHash: urlHash, // Save the hash for future cache hits
          textAnalyzed: targetUrl || text.substring(0, 100) + "...",
          credibilityScore: finalPayload.credibilityScore,
          clickbaitScore: finalPayload.clickbaitScore,
          clickbaitReasoning: finalPayload.clickbaitReasoning,
          sourceTrustScore: finalPayload.sourceTrustScore,
          domainAnalysis: finalPayload.domainAnalysis,
          linkQuality: finalPayload.linkQuality,
          author: finalPayload.author,
          publishDate: finalPayload.publishDate,
          biasDetection: finalPayload.biasDetection,
          emotionalTone: finalPayload.emotionalTone,
          grammarScore: finalPayload.grammarScore,
          grammarFeedback: finalPayload.grammarFeedback,
          biasLeaning: finalPayload.biasLeaning,
          biasReasoning: finalPayload.biasReasoning,
          newsSummary: finalPayload.newsSummary,
          extractedClaims: finalPayload.extractedClaims,
          flashcards: finalPayload.flashcards,
          quiz: finalPayload.quiz,
        },
      });
      recordId = historyRecord.id;
    } catch (dbErr) {
      console.error("DB Save Error:", dbErr);
    }

    return NextResponse.json({ success: true, data: finalPayload, recordId }, { status: 200 });

  } catch (error: unknown) {
    console.error("Analysis Error:", error);
    const msg = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
