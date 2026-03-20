import type { FactCheckResultDto, FactCheckVerdict } from "../dto/analyze-response.dto";

/**
 * Raw Google Fact Check Tools API shapes.
 * Docs: https://developers.google.com/fact-check/tools/api/reference/rest/v1alpha1/claims/search
 */
export interface GoogleFactCheckPublisher {
  name?: string;
  site?: string;
}

export interface GoogleFactCheckClaimReview {
  publisher?: GoogleFactCheckPublisher;
  url?: string;
  title?: string;
  textualRating?: string;
  languageCode?: string;
  reviewDate?: string;
}

export interface GoogleFactCheckClaim {
  text?: string;
  claimant?: string;
  claimDate?: string;
  claimReview?: GoogleFactCheckClaimReview[];
}

export interface GoogleFactCheckSearchResponse {
  claims?: GoogleFactCheckClaim[];
  nextPageToken?: string;
}

/**
 * Internal normalized shape consumed by scoring/orchestration.
 */
export interface StandardizedFactCheckClaim extends FactCheckResultDto {
  raw_rating?: string;
}

export interface FactCheckVerdictCounts {
  true: number;
  false: number;
  mixed: number;
  unverified: number;
}

export interface FactCheckSummary {
  query: string;
  overall_verdict: FactCheckVerdict;
  total_claims: number;
  counts: FactCheckVerdictCounts;
}

export interface FactCheckAnalysisResult {
  query: string;
  claims: StandardizedFactCheckClaim[];
  summary: FactCheckSummary;
}
