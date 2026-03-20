import {
  FactCheckClaimInput,
  TrustCategory,
  TrustScoreInput,
  TrustScoreResult,
} from "./scoring.types";

/**
 * Centralized tuning constants for the trust-scoring algorithm.
 * Keep all scoring knobs here for fast experimentation and A/B tuning.
 */
export const SCORING_WEIGHTS = {
  pillars: {
    factCheck: 0.4,
    ai: 0.4,
    domain: 0.2,
  },
  ai: {
    clickbaitMaxPenalty: 20, // max points subtracted from AI trust pillar.
    confidenceFloor: 0.55, // lower confidence pulls score toward neutral.
    confidenceCeiling: 1.0,
  },
  domain: {
    ageBonusPerYear: 0.8,
    ageBonusCap: 12,
    noSslPenalty: 8,
    blacklistPenalty: 35,
  },
  biasModifier: {
    extremePenalty: 9,
    moderatePenalty: 5,
    unknownPenalty: 2,
  },
} as const;

export interface ScoringService {
  /**
   * Algorithm summary:
   * 1) Normalize each pillar to [0,100]:
   *    - Fact-check score: weighted average over verdict quality by confidence.
   *    - AI score: inverse(fakeNewsProbability) with clickbait penalty and
   *      confidence-based dampening toward neutral (50).
   *    - Domain score: base reputation plus domain-signal adjustments.
   * 2) Rebalance pillar weights when data is missing:
   *    - If fact-check data is absent, its 40% weight is redistributed
   *      proportionally to available pillars.
   * 3) Apply a small bias modifier:
   *    - Extreme/subjective framing subtracts a small fixed penalty.
   * 4) Clamp final output to [0,100]:
   *    final = max(0, min(100, preBiasScore - biasPenalty)).
   */
  calculateTrustScore(input: TrustScoreInput): TrustScoreResult;
}

export class WeightedScoringService implements ScoringService {
  calculateTrustScore(input: TrustScoreInput): TrustScoreResult {
    const deductions: string[] = [];

    const factCheckScore = this.computeFactCheckScore(input.factCheck?.claims);
    const aiScore = this.computeAiScore(input, deductions);
    const domainScore = this.computeDomainScore(input, deductions);

    const effectiveWeights = this.getEffectiveWeights({
      hasFactCheck: factCheckScore !== null,
      hasAi: aiScore !== null,
      hasDomain: domainScore !== null,
    });

    const contributions = {
      factCheck:
        factCheckScore === null ? 0 : round2(factCheckScore * effectiveWeights.factCheck),
      ai: aiScore === null ? 0 : round2(aiScore * effectiveWeights.ai),
      domain: domainScore === null ? 0 : round2(domainScore * effectiveWeights.domain),
    };

    const preBiasScore = round2(
      contributions.factCheck + contributions.ai + contributions.domain
    );
    const biasPenalty = round2(this.computeBiasPenalty(input.ml.biasLabel, deductions));

    const finalScoreRaw = preBiasScore - biasPenalty;
    const finalScore = clampToScore(finalScoreRaw);
    const category = this.scoreToCategory(finalScore);

    return {
      finalScore,
      category,
      breakdown: {
        factCheckScore: factCheckScore === null ? null : round2(factCheckScore),
        aiScore: aiScore === null ? null : round2(aiScore),
        domainScore: domainScore === null ? null : round2(domainScore),
        effectiveWeights: {
          factCheck: round2(effectiveWeights.factCheck),
          ai: round2(effectiveWeights.ai),
          domain: round2(effectiveWeights.domain),
        },
        contributions,
        preBiasScore,
        biasPenalty,
      },
      deductions,
    };
  }

  private computeFactCheckScore(claims?: FactCheckClaimInput[]): number | null {
    if (!claims || claims.length === 0) {
      return null;
    }

    const verdictBaseScore: Record<FactCheckClaimInput["verdict"], number> = {
      true: 100,
      mixed: 55,
      unverified: 45,
      false: 0,
    };

    let weightedSum = 0;
    let totalWeight = 0;

    for (const claim of claims) {
      const confidence = normalizeUnit(claim.confidence ?? 0.6);
      const weight = Math.max(0.1, confidence);
      weightedSum += verdictBaseScore[claim.verdict] * weight;
      totalWeight += weight;
    }

    if (totalWeight === 0) {
      return null;
    }

    return weightedSum / totalWeight;
  }

  private computeAiScore(input: TrustScoreInput, deductions: string[]): number | null {
    const fakeProbability = normalizeUnit(input.ml.fakeNewsProbability);
    const clickbaitScore = normalizeUnit(input.ml.clickbaitScore);
    const confidence = normalizeUnit(input.ml.confidence ?? 0.75);

    const fakeNewsTrust = (1 - fakeProbability) * 100;
    const clickbaitPenalty = clickbaitScore * SCORING_WEIGHTS.ai.clickbaitMaxPenalty;
    const rawAfterClickbait = fakeNewsTrust - clickbaitPenalty;

    // Confidence damping: low confidence moves result toward neutral.
    const confidenceScale = clampToUnit(
      SCORING_WEIGHTS.ai.confidenceFloor +
        confidence *
          (SCORING_WEIGHTS.ai.confidenceCeiling - SCORING_WEIGHTS.ai.confidenceFloor)
    );
    const dampedScore = 50 + (rawAfterClickbait - 50) * confidenceScale;

    if (clickbaitPenalty >= 1) {
      deductions.push(
        `-${round2(clickbaitPenalty)} points AI pillar penalty for clickbait risk (${round2(
          clickbaitScore
        )}).`
      );
    }

    return clampToScore(dampedScore);
  }

  private computeDomainScore(
    input: TrustScoreInput,
    deductions: string[]
  ): number | null {
    if (!input.domain) {
      return null;
    }

    const base = clampToScore(input.domain.reputationScore ?? 50);
    let adjusted = base;

    if (typeof input.domain.domainAgeYears === "number" && input.domain.domainAgeYears > 0) {
      const ageBonus = Math.min(
        input.domain.domainAgeYears * SCORING_WEIGHTS.domain.ageBonusPerYear,
        SCORING_WEIGHTS.domain.ageBonusCap
      );
      adjusted += ageBonus;
    }

    if (input.domain.hasSsl === false) {
      adjusted -= SCORING_WEIGHTS.domain.noSslPenalty;
      deductions.push(
        `-${SCORING_WEIGHTS.domain.noSslPenalty} points domain penalty for missing SSL.`
      );
    }

    if (input.domain.isBlacklisted === true) {
      adjusted -= SCORING_WEIGHTS.domain.blacklistPenalty;
      deductions.push(
        `-${SCORING_WEIGHTS.domain.blacklistPenalty} points domain penalty for blacklist hit.`
      );
    }

    return clampToScore(adjusted);
  }

  private computeBiasPenalty(biasLabel: string, deductions: string[]): number {
    const label = biasLabel.trim().toLowerCase();

    const extreme = new Set(["left", "right", "subjective", "extreme"]);
    const moderate = new Set(["center-left", "center-right"]);
    const neutral = new Set(["center", "objective"]);

    let penalty = 0;
    if (extreme.has(label)) {
      penalty = SCORING_WEIGHTS.biasModifier.extremePenalty;
    } else if (moderate.has(label)) {
      penalty = SCORING_WEIGHTS.biasModifier.moderatePenalty;
    } else if (neutral.has(label)) {
      penalty = 0;
    } else {
      penalty = SCORING_WEIGHTS.biasModifier.unknownPenalty;
    }

    if (penalty > 0) {
      deductions.push(`-${penalty} points bias modifier for '${biasLabel}' framing.`);
    }

    return penalty;
  }

  private getEffectiveWeights(availability: {
    hasFactCheck: boolean;
    hasAi: boolean;
    hasDomain: boolean;
  }): { factCheck: number; ai: number; domain: number } {
    const active = {
      factCheck: availability.hasFactCheck ? SCORING_WEIGHTS.pillars.factCheck : 0,
      ai: availability.hasAi ? SCORING_WEIGHTS.pillars.ai : 0,
      domain: availability.hasDomain ? SCORING_WEIGHTS.pillars.domain : 0,
    };

    const sum = active.factCheck + active.ai + active.domain;
    if (sum <= 0) {
      return { factCheck: 0, ai: 1, domain: 0 };
    }

    return {
      factCheck: active.factCheck / sum,
      ai: active.ai / sum,
      domain: active.domain / sum,
    };
  }

  private scoreToCategory(score: number): TrustCategory {
    if (score >= 85) {
      return "Highly Reliable";
    }
    if (score >= 70) {
      return "Mostly Reliable";
    }
    if (score >= 55) {
      return "Mixed Reliability";
    }
    if (score >= 40) {
      return "Questionable";
    }
    return "Likely Unreliable";
  }
}

function clampToUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function clampToScore(value: number): number {
  const clamped = Math.max(0, Math.min(100, value));
  return Math.round(clamped);
}

function normalizeUnit(value: number): number {
  if (Number.isNaN(value) || !Number.isFinite(value)) {
    return 0;
  }
  return clampToUnit(value);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
