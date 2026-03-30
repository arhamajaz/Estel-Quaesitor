import prisma from "./prisma";

/**
 * Searches the FactCheckClaim table (LIAR dataset) for historical fact-checking context.
 * This function grounds the AI analysis in historical truth Ratings from PolitiFact.
 */
export async function findRelevantFactChecks(
  speakerName: string | null,
  keywords: string[]
): Promise<string | null> {
  try {
    // Basic sanitation: if no keywords, skip the query to save DB overhead
    if (!keywords || keywords.length === 0) return null;

    const keywordFilters = keywords.map((kw) => ({
      statement: { contains: kw, mode: "insensitive" as const },
    }));

    // Construct the search query based on speaker presence
    const whereClause: any = {
      OR: keywordFilters,
    };

    if (speakerName && speakerName.trim()) {
      // If speaker is provided, we use an AND to ensure relevant results for that person
      whereClause.AND = [
        {
          speaker: { contains: speakerName.trim(), mode: "insensitive" as const },
        }
      ];
    }

    // Note: We use an any-cast for the model access to bypass transient linting delays
    // while the Prisma client is regenerating in the background/HMR.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const results = await (prisma as any).factCheckClaim.findMany({
      where: whereClause,
      take: 5,
      // Prioritize most recent if available
      orderBy: { createdAt: 'desc' },
    });

    if (!results || results.length === 0) return null;

    // Format the results into a single string for effective AI prompt injection
    const formattedResults = results
      .map(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (res: any) =>
          `Speaker: ${res.speaker || "Unknown"} | Claim: "${res.statement}" | Historic PolitiFact Rating: [${res.label}]`
      )
      .join("\n");

    return `\n--- HISTORICAL DATABASE RESULTS ---\n${formattedResults}\n--- END HISTORICAL DATABASE ---\n`;
  } catch (err) {
    // Log error but return null so the rest of the API call remains functional
    console.error("Database search (FactCheckClaim) failed:", err);
    return null;
  }
}

