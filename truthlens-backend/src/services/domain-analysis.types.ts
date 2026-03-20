export type DomainCheckStatus =
  | "ok"
  | "timeout"
  | "error"
  | "unavailable"
  | "skipped";

/**
 * Generic WHOIS JSON response shape.
 * Providers vary heavily, so we intentionally model this as a loose object
 * and normalize in the service layer.
 */
export interface WhoisApiRawResponse {
  [key: string]: unknown;
}

export interface WhoisLookupResult {
  domain: string;
  createdAt: Date | null;
  ageMonths: number | null;
  ageYears: number | null;
  raw: WhoisApiRawResponse;
}

export interface SafeBrowsingApiRequest {
  client: {
    clientId: string;
    clientVersion: string;
  };
  threatInfo: {
    threatTypes: string[];
    platformTypes: string[];
    threatEntryTypes: string[];
    threatEntries: Array<{ url: string }>;
  };
}

export interface SafeBrowsingApiMatch {
  threatType?: string;
  platformType?: string;
  threatEntryType?: string;
  threat?: { url?: string };
  cacheDuration?: string;
}

export interface SafeBrowsingApiResponse {
  matches?: SafeBrowsingApiMatch[];
}

export interface ReputationLookupResult {
  blacklisted: boolean;
  source: "static" | "safe-browsing";
  reason: string;
}

export interface SslCheckResult {
  valid: boolean;
  authorized: boolean;
  expiresAt: Date | null;
  issuer: string | null;
}

export interface DomainAnalysisResult {
  domain: string | null;
  root_domain: string | null;
  skipped: boolean;
  domain_trust_score: number; // 0..100
  domain_flags: string[];
  trust_level: "high" | "medium" | "low" | "unknown";
  domain_age_months: number | null;
  domain_age_years: number | null;
  ssl_valid: boolean | null;
  ssl_authorized: boolean | null;
  ssl_expires_at: string | null;
  blacklist_hit: boolean | null;
  safe_browsing_hit: boolean | null;
  checks: {
    whois: DomainCheckStatus;
    ssl: DomainCheckStatus;
    reputation: DomainCheckStatus;
  };
}
