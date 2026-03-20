import { z } from "zod";

export const analyzeTypeSchema = z.enum(["url", "text"]);

export type AnalyzeInputType = z.infer<typeof analyzeTypeSchema>;

export const analyzeRequestSchema = z.object({
  type: analyzeTypeSchema,
  content: z
    .string()
    .trim()
    .min(1, "content is required")
    .max(20000, "content exceeds 20,000 characters"),
});

export type AnalyzeRequestDto = z.infer<typeof analyzeRequestSchema>;
