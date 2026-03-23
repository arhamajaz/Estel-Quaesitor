import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { GoogleGenAI } from "@google/genai";
import axios from "axios";
import * as cheerio from "cheerio";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";

const prisma = new PrismaClient();
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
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

    // --- TASK 2: URL SCRAPING LOGIC ---
    if (targetUrl) {
      try {
        const scrapeRes = await axios.get(targetUrl, { timeout: 10000 });
        const $ = cheerio.load(scrapeRes.data);
        // Extract core paragraphs and remove scripts/styles
        $('script, style, noscript, nav, footer, header').remove();
        const pTags = $('p').map((i, el) => $(el).text()).get().join('\n');
        text = pTags;
      } catch (scrapeErr) {
        console.error("Scraping error:", scrapeErr);
        return NextResponse.json({ error: "400 Bad Request: Could not scrape URL. The website might be blocking us or the URL is invalid." }, { status: 400 });
      }
    }

    // --- TASK 1: STRICT VALIDATION ---
    if (!text || typeof text !== "string" || text.trim() === "") {
      return NextResponse.json({ error: "Missing or invalid text property after parsing." }, { status: 400 });
    }
    
    if (text.length > MAX_TEXT_LENGTH) {
      text = text.substring(0, MAX_TEXT_LENGTH);
    }

    // Google Gemini Implementation
    const prompt = `
      Act as an expert journalist and fact-checker. Analyze the following text.
      Return EXACTLY this JSON format:
      {
        "credibilityScore": number from 0-100,
        "biasDetection": "string describing bias",
        "emotionalTone": "string describing tone",
        "extractedClaims": ["claim 1", "claim 2"]
      }
      Text: "${text}"
    `;

    const geminiResponse = await ai.models.generateContent({
      model: "gemini-1.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });

    let rawText = geminiResponse.text || "{}";
    rawText = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
    const llmResult = JSON.parse(rawText);
    
    if (!llmResult.extractedClaims || !Array.isArray(llmResult.extractedClaims)) {
      throw new Error("LLM failed to generate a valid response structure.");
    }

    // --- TASK 1: CONCURRENCY ---
    const factCheckPromises = llmResult.extractedClaims.map(async (claim: string) => {
      try {
        const factCheckApiUrl = `https://factchecktools.googleapis.com/v1alpha1/claims:search`;
        const { data } = await axios.get(factCheckApiUrl, {
          params: { query: claim, key: process.env.GOOGLE_FACT_CHECK_API_KEY },
          timeout: 8000,
        });

        if (data.claims && data.claims.length > 0) {
          const bestMatch = data.claims[0].claimReview[0];
          return {
            claim,
            verdict: bestMatch.textualRating || "Unverified",
            sourceUrl: bestMatch.url,
            publisher: bestMatch.publisher?.name || "Unknown Source",
          };
        }
      } catch (err) {
        console.error(`Fact check failed for claim: ${claim}`, err);
      }

      return {
        claim,
        verdict: "Unverified (No matches found)",
        sourceUrl: null,
        publisher: null,
      };
    });

    // Ensure Promise.all has broad catch to prevent unhandled rejections crashing the Vercel function
    const factCheckResults = await Promise.all(factCheckPromises).catch(err => {
      console.error("Promise.all Fact check failure:", err);
      return llmResult.extractedClaims.map((claim: string) => ({ claim, verdict: "Unverified", sourceUrl: null, publisher: null }));
    });

    const finalPayload = {
      credibilityScore: llmResult.credibilityScore,
      biasDetection: llmResult.biasDetection,
      emotionalTone: llmResult.emotionalTone,
      extractedClaims: factCheckResults,
    };

    // --- TASK 3: DATABASE LINKING ---
    let recordId = null;
    try {
      const historyRecord = await prisma.analysisHistory.create({
        data: {
          userId: userId || null,
          textAnalyzed: targetUrl || text.substring(0, 100) + "...", // Save URL or truncated text so DB isn't overloaded
          credibilityScore: finalPayload.credibilityScore,
          biasDetection: finalPayload.biasDetection,
          emotionalTone: finalPayload.emotionalTone,
          extractedClaims: finalPayload.extractedClaims, 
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
