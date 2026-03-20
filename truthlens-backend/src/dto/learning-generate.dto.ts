import { z } from "zod";

export const learningGenerateRequestSchema = z.object({
  article_text: z.string().trim().min(1).max(120_000),
  article_url: z.string().trim().url().optional(),
  analysis: z
    .object({
      final_trust_score: z.number().min(0).max(100),
      ml_analysis: z
        .object({
          bias: z.object({
            label: z.string(),
            explanation: z.string().optional(),
          }),
          explainability: z
            .object({
              flagged_sentences: z
                .array(
                  z.object({
                    text: z.string(),
                    score: z.number().min(0).max(1),
                    reason: z.string(),
                    fake_probability: z.number().min(0).max(1),
                    bias_probability: z.number().min(0).max(1),
                  })
                )
                .optional(),
              trigger_words: z.array(z.string()).optional(),
            })
            .optional(),
        })
        .passthrough(),
      fact_check_results: z.array(
        z.object({
          claim: z.string(),
          verdict: z.string(),
          confidence: z.number().min(0).max(1),
          publisher: z.string().optional(),
          source_url: z.string().optional(),
        })
      ),
      domain_analysis: z
        .object({
          domain: z.string().nullable().optional(),
          trust_level: z.string().optional(),
          reputation_score: z.number().optional(),
          domain_flags: z.array(z.string()).optional(),
          reasons: z.array(z.string()).optional(),
        })
        .passthrough()
        .optional(),
    })
    .passthrough(),
});

const optionSchema = z.object({
  key: z.enum(["A", "B", "C", "D"]),
  text: z.string().min(4).max(240),
});

const quizQuestionSchema = z.object({
  id: z.string().min(1).max(50),
  question: z.string().min(8).max(260),
  options: z.array(optionSchema).length(4),
  correct_option_key: z.enum(["A", "B", "C", "D"]),
  explanation: z.string().min(8).max(320),
});

const flashcardSchema = z.object({
  id: z.string().min(1).max(50),
  front: z.string().min(8).max(180),
  back: z.string().min(8).max(280),
});

export const learningGenerateResponseSchema = z.object({
  quiz_questions: z.array(quizQuestionSchema).length(3),
  flashcards: z.array(flashcardSchema).length(3),
});

export type LearningGenerateRequestDto = z.infer<typeof learningGenerateRequestSchema>;
export type LearningGenerateResponseDto = z.infer<typeof learningGenerateResponseSchema>;
