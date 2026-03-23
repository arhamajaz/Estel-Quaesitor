import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { GoogleGenAI } from "@google/genai";
import axios from "axios";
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
    const userId = (session?.user as { id?: string })?.id; // Cast to bypass TS error since NextAuth default session type lacks 'id'

    const body = await req.json();
    const { text } = body;

    // --- TASK 1: STRICT VALIDATION ---
    if (!text || typeof text !== "string" || text.trim() === "") {
      return NextResponse.json({ error: "Missing or invalid text property." }, { status: 400 });
    }
    
    if (text.length > MAX_TEXT_LENGTH) {
      return NextResponse.json({ 
        error: `Payload too large. Submitted ${text.length} characters. Maximum allowed is ${MAX_TEXT_LENGTH}.` 
      }, { status: 400 });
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
    // Map over claims and return an array of Promises
    const factCheckPromises = llmResult.extractedClaims.map(async (claim: string) => {
      try {
        const factCheckApiUrl = `https://factchecktools.googleapis.com/v1alpha1/claims:search`;
        const { data } = await axios.get(factCheckApiUrl, {
          params: { query: claim, key: process.env.GOOGLE_FACT_CHECK_API_KEY },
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

      // Default fallback return if API fails or no match found
      return {
        claim,
        verdict: "Unverified (No matches found)",
        sourceUrl: null,
        publisher: null,
      };
    });

    // Execute all API requests simultaneously
    const factCheckResults = await Promise.all(factCheckPromises);

    const finalPayload = {
      credibilityScore: llmResult.credibilityScore,
      biasDetection: llmResult.biasDetection,
      emotionalTone: llmResult.emotionalTone,
      extractedClaims: factCheckResults,
    };

    // --- TASK 3: DATABASE LINKING ---
    const historyRecord = await prisma.analysisHistory.create({
      data: {
        userId: userId || null, // Tied to session IF logged in
        textAnalyzed: text,
        credibilityScore: finalPayload.credibilityScore,
        biasDetection: finalPayload.biasDetection,
        emotionalTone: finalPayload.emotionalTone,
        extractedClaims: finalPayload.extractedClaims, 
      },
    });

    return NextResponse.json({ success: true, data: finalPayload, recordId: historyRecord.id }, { status: 200 });

  } catch (error: unknown) {
    console.error("Analysis Error:", error);
    const msg = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
