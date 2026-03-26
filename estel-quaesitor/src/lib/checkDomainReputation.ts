import axios from "axios";

export interface DomainReputation {
  domainAge: string | null;       // e.g. "3 years" or "12 days"
  registrationDate: string | null;
  isSafeBrowsingFlagged: boolean;
  safeBrowsingThreats: string[];
}

/**
 * Calculates a human-readable domain age from a WHOIS creation date string.
 */
function calculateDomainAge(creationDateStr: string): string | null {
  try {
    const created = new Date(creationDateStr);
    if (isNaN(created.getTime())) return null;

    const now = new Date();
    const diffMs = now.getTime() - created.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays < 1) return "Less than 1 day";
    if (diffDays < 30) return `${diffDays} day${diffDays > 1 ? "s" : ""}`;
    if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return `${months} month${months > 1 ? "s" : ""}`;
    }
    const years = Math.floor(diffDays / 365);
    return `${years} year${years > 1 ? "s" : ""}`;
  } catch {
    return null;
  }
}

/**
 * Performs a WHOIS lookup using the whois-json package.
 * Wrapped in a try/catch so failures don't crash the pipeline.
 */
async function lookupWhois(domain: string): Promise<{ domainAge: string | null; registrationDate: string | null }> {
  try {
    // Dynamic import to avoid bundling issues in edge runtimes
    const whoisJson = (await import("whois-json")).default;
    const result = await whoisJson(domain);

    // whois-json returns an object; creationDate may be a string or array
    let creationDate: string | null = null;
    if (result.creationDate) {
      creationDate = Array.isArray(result.creationDate)
        ? result.creationDate[0]
        : result.creationDate;
    } else if (result.createdDate) {
      creationDate = Array.isArray(result.createdDate)
        ? result.createdDate[0]
        : result.createdDate;
    }

    return {
      domainAge: creationDate ? calculateDomainAge(creationDate) : null,
      registrationDate: creationDate || null,
    };
  } catch (err) {
    console.error("WHOIS lookup failed:", err);
    return { domainAge: null, registrationDate: null };
  }
}

/**
 * Checks Google Safe Browsing API for threats.
 * Requires GOOGLE_SAFE_BROWSING_API_KEY in env; falls back to GEMINI_API_KEY.
 */
async function checkSafeBrowsing(url: string): Promise<{ isFlagged: boolean; threats: string[] }> {
  const apiKey =
    process.env.GOOGLE_SAFE_BROWSING_API_KEY ||
    process.env.GOOGLE_FACT_CHECK_API_KEY ||
    process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.warn("No Safe Browsing API key available — skipping check.");
    return { isFlagged: false, threats: [] };
  }

  try {
    const { data } = await axios.post(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${apiKey}`,
      {
        client: { clientId: "truthlens", clientVersion: "1.0.0" },
        threatInfo: {
          threatTypes: [
            "MALWARE",
            "SOCIAL_ENGINEERING",
            "UNWANTED_SOFTWARE",
            "POTENTIALLY_HARMFUL_APPLICATION",
          ],
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: [{ url }],
        },
      },
      { timeout: 5000 }
    );

    if (data.matches && data.matches.length > 0) {
      const threats = data.matches.map(
        (m: { threatType: string }) => m.threatType
      );
      return { isFlagged: true, threats };
    }

    return { isFlagged: false, threats: [] };
  } catch (err) {
    console.error("Safe Browsing API error:", err);
    return { isFlagged: false, threats: [] };
  }
}

/**
 * Master function: runs WHOIS + Safe Browsing in parallel.
 */
export async function checkDomainReputation(url: string): Promise<DomainReputation> {
  let domain: string;
  try {
    domain = new URL(url).hostname;
  } catch {
    return {
      domainAge: null,
      registrationDate: null,
      isSafeBrowsingFlagged: false,
      safeBrowsingThreats: [],
    };
  }

  const [whoisResult, safeBrowsingResult] = await Promise.all([
    lookupWhois(domain),
    checkSafeBrowsing(url),
  ]);

  return {
    domainAge: whoisResult.domainAge,
    registrationDate: whoisResult.registrationDate,
    isSafeBrowsingFlagged: safeBrowsingResult.isFlagged,
    safeBrowsingThreats: safeBrowsingResult.threats,
  };
}
