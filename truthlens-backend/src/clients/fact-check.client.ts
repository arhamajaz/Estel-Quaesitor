import axios, { AxiosInstance } from "axios";
import { env } from "../config/env";
import {
  ExternalServiceError,
  ExternalServiceTimeoutError,
} from "../errors/external-service-error";
import { GoogleFactCheckSearchResponse } from "../services/fact-check.types";

export interface FactCheckClient {
  searchClaims(query: string): Promise<GoogleFactCheckSearchResponse>;
}

export class GoogleFactCheckClient implements FactCheckClient {
  private readonly maxRetries = 1;
  private readonly apiKey: string;

  constructor(private readonly httpClient: AxiosInstance) {
    // Supports both legacy and new env key names.
    this.apiKey = env.GOOGLE_API_KEY || env.FACT_CHECK_API_KEY || "";
  }

  async searchClaims(query: string): Promise<GoogleFactCheckSearchResponse> {
    // Graceful fallback: no key means we cannot call Google, return empty payload.
    if (!this.apiKey) {
      return { claims: [] };
    }

    for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
      try {
        const response = await this.httpClient.get<GoogleFactCheckSearchResponse>(
          "/claims:search",
          {
            params: {
              query,
              key: this.apiKey,
              languageCode: "en-US",
              pageSize: 10,
            },
          }
        );

        return response.data ?? { claims: [] };
      } catch (error: unknown) {
        if (axios.isAxiosError(error) && error.code === "ECONNABORTED") {
          throw new ExternalServiceTimeoutError(
            "Google Fact Check API",
            env.FACT_CHECK_TIMEOUT_MS
          );
        }

        if (!axios.isAxiosError(error)) {
          throw new ExternalServiceError(
            "Google Fact Check API",
            "unexpected error while searching claims",
            502,
            error
          );
        }

        const status = error.response?.status;
        const data = error.response?.data ?? error.message;

        // Retry only transient failures.
        const retryable = status === 429 || (status !== undefined && status >= 500);
        if (retryable && attempt < this.maxRetries) {
          await sleep(250 * (attempt + 1));
          continue;
        }

        if (status === 429) {
          throw new ExternalServiceError(
            "Google Fact Check API",
            "rate limit exceeded",
            503,
            data
          );
        }

        if (status !== undefined && status >= 500) {
          throw new ExternalServiceError(
            "Google Fact Check API",
            "service unavailable",
            502,
            data
          );
        }

        // Invalid query from upstream perspective should not fail user analysis.
        if (status === 400 || status === 422) {
          return { claims: [] };
        }

        throw new ExternalServiceError(
          "Google Fact Check API",
          "failed to retrieve claim reviews",
          502,
          data
        );
      }
    }

    return { claims: [] };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
