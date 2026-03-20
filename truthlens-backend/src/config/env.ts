import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(8080),
  TRUST_PROXY: z.coerce.boolean().default(true),
  CORS_ALLOWED_ORIGINS: z.string().default("http://localhost:3000,http://localhost:5173"),
  DATABASE_URL: z
    .string()
    .default("postgresql://postgres:postgres@localhost:5432/truthlens?schema=public"),
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),
  JWT_SECRET: z.string().min(16).default("dev-change-this-jwt-secret-1234"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(8).max(15).default(12),
  AI_SERVICE_BASE_URL: z.string().url().default("http://localhost:8001"),
  AI_SERVICE_TIMEOUT_MS: z.coerce.number().int().positive().default(8000),
  FACT_CHECK_API_BASE_URL: z
    .string()
    .url()
    .default("https://factchecktools.googleapis.com/v1alpha1"),
  GOOGLE_API_KEY: z.string().optional().default(""),
  FACT_CHECK_API_KEY: z.string().optional().default(""),
  FACT_CHECK_TIMEOUT_MS: z.coerce.number().int().positive().default(7000),
  WHOIS_API_URL: z.string().url().default("https://www.whoisxmlapi.com/whoisserver/WhoisService"),
  WHOIS_API_KEY: z.string().optional().default(""),
  WHOIS_TIMEOUT_MS: z.coerce.number().int().positive().default(4500),
  SAFE_BROWSING_API_URL: z
    .string()
    .url()
    .default("https://safebrowsing.googleapis.com/v4/threatMatches:find"),
  SAFE_BROWSING_API_KEY: z.string().optional().default(""),
  SAFE_BROWSING_TIMEOUT_MS: z.coerce.number().int().positive().default(4500),
  LLM_PROVIDER: z.enum(["openai", "gemini", "mock"]).default("openai"),
  LLM_API_BASE_URL: z.string().url().default("https://api.openai.com/v1"),
  LLM_MODEL: z.string().default("gpt-4o-mini"),
  LLM_API_KEY: z.string().optional().default(""),
  OPENAI_API_KEY: z.string().optional().default(""),
  GEMINI_API_KEY: z.string().optional().default(""),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(12000),
  ANALYSIS_CACHE_TTL_HOURS: z.coerce.number().int().positive().default(24),
  HISTORY_DEFAULT_LIMIT: z.coerce.number().int().positive().default(10),
  REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),
  MOCK_EXTERNAL_SERVICES: z.coerce.boolean().default(false),
});

export type Env = z.infer<typeof envSchema>;

export const env: Env = envSchema.parse(process.env);
