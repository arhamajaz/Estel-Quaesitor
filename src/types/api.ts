export type AnalyzeInputType = "url" | "text";
export type FactCheckVerdict = "true" | "false" | "mixed" | "unverified";
export type TrustLevel = "high" | "medium" | "low" | "unknown";

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    details?: unknown;
    request_id?: string;
  };
}

export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface RegisterPayload {
  email: string;
  password: string;
  name?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AnalyzePayload {
  type: AnalyzeInputType;
  content: string;
  title?: string;
}

export interface XaiFlaggedSentence {
  text: string;
  score: number;
  reason: string;
  fake_probability: number;
  bias_probability: number;
}

export interface AnalyzeResponse {
  final_trust_score: number;
  trust_score_explanation: {
    finalScore: number;
    category: string;
    deductions: string[];
    breakdown: {
      factCheckScore: number | null;
      aiScore: number | null;
      domainScore: number | null;
      effectiveWeights: {
        factCheck: number;
        ai: number;
        domain: number;
      };
      contributions: {
        factCheck: number;
        ai: number;
        domain: number;
      };
      preBiasScore: number;
      biasPenalty: number;
    };
  };
  ml_analysis: {
    fake_news_probability: number;
    clickbait_score: number;
    confidence: number;
    summary?: string;
    bias: {
      label: string;
      score: number;
      explanation: string;
    };
    explainability?: {
      flagged_sentences: XaiFlaggedSentence[];
      trigger_words: string[];
    };
  };
  fact_check_results: Array<{
    claim: string;
    verdict: FactCheckVerdict;
    confidence: number;
    publisher?: string;
    source_url?: string;
    reviewed_at?: string;
  }>;
  domain_analysis: {
    domain: string | null;
    root_domain?: string | null;
    skipped?: boolean;
    domain_trust_score?: number;
    reputation_score: number;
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
  };
}

export interface AnalyzeApiResponse extends AnalyzeResponse {
  meta: {
    request_id: string;
    processed_at: string;
    elapsed_ms: number;
  };
}

export interface HistoryItem {
  id: string;
  input_type: AnalyzeInputType;
  url: string | null;
  text_hash: string | null;
  final_trust_score: number;
  category: string;
  created_at: string;
}

export interface HistoryResponse {
  reports: HistoryItem[];
}

export interface LearningQuizOption {
  key: "A" | "B" | "C" | "D";
  text: string;
}

export interface LearningQuizQuestion {
  id: string;
  question: string;
  options: LearningQuizOption[];
  correct_option_key: "A" | "B" | "C" | "D";
  explanation: string;
}

export interface LearningFlashcard {
  id: string;
  front: string;
  back: string;
}

export interface LearningGeneratePayload {
  article_text: string;
  article_url?: string;
  analysis: AnalyzeResponse;
}

export interface LearningGenerateResponse {
  quiz_questions: LearningQuizQuestion[];
  flashcards: LearningFlashcard[];
}
