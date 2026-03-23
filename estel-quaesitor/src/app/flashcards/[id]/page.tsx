import { notFound } from "next/navigation";
import { PrismaClient } from "@prisma/client";
import { FlashcardsClient } from "./FlashcardsClient";

const prisma = new PrismaClient();

export default async function DynamicFlashcardsPage({ params }: { params: { id: string } }) {
  const record = await prisma.analysisHistory.findUnique({
    where: { id: params.id },
  });

  if (!record) {
    return notFound();
  }

  const extractedClaims = record.extractedClaims as Array<{ claim: string, verdict: string, publisher?: string }>;
  
  if (!extractedClaims || !Array.isArray(extractedClaims)) {
    return notFound();
  }

  // Convert database claims directly into a study pack
  const flashcards = extractedClaims.map((c, index) => ({
    id: String(index),
    front: `Claim: ${c.claim}`,
    back: `Verdict: ${c.verdict}\n\nSource: ${c.publisher || 'Unknown'}`
  }));

  const articleTitle = `Analysis Report #${record.id.substring(0, 8)}`;

  return <FlashcardsClient flashcards={flashcards} articleTitle={articleTitle} />;
}
