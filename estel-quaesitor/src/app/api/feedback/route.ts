import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

/**
 * POST /api/feedback
 * Collects user feedback on specific AI analysis reports.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { analysisId, isCorrect, userComment, flaggedField } = body;

    // 1. Basic Validation
    if (!analysisId || typeof isCorrect !== "boolean") {
      return NextResponse.json(
        { error: "400 Bad Request: 'analysisId' and 'isCorrect' (boolean) are required." },
        { status: 400 }
      );
    }

    // 2. Database Persistence
    const feedback = await prisma.feedback.create({
      data: {
        analysisId,
        isCorrect,
        userComment: userComment || null,
        flaggedField: flaggedField || null,
      },
    });

    return NextResponse.json(
      { 
        success: true, 
        message: "Thank you! Your feedback helps us improve TruthLens accuracy.",
        feedbackId: feedback.id 
      },
      { status: 200 }
    );

  } catch (error: unknown) {
    console.error("Feedback submission error:", error);
    
    // Check if error is due to an invalid analysisId (foreign key constraint)
    if ((error as any).code === "P2003") {
      return NextResponse.json(
        { error: "Invalid analysisId: No such report exists." },
        { status: 400 }
      );
    }

    const msg = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
