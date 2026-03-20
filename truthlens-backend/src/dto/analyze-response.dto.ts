import type { TrustScoreResult } from "../services/scoring.types";

export type BiasLabel =
  | "left"
  | "center-left"
  | "center"
  | "center-right"
  | "right"
  | "unknown";

export type FactCheckVerdict = "true" | "false" | "mixed" | "unverified";

export type TrustLevel = "high" | "medium" | "low" | "unknown";

export interface XaiFlaggedSentenceDto {
  text: string;
  score: number; // 0..1
  reason: string;
  fake_probability: number; // 0..1
  bias_probability: number; // 0..1
}

export interface XaiExplainabilityDto {
  flagged_sentences: XaiFlaggedSentenceDto[];
  trigger_words: string[];
}

export interface MlAnalysisDto {
  fake_news_probability: number; // 0..1
  bias: {
    label: BiasLabel;
    score: number; // 0..1 intensity
    explanation: string;
  };
  clickbait_score: number; // 0..1
  confidence: number; // 0..1
  explainability?: XaiExplainabilityDto;
  summary?: string;
}

export interface FactCheckResultDto {
  claim: string;
  verdict: FactCheckVerdict;
  confidence: number; // 0..1
  publisher?: string;
  source_url?: string;
  reviewed_at?: string;
}

export interface DomainAnalysisDto {
  domain: string | null;
  root_domain?: string | null;
  skipped?: boolean;
  domain_trust_score?: number; // 0..100
  reputation_score: number; // 0..100
  trust_level: TrustLevel;
  domain_flags?: string[];
  reasons: string[];
  domain_age_months?: number | null;
  domain_age_years?: number | null;
  ssl_valid?: boolean | null;
  ssl_authorized?: boolean | null;
  ssl_expires_at?: string | null;
  blacklist_hit?: boolean | null;
  safe_browsing_hit?: boolean | null;
  checks?: {
    whois: "ok" | "timeout" | "error" | "unavailable" | "skipped";
    ssl: "ok" | "timeout" | "error" | "unavailable" | "skipped";
    reputation: "ok" | "timeout" | "error" | "unavailable" | "skipped";
  };
}

export interface AnalyzeResponseDto {
  final_trust_score: number; // 0..100
  trust_score_explanation: TrustScoreResult;
  ml_analysis: MlAnalysisDto;
  fact_check_results: FactCheckResultDto[];
  domain_analysis: DomainAnalysisDto;
}

export interface AnalyzeApiResponseDto extends AnalyzeResponseDto {
  meta: {
    request_id: string;
    processed_at: string;
    elapsed_ms: number;
  };
}
