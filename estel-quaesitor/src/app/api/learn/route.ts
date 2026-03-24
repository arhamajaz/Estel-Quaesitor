import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string })?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { article_text, article_url, analysis, recordId } = body;

    const sourceMaterial = article_text || article_url || JSON.stringify(analysis);

    if (!sourceMaterial) {
      return NextResponse.json({ error: "Missing source material." }, { status: 400 });
    }

    const prompt = `
      Act as an expert educator. Based on the following material, generate a study pack.
      Return EXACTLY this JSON format:
      {
        "flashcards": [
          { "id": "1", "front": "Question...", "back": "Answer..." }
        ],
        "quiz_questions": [
          {
            "id": "q1",
            "question": "...",
            "options": [
              { "key": "A", "text": "..." },
              { "key": "B", "text": "..." },
              { "key": "C", "text": "..." },
              { "key": "D", "text": "..." }
            ],
            "correct_option_key": "A",
            "explanation": "..."
          }
        ]
      }
      Material: "${sourceMaterial}"
    `;

    const geminiResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });

    let rawText = geminiResponse.text || "{}";
    rawText = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
    const result = JSON.parse(rawText);

    if (recordId) {
      try {
        const { PrismaClient } = await import('@prisma/client');
        const prisma = new PrismaClient();
        await prisma.analysisHistory.update({
          where: { id: recordId },
          data: {
            flashcards: result.flashcards,
            quiz: result.quiz_questions
          }
        });
      } catch (dbError) {
        console.error("Failed to persist learning materials to DB:", dbError);
      }
    }

    return NextResponse.json(result, { status: 200 });

  } catch (error: unknown) {
    console.error("Learn API Error:", error);
    const msg = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
