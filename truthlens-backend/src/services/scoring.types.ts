export type FactCheckVerdict = "true" | "false" | "mixed" | "unverified";

export interface MlScoringInput {
  fakeNewsProbability: number; // 0..1
  clickbaitScore: number; // 0..1
  biasLabel: string;
  confidence?: number; // 0..1
}

export interface FactCheckClaimInput {
  verdict: FactCheckVerdict;
  confidence?: number; // 0..1
}

export interface FactCheckScoringInput {
  claims: FactCheckClaimInput[];
}

export interface DomainScoringInput {
  reputationScore?: number; // 0..100
  domainAgeYears?: number | null;
  hasSsl?: boolean | null;
  isBlacklisted?: boolean | null;
  trustLevel?: "high" | "medium" | "low" | "unknown";
}

export interface TrustScoreInput {
  ml: MlScoringInput;
  factCheck?: FactCheckScoringInput;
  domain?: DomainScoringInput;
}

export type TrustCategory =
  | "Highly Reliable"
  | "Mostly Reliable"
  | "Mixed Reliability"
  | "Questionable"
  | "Likely Unreliable";

export interface TrustScoreBreakdown {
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
}

export interface TrustScoreResult {
  finalScore: number;
  category: TrustCategory;
  breakdown: TrustScoreBreakdown;
  deductions: string[];
}
