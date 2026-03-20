import tls from "node:tls";
import { DomainAnalysisClient } from "../clients/domain-analysis.client";
import { AnalyzeInputType } from "../dto/analyze-request.dto";
import { DomainAnalysisDto, TrustLevel } from "../dto/analyze-response.dto";
import {
  DomainAnalysisResult,
  DomainCheckStatus,
  SslCheckResult,
  WhoisLookupResult,
} from "./domain-analysis.types";
import { logger } from "../utils/logger";

const KNOWN_HIGH_RISK_DOMAINS = new Set<string>([
  "infowars.com",
  "theonion.com",
  "beforeitsnews.com",
  "naturalnews.com",
  "yournewswire.com",
  "newswars.com",
  "worldtruth.tv",
  "weeklyworldnews.com",
  "satirewire.com",
  "realrawnews.com",
]);

const COMMON_MULTI_PART_TLDS = new Set<string>([
  "co.uk",
  "org.uk",
  "gov.uk",
  "ac.uk",
  "com.au",
  "net.au",
  "org.au",
  "co.in",
  "org.in",
  "com.br",
  "com.mx",
  "co.jp",
  "com.tr",
  "co.za",
]);

export interface DomainAnalysisService {
  analyze(type: AnalyzeInputType, content: string): Promise<DomainAnalysisDto>;
}

export class OsintDomainAnalysisService implements DomainAnalysisService {
  constructor(private readonly client: DomainAnalysisClient) {}

  async analyze(type: AnalyzeInputType, content: string): Promise<DomainAnalysisDto> {
    if (type !== "url") {
      return this.toDto(this.skippedResult("Input is plain text. Domain analysis skipped."));
    }

    const extractedDomain = this.extractRootDomain(content);
    if (!extractedDomain) {
      return this.toDto(
        this.skippedResult("Unable to parse a valid domain from URL input.")
      );
    }

    const rootDomain = extractedDomain;
    const domainFlags: string[] = [];

    const [whoisResult, sslResult, reputationResult] = await Promise.allSettled([
      this.lookupWhois(rootDomain),
      this.checkSsl(rootDomain),
      this.checkReputation(rootDomain),
    ]);

    const whois = whoisResult.status === "fulfilled" ? whoisResult.value : null;
    const ssl = sslResult.status === "fulfilled" ? sslResult.value : null;
    const reputation =
      reputationResult.status === "fulfilled"
        ? reputationResult.value
        : {
            blacklisted: false,
            safeBrowsingHit: null as boolean | null,
            notes: ["Reputation service unavailable."],
            status: "error" as DomainCheckStatus,
          };

    const checks: DomainAnalysisResult["checks"] = {
      whois: this.toCheckStatus(whoisResult),
      ssl: this.toCheckStatus(sslResult),
      reputation:
        reputationResult.status === "fulfilled"
          ? reputation.status
          : this.toCheckStatus(reputationResult),
    };

    if (whoisResult.status === "rejected") {
      logger.warn({ err: whoisResult.reason, rootDomain }, "WHOIS lookup failed");
      domainFlags.push("WHOIS lookup unavailable. Domain age could not be verified.");
    }
    if (sslResult.status === "rejected") {
      logger.warn({ err: sslResult.reason, rootDomain }, "SSL check failed");
      domainFlags.push("SSL inspection failed due to network/handshake issues.");
    }
    if (reputationResult.status === "rejected") {
      logger.warn(
        { err: reputationResult.reason, rootDomain },
        "Reputation lookup failed"
      );
      domainFlags.push("Reputation API unavailable. Static blacklist used only.");
    }

    const scoring = this.computeDomainScore({
      rootDomain,
      whois,
      ssl,
      blacklisted: reputation.blacklisted,
      safeBrowsingHit: reputation.safeBrowsingHit,
      flags: domainFlags,
      notes: reputation.notes,
    });

    return this.toDto({
      domain: rootDomain,
      root_domain: rootDomain,
      skipped: false,
      domain_trust_score: scoring.score,
      domain_flags: scoring.flags,
      trust_level: this.toTrustLevel(scoring.score),
      domain_age_months: whois?.ageMonths ?? null,
      domain_age_years: whois?.ageYears ?? null,
      ssl_valid: ssl?.valid ?? null,
      ssl_authorized: ssl?.authorized ?? null,
      ssl_expires_at: ssl?.expiresAt ? ssl.expiresAt.toISOString() : null,
      blacklist_hit: reputation.blacklisted,
      safe_browsing_hit: reputation.safeBrowsingHit,
      checks,
    });
  }

  private skippedResult(reason: string): DomainAnalysisResult {
    return {
      domain: null,
      root_domain: null,
      skipped: true,
      domain_trust_score: 50,
      domain_flags: [reason],
      trust_level: "unknown",
      domain_age_months: null,
      domain_age_years: null,
      ssl_valid: null,
      ssl_authorized: null,
      ssl_expires_at: null,
      blacklist_hit: null,
      safe_browsing_hit: null,
      checks: {
        whois: "skipped",
        ssl: "skipped",
        reputation: "skipped",
      },
    };
  }

  /**
   * Root domain extraction helper:
   * - https://news.suspicious.com/article -> suspicious.com
   * - https://foo.bar.bbc.co.uk/path      -> bbc.co.uk
   */
  private extractRootDomain(inputUrl: string): string | null {
    try {
      const parsed = new URL(inputUrl);
      const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
      if (!hostname) {
        return null;
      }

      if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname === "localhost") {
        return hostname;
      }

      const labels = hostname.split(".").filter(Boolean);
      if (labels.length <= 2) {
        return hostname.replace(/^www\./, "");
      }

      const suffix = labels.slice(-2).join(".");
      if (COMMON_MULTI_PART_TLDS.has(suffix) && labels.length >= 3) {
        return labels.slice(-3).join(".");
      }

      return labels.slice(-2).join(".");
    } catch {
      return null;
    }
  }

  private async lookupWhois(domain: string): Promise<WhoisLookupResult | null> {
    const raw = await this.client.fetchWhois(domain);
    if (!raw) {
      return null;
    }

    const createdDate = this.extractCreationDate(raw);
    const ageMonths = createdDate ? this.monthsSince(createdDate) : null;
    const ageYears = ageMonths === null ? null : Number((ageMonths / 12).toFixed(2));

    return {
      domain,
      createdAt: createdDate,
      ageMonths,
      ageYears,
      raw,
    };
  }

  private extractCreationDate(raw: Record<string, unknown>): Date | null {
    const datePaths: Array<Array<string>> = [
      ["WhoisRecord", "createdDate"],
      ["WhoisRecord", "createdDateNormalized", "0"],
      ["WhoisRecord", "registryData", "createdDate"],
      ["WhoisRecord", "registryData", "createdDateNormalized", "0"],
      ["result", "created"],
      ["created"],
      ["creationDate"],
    ];

    for (const path of datePaths) {
      const candidate = this.getNestedValue(raw, path);
      if (typeof candidate === "string" && candidate.trim()) {
        const parsed = new Date(candidate);
        if (!Number.isNaN(parsed.getTime())) {
          return parsed;
        }
      }
    }

    return null;
  }

  private getNestedValue(
    source: Record<string, unknown>,
    path: string[]
  ): unknown {
    let current: unknown = source;
    for (const key of path) {
      if (current === null || typeof current !== "object") {
        return undefined;
      }

      if (Array.isArray(current)) {
        const index = Number(key);
        current = Number.isInteger(index) ? current[index] : undefined;
        continue;
      }

      current = (current as Record<string, unknown>)[key];
    }
    return current;
  }

  private monthsSince(date: Date): number {
    const now = new Date();
    const years = now.getUTCFullYear() - date.getUTCFullYear();
    const months = now.getUTCMonth() - date.getUTCMonth();
    const total = years * 12 + months;
    return Math.max(0, total);
  }

  private checkSsl(domain: string): Promise<SslCheckResult> {
    return new Promise((resolve, reject) => {
      const socket = tls.connect({
        host: domain,
        port: 443,
        servername: domain,
        rejectUnauthorized: false,
      });

      const timeout = setTimeout(() => {
        socket.destroy(new Error("SSL timeout"));
      }, 3500);

      socket.on("secureConnect", () => {
        clearTimeout(timeout);
        const cert = socket.getPeerCertificate();
        const validTo =
          cert && typeof cert.valid_to === "string" && cert.valid_to
            ? new Date(cert.valid_to)
            : null;
        const validDate = validTo ? validTo.getTime() > Date.now() : false;
        const hasCertificate = !!cert && Object.keys(cert).length > 0;

        const issuerName =
          cert && typeof cert.issuer === "object"
            ? (cert.issuer.O as string | undefined) ?? null
            : null;

        socket.end();
        resolve({
          valid: hasCertificate && validDate,
          authorized: socket.authorized,
          expiresAt: validTo && !Number.isNaN(validTo.getTime()) ? validTo : null,
          issuer: issuerName,
        });
      });

      socket.on("error", (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });
  }

  private async checkReputation(domain: string): Promise<{
    blacklisted: boolean;
    safeBrowsingHit: boolean | null;
    notes: string[];
    status: DomainCheckStatus;
  }> {
    const notes: string[] = [];
    const isStaticBlacklisted = this.matchesStaticBlacklist(domain);
    if (isStaticBlacklisted) {
      notes.push("Domain is in local known risky/satirical source list.");
    }

    let safeBrowsingHit: boolean | null = null;
    let status: DomainCheckStatus = "unavailable";
    try {
      safeBrowsingHit = await this.client.lookupSafeBrowsing(domain);
      if (safeBrowsingHit === true) {
        notes.push("Google Safe Browsing reported threat matches.");
        status = "ok";
      } else if (safeBrowsingHit === false) {
        notes.push("No threat match in Google Safe Browsing.");
        status = "ok";
      } else {
        notes.push("Safe Browsing check unavailable.");
        status = "unavailable";
      }
    } catch (error) {
      notes.push("Safe Browsing API error.");
      logger.warn({ err: error, domain }, "Safe Browsing lookup failed");
      status = "error";
    }

    return {
      blacklisted: isStaticBlacklisted || safeBrowsingHit === true,
      safeBrowsingHit,
      notes,
      status,
    };
  }

  private matchesStaticBlacklist(domain: string): boolean {
    for (const blocked of KNOWN_HIGH_RISK_DOMAINS) {
      if (domain === blocked || domain.endsWith(`.${blocked}`)) {
        return true;
      }
    }
    return false;
  }

  private computeDomainScore(input: {
    rootDomain: string;
    whois: WhoisLookupResult | null;
    ssl: SslCheckResult | null;
    blacklisted: boolean;
    safeBrowsingHit: boolean | null;
    flags: string[];
    notes: string[];
  }): { score: number; flags: string[] } {
    let score = 55;
    const flags = [...input.flags];

    if (input.whois?.ageMonths !== null && input.whois?.ageMonths !== undefined) {
      if (input.whois.ageMonths < 6) {
        score -= 30;
        flags.push(`Domain is extremely new (${input.whois.ageMonths} months).`);
      } else if (input.whois.ageMonths < 12) {
        score -= 20;
        flags.push(`Domain is recently registered (${input.whois.ageMonths} months).`);
      } else if (input.whois.ageMonths < 24) {
        score -= 8;
        flags.push(`Domain is relatively new (${input.whois.ageMonths} months).`);
      } else if (input.whois.ageMonths >= 60) {
        score += 8;
        flags.push(`Domain age indicates long-term presence (${input.whois.ageMonths} months).`);
      }
    } else {
      flags.push("Domain age could not be determined.");
    }

    if (input.ssl) {
      if (input.ssl.valid) {
        score += 12;
        flags.push("Valid SSL certificate found.");
      } else {
        score -= 12;
        flags.push("SSL certificate invalid/expired.");
      }
    } else {
      flags.push("SSL status unavailable.");
    }

    if (input.blacklisted) {
      score -= 45;
      flags.push("Domain triggered blacklist/reputation warnings.");
    } else if (input.safeBrowsingHit === false) {
      score += 4;
    }

    if ((input.rootDomain.match(/\d/g) ?? []).length >= 3) {
      score -= 8;
      flags.push("Domain contains many digits, common in low-trust hosts.");
    }

    if ((input.rootDomain.match(/-/g) ?? []).length >= 2) {
      score -= 6;
      flags.push("Domain has multiple hyphens, possible impersonation risk.");
    }

    for (const note of input.notes) {
      if (note.includes("unavailable")) {
        flags.push(note);
      }
    }

    return {
      score: clampScore(score),
      flags: dedupe(flags),
    };
  }

  private toTrustLevel(score: number): TrustLevel {
    if (score >= 75) {
      return "high";
    }
    if (score >= 50) {
      return "medium";
    }
    return "low";
  }

  private toCheckStatus(
    settled:
      | PromiseSettledResult<unknown>
      | PromiseSettledResult<WhoisLookupResult | null>
      | PromiseSettledResult<SslCheckResult>
  ): DomainCheckStatus {
    if (settled.status === "fulfilled") {
      if (settled.value === null) {
        return "unavailable";
      }
      return "ok";
    }

    const message =
      settled.reason instanceof Error
        ? settled.reason.message.toLowerCase()
        : String(settled.reason).toLowerCase();
    if (message.includes("timeout")) {
      return "timeout";
    }
    return "error";
  }

  private toDto(result: DomainAnalysisResult): DomainAnalysisDto {
    return {
      domain: result.domain,
      root_domain: result.root_domain,
      skipped: result.skipped,
      domain_trust_score: result.domain_trust_score,
      reputation_score: result.domain_trust_score,
      trust_level: result.trust_level,
      domain_flags: result.domain_flags,
      reasons: result.domain_flags,
      domain_age_months: result.domain_age_months,
      domain_age_years: result.domain_age_years,
      ssl_valid: result.ssl_valid,
      ssl_authorized: result.ssl_authorized,
      ssl_expires_at: result.ssl_expires_at,
      blacklist_hit: result.blacklist_hit,
      safe_browsing_hit: result.safe_browsing_hit,
      checks: result.checks,
    };
  }
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function dedupe(values: string[]): string[] {
  return [...new Set(values)];
}
