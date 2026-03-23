import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]/route";

const prisma = new PrismaClient();

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userId = (session?.user as { id?: string })?.id;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse limit parameter
    const { searchParams } = new URL(req.url);
    const limitParam = searchParams.get("limit");
    const limit = limitParam ? parseInt(limitParam, 10) : 10;

    const histories = await prisma.analysisHistory.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    // Map the database records to the shape expected by HistoryItem in the frontend
    const mappedReports = histories.map(history => ({
      id: history.id,
      category: history.credibilityScore > 70 ? "Reliable" : history.credibilityScore > 30 ? "Mixed" : "Unreliable",
      final_trust_score: history.credibilityScore,
      text_hash: history.textAnalyzed.substring(0, 15) + "...",
      created_at: history.createdAt.toISOString(),
      url: undefined, // Only textual analysis is currently supported in DB schema directly without extra fields
    }));

    return NextResponse.json({ success: true, reports: mappedReports }, { status: 200 });
  } catch (error: unknown) {
    console.error("History Error:", error);
    const msg = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
