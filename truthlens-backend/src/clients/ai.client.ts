import axios, { AxiosInstance } from "axios";
import { AnalyzeRequestDto } from "../dto/analyze-request.dto";
import {
  BiasLabel,
  MlAnalysisDto,
  XaiExplainabilityDto,
} from "../dto/analyze-response.dto";
import {
  ExternalServiceError,
  ExternalServiceTimeoutError,
} from "../errors/external-service-error";
import { env } from "../config/env";
import { clampUnit } from "../utils/score.util";

export interface AiClient {
  analyze(input: AnalyzeRequestDto): Promise<MlAnalysisDto>;
}

interface AiServiceRawResponse {
  bias_label?: string;
  fake_news_probability?: number;
  clickbait_score?: number;
  sentiment?: string;
  explainability?: {
    flagged_sentences?: Array<{
      text?: string;
      score?: number;
      reason?: string;
      fake_probability?: number;
      bias_probability?: number;
    }>;
    trigger_words?: string[];
  };
}

export class HttpAiClient implements AiClient {
  constructor(private readonly httpClient: AxiosInstance) {}

  async analyze(input: AnalyzeRequestDto): Promise<MlAnalysisDto> {
    if (env.MOCK_EXTERNAL_SERVICES) {
      return this.mockAnalysis(input.content);
    }

    try {
      const aiText = this.toAiTextInput(input);
      const response = await this.httpClient.post<AiServiceRawResponse>(
        "/api/v1/ml/analyze",
        {
          text: aiText,
        }
      );

      const payload = response.data;
      const fakeNewsProbability = clampUnit(payload.fake_news_probability ?? 0.5);
      const confidence = clampUnit(0.5 + Math.abs(fakeNewsProbability - 0.5));

      return {
        fake_news_probability: fakeNewsProbability,
        bias: {
          label: this.normalizeBiasLabel(payload.bias_label),
          score: fakeNewsProbability,
          explanation: this.buildBiasExplanation(
            payload.bias_label,
            payload.sentiment
          ),
        },
        clickbait_score: clampUnit(payload.clickbait_score ?? 0.2),
        confidence,
        explainability: this.normalizeExplainability(payload.explainability),
        summary: this.buildSummary(payload),
      };
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.code === "ECONNABORTED") {
        throw new ExternalServiceTimeoutError(
          "AI microservice",
          env.AI_SERVICE_TIMEOUT_MS
        );
      }

      if (axios.isAxiosError(error)) {
        const upstreamStatus = error.response?.status ?? 502;
        const isClientError = upstreamStatus >= 400 && upstreamStatus < 500;
        throw new ExternalServiceError(
          "AI microservice",
          "failed to process content",
          isClientError ? 400 : 502,
          error.response?.data ?? error.message
        );
      }

      throw new ExternalServiceError("AI microservice", "failed to process content");
    }
  }

  private normalizeBiasLabel(input?: string): BiasLabel {
    const label = (input ?? "unknown").toLowerCase();
    switch (label) {
      case "left":
      case "center-left":
      case "center":
      case "center-right":
      case "right":
        return label;
      case "objective":
        return "center";
      case "subjective":
        return "unknown";
      default:
        return "unknown";
    }
  }

  private toAiTextInput(input: AnalyzeRequestDto): string {
    // Current Python service expects plain text. For URL mode, provide context text
    // until a fetch/extraction pipeline is introduced.
    if (input.type === "url") {
      return `Analyze this linked article for fake news patterns, bias, and clickbait signals. URL: ${input.content}`;
    }
    return input.content;
  }

  private buildBiasExplanation(
    rawBiasLabel?: string,
    sentiment?: string
  ): string {
    const biasLabel = rawBiasLabel ?? "unknown";
    const sentimentLabel = sentiment ?? "unknown";
    return `AI service inferred bias='${biasLabel}' and sentiment='${sentimentLabel}'.`;
  }

  private buildSummary(payload: AiServiceRawResponse): string {
    const fakeNewsProbability = clampUnit(payload.fake_news_probability ?? 0.5);
    return `fake_news_probability=${fakeNewsProbability}, sentiment=${payload.sentiment ?? "unknown"}`;
  }

  private normalizeExplainability(
    raw?: AiServiceRawResponse["explainability"]
  ): XaiExplainabilityDto {
    const flaggedSentences = (raw?.flagged_sentences ?? [])
      .filter((item) => typeof item?.text === "string" && item.text.trim().length > 0)
      .slice(0, 3)
      .map((item) => ({
        text: item.text!.trim(),
        score: clampUnit(item.score ?? 0),
        reason: (item.reason ?? "Elevated narrative risk").trim(),
        fake_probability: clampUnit(item.fake_probability ?? 0),
        bias_probability: clampUnit(item.bias_probability ?? 0),
      }));

    const triggerWords = (raw?.trigger_words ?? [])
      .filter((word): word is string => typeof word === "string" && word.trim().length > 0)
      .map((word) => word.trim().toLowerCase())
      .slice(0, 20);

    return {
      flagged_sentences: flaggedSentences,
      trigger_words: [...new Set(triggerWords)],
    };
  }

  private mockAnalysis(text: string): MlAnalysisDto {
    const normalized = text.toLowerCase();
    const clickbaitSignals = [
      "shocking",
      "you won't believe",
      "must read",
      "breaking",
      "urgent",
      "secret",
      "exposed",
      "!!!",
    ];

    const leftSignals = [
      "progressive",
      "equality",
      "social justice",
      "public healthcare",
      "regulation",
    ];
    const rightSignals = [
      "tax cuts",
      "traditional values",
      "free market",
      "border security",
      "small government",
    ];

    const clickbaitHits = clickbaitSignals.filter((s) =>
      normalized.includes(s)
    ).length;
    const clickbaitScore = clampUnit(clickbaitHits / clickbaitSignals.length);

    const leftHits = leftSignals.filter((s) => normalized.includes(s)).length;
    const rightHits = rightSignals.filter((s) => normalized.includes(s)).length;

    let biasLabel: BiasLabel = "center";
    if (leftHits > rightHits) {
      biasLabel = leftHits - rightHits > 1 ? "left" : "center-left";
    } else if (rightHits > leftHits) {
      biasLabel = rightHits - leftHits > 1 ? "right" : "center-right";
    }

    const biasScore = clampUnit(
      Math.abs(leftHits - rightHits) / Math.max(1, leftHits + rightHits)
    );

    return {
      fake_news_probability: clampUnit(0.5 + clickbaitScore * 0.3 + biasScore * 0.2),
      bias: {
        label: biasLabel,
        score: biasScore,
        explanation:
          "Mock AI analysis used. Replace with the Python model inference response.",
      },
      clickbait_score: clickbaitScore,
      confidence: 0.72,
      explainability: {
        flagged_sentences: [
          {
            text: text.slice(0, 180),
            score: clampUnit(0.55 + clickbaitScore * 0.3),
            reason: "Potentially sensational wording",
            fake_probability: clampUnit(0.45 + clickbaitScore * 0.3),
            bias_probability: biasScore,
          },
        ],
        trigger_words: clickbaitSignals.filter((signal) => normalized.includes(signal)),
      },
      summary: "ML model estimated sentiment framing and headline sensationalism.",
    };
  }
}
