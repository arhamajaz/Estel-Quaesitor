import { AxiosInstance } from "axios";
import { env } from "../config/env";
import {
  LearningGenerateRequestDto,
  LearningGenerateResponseDto,
  learningGenerateResponseSchema,
} from "../dto/learning-generate.dto";
import {
  ExternalServiceError,
  ExternalServiceTimeoutError,
} from "../errors/external-service-error";
import { logger } from "../utils/logger";

export const LEARNING_LLM_SYSTEM_PROMPT = `
You are TruthLens Learning Generator, an educational assistant for misinformation resistance.

Your task:
- Produce exactly 3 multiple-choice questions and exactly 3 flashcards.
- Focus on verified truth, factual corrections, source reliability, and critical-thinking takeaways.
- If claims are uncertain, frame them as "unverified" and avoid fabricated facts.
- Keep language concise and learner-friendly.

Critical output rules:
- Return VALID JSON only.
- Do not wrap JSON in markdown.
- Do not add extra keys.
- Use this exact schema:
{
  "quiz_questions": [
    {
      "id": "q1",
      "question": "string",
      "options": [
        {"key":"A","text":"string"},
        {"key":"B","text":"string"},
        {"key":"C","text":"string"},
        {"key":"D","text":"string"}
      ],
      "correct_option_key": "A",
      "explanation": "string"
    }
  ],
  "flashcards": [
    {
      "id": "f1",
      "front": "string",
      "back": "string"
    }
  ]
}
`.trim();

export interface LearningService {
  generate(input: LearningGenerateRequestDto): Promise<LearningGenerateResponseDto>;
}

interface OpenAiChatResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

export class LlmLearningService implements LearningService {
  constructor(private readonly httpClient: AxiosInstance) {}

  async generate(
    input: LearningGenerateRequestDto
  ): Promise<LearningGenerateResponseDto> {
    if (env.LLM_PROVIDER === "mock") {
      return this.mockResponse(input);
    }

    const payload =
      env.LLM_PROVIDER === "gemini"
        ? await this.callGemini(input)
        : await this.callOpenAi(input);

    const validated = learningGenerateResponseSchema.safeParse(payload);
    if (!validated.success) {
      throw new ExternalServiceError(
        "Learning LLM",
        "returned invalid JSON schema",
        502,
        validated.error.flatten()
      );
    }

    return validated.data;
  }

  private async callOpenAi(
    input: LearningGenerateRequestDto
  ): Promise<unknown> {
    const apiKey = env.OPENAI_API_KEY || env.LLM_API_KEY;
    if (!apiKey) {
      throw new ExternalServiceError(
        "OpenAI",
        "missing OPENAI_API_KEY/LLM_API_KEY"
      );
    }

    try {
      const response = await this.httpClient.post<OpenAiChatResponse>(
        "/chat/completions",
        {
          model: env.LLM_MODEL,
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: LEARNING_LLM_SYSTEM_PROMPT },
            { role: "user", content: this.buildUserPrompt(input) },
          ],
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
          },
        }
      );

      const content = response.data.choices?.[0]?.message?.content;
      if (!content) {
        throw new ExternalServiceError("OpenAI", "empty response content");
      }
      return this.parseJsonContent(content);
    } catch (error: unknown) {
      this.rethrowLlmError("OpenAI", error);
      throw error;
    }
  }

  private async callGemini(
    input: LearningGenerateRequestDto
  ): Promise<unknown> {
    const apiKey = env.GEMINI_API_KEY || env.LLM_API_KEY || env.GOOGLE_API_KEY;
    if (!apiKey) {
      throw new ExternalServiceError(
        "Gemini",
        "missing GEMINI_API_KEY/LLM_API_KEY/GOOGLE_API_KEY"
      );
    }

    try {
      const response = await this.httpClient.post<GeminiResponse>(
        `/models/${env.LLM_MODEL}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          systemInstruction: {
            parts: [{ text: LEARNING_LLM_SYSTEM_PROMPT }],
          },
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
          contents: [
            {
              role: "user",
              parts: [{ text: this.buildUserPrompt(input) }],
            },
          ],
        }
      );

      const text = response.data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        throw new ExternalServiceError("Gemini", "empty response content");
      }
      return this.parseJsonContent(text);
    } catch (error: unknown) {
      this.rethrowLlmError("Gemini", error);
      throw error;
    }
  }

  private parseJsonContent(content: string): unknown {
    try {
      return JSON.parse(content);
    } catch {
      const match = content.match(/\{[\s\S]*\}/);
      if (!match) {
        throw new ExternalServiceError(
          "Learning LLM",
          "response is not valid JSON"
        );
      }
      try {
        return JSON.parse(match[0]);
      } catch (error) {
        logger.warn(
          { err: error, rawContentLength: content.length },
          "Failed to parse LLM JSON response"
        );
        throw new ExternalServiceError(
          "Learning LLM",
          "response is not parseable JSON"
        );
      }
    }
  }

  private rethrowLlmError(serviceName: string, error: unknown): never {
    if (error instanceof ExternalServiceError) {
      throw error;
    }

    const axiosLike = error as {
      code?: string;
      response?: { status?: number; data?: unknown };
      message?: string;
    };

    if (axiosLike?.code === "ECONNABORTED") {
      throw new ExternalServiceTimeoutError(serviceName, env.LLM_TIMEOUT_MS);
    }

    const status = axiosLike?.response?.status ?? 502;
    throw new ExternalServiceError(
      serviceName,
      "failed to generate learning content",
      status >= 400 && status < 500 ? 400 : 502,
      axiosLike?.response?.data ?? axiosLike?.message
    );
  }

  private buildUserPrompt(input: LearningGenerateRequestDto): string {
    const factLines =
      input.analysis.fact_check_results.length > 0
        ? input.analysis.fact_check_results
            .slice(0, 8)
            .map(
              (item, index) =>
                `${index + 1}. Claim="${item.claim}" | Verdict=${item.verdict} | Confidence=${Math.round(
                  item.confidence * 100
                )}%`
            )
            .join("\n")
        : "No fact-check claims were returned; treat claims as unverified.";

    const flaggedSentences = (
      input.analysis.ml_analysis.explainability?.flagged_sentences ?? []
    )
      .slice(0, 5)
      .map(
        (item, index) =>
          `${index + 1}. "${item.text}" (risk=${Math.round(item.score * 100)}%, reason=${item.reason})`
      )
      .join("\n");

    const domain = input.analysis.domain_analysis;
    const domainFlags = (domain?.domain_flags ?? domain?.reasons ?? []).join("; ");
    const domainLines = [
      `Domain: ${domain?.domain ?? "unknown"}`,
      `Trust level: ${domain?.trust_level ?? "unknown"}`,
      `Reputation score: ${domain?.reputation_score ?? "unknown"}`,
      `Domain flags: ${domainFlags || "None"}`,
    ].join("\n");

    return `
Generate learner-friendly quiz + flashcards from this analysis.

Article URL: ${input.article_url ?? "N/A"}
Article Text (possibly partial): ${input.article_text.slice(0, 5000)}

Overall trust score: ${input.analysis.final_trust_score}
Bias label: ${input.analysis.ml_analysis.bias.label}

Fact-check evidence:
${factLines}

XAI flagged sentences:
${flaggedSentences || "None"}

Domain evidence:
${domainLines}

Rules:
1) Questions must test memory of verified truths/corrections.
2) Avoid repeating misinformation as if true.
3) Provide plausible distractors, but only one correct answer.
4) Keep explanations short and factual.
5) Return exactly 3 quiz questions and 3 flashcards.
`.trim();
  }

  private mockResponse(
    input: LearningGenerateRequestDto
  ): LearningGenerateResponseDto {
    const topClaim = input.analysis.fact_check_results[0];
    const claimText = topClaim?.claim ?? "No verified claim available";
    const verdict = topClaim?.verdict ?? "unverified";

    return {
      quiz_questions: [
        {
          id: "q1",
          question: "Which factor most strongly improves article trust in TruthLens?",
          options: [
            { key: "A", text: "Multiple true fact-check verdicts" },
            { key: "B", text: "Highly emotional wording" },
            { key: "C", text: "Newly registered domain" },
            { key: "D", text: "Missing source references" },
          ],
          correct_option_key: "A",
          explanation:
            "TruthLens weights verified fact-check outcomes heavily in trust scoring.",
        },
        {
          id: "q2",
          question: "What was the top detected verdict for the leading claim?",
          options: [
            { key: "A", text: "true" },
            { key: "B", text: "false" },
            { key: "C", text: "mixed" },
            { key: "D", text: "unverified" },
          ],
          correct_option_key:
            verdict === "true"
              ? "A"
              : verdict === "false"
                ? "B"
                : verdict === "mixed"
                  ? "C"
                  : "D",
          explanation:
            "This answer reflects the normalized fact-check verdict from the analysis response.",
        },
        {
          id: "q3",
          question: "Why should sensational trigger words be treated cautiously?",
          options: [
            { key: "A", text: "They often correlate with clickbait framing" },
            { key: "B", text: "They guarantee factual accuracy" },
            { key: "C", text: "They prove source authority" },
            { key: "D", text: "They reduce bias automatically" },
          ],
          correct_option_key: "A",
          explanation:
            "Sensational wording is frequently associated with manipulative or low-quality reporting.",
        },
      ],
      flashcards: [
        {
          id: "f1",
          front: "What is the fastest credibility check before sharing?",
          back: "Cross-check the core claim with independent fact-check sources and reputable outlets.",
        },
        {
          id: "f2",
          front: `Key claim from this article`,
          back: `${claimText} (Fact-check verdict: ${verdict})`,
        },
        {
          id: "f3",
          front: "How does domain reputation affect trust?",
          back: "Older, transparent, non-blacklisted domains generally score higher than unknown or suspicious sources.",
        },
      ],
    };
  }
}
