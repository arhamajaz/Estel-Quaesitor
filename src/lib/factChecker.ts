import prisma from "./prisma";

/**
 * Searches the FactCheckClaim table (LIAR dataset) for historical fact-checking context.
 * Grounds the AI analysis in historical truth ratings from PolitiFact and other sources.
 */
export async function findRelevantFactChecks(
  speakerName: string | null,
  keywords: string[]
): Promise<string | null> {
  try {
    // If no keywords provided, skip to save DB resources
    if (!keywords || keywords.length === 0) return null;

    // Build the query
    // prisma-client-js generated from our updated schema provides `factCheckClaim`
    const factCheckClaim = (prisma as any).factCheckClaim;
    if (!factCheckClaim) {
      console.warn("[TruthLens] FactCheckClaim model not found on Prisma client. Ensure 'npx prisma generate' was run.");
      return null;
    }

    // Build where clause
    const whereClause: any = {
      OR: keywords.map((kw) => ({
        statement: { contains: kw, mode: "insensitive" },
      })),
    };

    // If speaker is provided, apply it as an AND constraint
    if (speakerName && speakerName.trim()) {
      whereClause.AND = [
        {
          speaker: { contains: speakerName.trim(), mode: "insensitive" },
        },
      ];
    }

    const results = await factCheckClaim.findMany({
      where: whereClause,
      take: 5,
      orderBy: { createdAt: "desc" },
    });

    if (!results || results.length === 0) return null;

    // Format for LLM prompt injection
    const formattedResults = results
      .map(
        (res: any) =>
          `Speaker: ${res.speaker || "Unknown"} | Claim: "${res.statement}" | Historic Truth Rating: [${res.label}]`
      )
      .join("\n");

    return `\n--- HISTORICAL FACT-CHECK CONTEXT (POLITIFACT) ---\n${formattedResults}\n--- END HISTORICAL CONTEXT ---\n`;
  } catch (err) {
    console.error("[TruthLens] Database search (FactCheckClaim) failed:", err);
    return null;
  }
}
