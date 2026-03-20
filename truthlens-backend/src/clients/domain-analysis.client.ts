import axios, { AxiosInstance } from "axios";
import { env } from "../config/env";
import {
  ExternalServiceError,
  ExternalServiceTimeoutError,
} from "../errors/external-service-error";
import {
  SafeBrowsingApiRequest,
  SafeBrowsingApiResponse,
  WhoisApiRawResponse,
} from "../services/domain-analysis.types";

export interface DomainAnalysisClient {
  fetchWhois(domain: string): Promise<WhoisApiRawResponse | null>;
  lookupSafeBrowsing(domain: string): Promise<boolean | null>;
}

export class HttpDomainAnalysisClient implements DomainAnalysisClient {
  private readonly whoisApiKey: string;
  private readonly safeBrowsingApiKey: string;

  constructor(
    private readonly whoisHttpClient: AxiosInstance,
    private readonly safeBrowsingHttpClient: AxiosInstance
  ) {
    this.whoisApiKey = env.WHOIS_API_KEY || "";
    this.safeBrowsingApiKey =
      env.SAFE_BROWSING_API_KEY || env.GOOGLE_API_KEY || "";
  }

  async fetchWhois(domain: string): Promise<WhoisApiRawResponse | null> {
    if (!this.whoisApiKey) {
      return null;
    }

    try {
      const response = await this.whoisHttpClient.get<WhoisApiRawResponse>("", {
        params: {
          apiKey: this.whoisApiKey,
          domainName: domain,
          outputFormat: "JSON",
        },
      });

      return response.data ?? null;
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.code === "ECONNABORTED") {
        throw new ExternalServiceTimeoutError(
          "WHOIS API",
          env.WHOIS_TIMEOUT_MS
        );
      }

      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      const details = axios.isAxiosError(error)
        ? error.response?.data ?? error.message
        : error;

      // Do not explode orchestration for provider-side malformed query handling.
      if (status === 400 || status === 404 || status === 422) {
        return null;
      }

      throw new ExternalServiceError(
        "WHOIS API",
        "failed to retrieve registration metadata",
        502,
        details
      );
    }
  }

  async lookupSafeBrowsing(domain: string): Promise<boolean | null> {
    if (!this.safeBrowsingApiKey) {
      return null;
    }

    const requestBody: SafeBrowsingApiRequest = {
      client: {
        clientId: "truthlens-backend",
        clientVersion: "1.0.0",
      },
      threatInfo: {
        threatTypes: [
          "MALWARE",
          "SOCIAL_ENGINEERING",
          "UNWANTED_SOFTWARE",
          "POTENTIALLY_HARMFUL_APPLICATION",
        ],
        platformTypes: ["ANY_PLATFORM"],
        threatEntryTypes: ["URL"],
        threatEntries: [{ url: `https://${domain}/` }, { url: `http://${domain}/` }],
      },
    };

    try {
      const response = await this.safeBrowsingHttpClient.post<SafeBrowsingApiResponse>(
        `?key=${encodeURIComponent(this.safeBrowsingApiKey)}`,
        requestBody
      );

      const matches = response.data?.matches ?? [];
      return matches.length > 0;
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.code === "ECONNABORTED") {
        throw new ExternalServiceTimeoutError(
          "Safe Browsing API",
          env.SAFE_BROWSING_TIMEOUT_MS
        );
      }

      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      const details = axios.isAxiosError(error)
        ? error.response?.data ?? error.message
        : error;

      // Graceful fallback for auth/quota issues.
      if (status === 400 || status === 401 || status === 403 || status === 429) {
        return null;
      }

      throw new ExternalServiceError(
        "Safe Browsing API",
        "failed to evaluate domain reputation",
        502,
        details
      );
    }
  }
}
