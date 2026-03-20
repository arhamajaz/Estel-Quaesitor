import cors, { CorsOptions } from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import pinoHttp from "pino-http";
import { HttpAiClient } from "./clients/ai.client";
import { HttpDomainAnalysisClient } from "./clients/domain-analysis.client";
import { GoogleFactCheckClient } from "./clients/fact-check.client";
import { createHttpClient } from "./config/http-client";
import { prisma } from "./config/prisma.client";
import { env } from "./config/env";
import { AnalyzeController } from "./controllers/analyze.controller";
import { AuthController } from "./controllers/auth.controller";
import { LearningController } from "./controllers/learning.controller";
import { buildAuthMiddleware } from "./middleware/auth.middleware";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.middleware";
import { requestIdMiddleware } from "./middleware/request-id.middleware";
import { PrismaAnalysisRepository } from "./repositories/analysis.repository";
import { buildAnalyzeRouter } from "./routes/analyze.routes";
import { buildAuthRouter } from "./routes/auth.routes";
import { healthRouter } from "./routes/health.routes";
import { buildLearningRouter } from "./routes/learning.routes";
import { DefaultAnalyzeService } from "./services/analyze.service";
import { DefaultAuthService } from "./services/auth.service";
import { OsintDomainAnalysisService } from "./services/domain-analysis.service";
import { DefaultFactCheckService } from "./services/fact-check.service";
import { LlmLearningService } from "./services/learning.service";
import { WeightedScoringService } from "./services/scoring.service";
import { logger } from "./utils/logger";

export function createApp() {
  const app = express();
  const allowedOrigins = env.CORS_ALLOWED_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (env.TRUST_PROXY) {
    app.set("trust proxy", 1);
  }

  const corsOptions: CorsOptions = {
    origin: (origin, callback) => {
      if (!origin) {
        callback(null, true);
        return;
      }

      if (allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      if (env.NODE_ENV !== "production") {
        callback(null, true);
        return;
      }

      callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
    maxAge: 86400,
  };

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );
  app.use(cors(corsOptions));
  app.use(express.json({ limit: "1mb" }));
  app.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.use(requestIdMiddleware);
  app.use(
    pinoHttp({
      logger,
      customProps: (req) => ({
        requestId: req.requestId,
      }),
    })
  );

  app.use((_req, res, next) => {
    res.setTimeout(env.REQUEST_TIMEOUT_MS);
    next();
  });

  const aiHttpClient = createHttpClient(
    env.AI_SERVICE_BASE_URL,
    env.AI_SERVICE_TIMEOUT_MS
  );
  const factCheckHttpClient = createHttpClient(
    env.FACT_CHECK_API_BASE_URL,
    env.FACT_CHECK_TIMEOUT_MS
  );
  const whoisHttpClient = createHttpClient(env.WHOIS_API_URL, env.WHOIS_TIMEOUT_MS);
  const safeBrowsingHttpClient = createHttpClient(
    env.SAFE_BROWSING_API_URL,
    env.SAFE_BROWSING_TIMEOUT_MS
  );
  const llmHttpClient = createHttpClient(env.LLM_API_BASE_URL, env.LLM_TIMEOUT_MS);

  const aiClient = new HttpAiClient(aiHttpClient);
  const factCheckClient = new GoogleFactCheckClient(factCheckHttpClient);
  const domainAnalysisClient = new HttpDomainAnalysisClient(
    whoisHttpClient,
    safeBrowsingHttpClient
  );

  const factCheckService = new DefaultFactCheckService(factCheckClient);
  const domainAnalysisService = new OsintDomainAnalysisService(domainAnalysisClient);
  const scoringService = new WeightedScoringService();
  const learningService = new LlmLearningService(llmHttpClient);
  const analysisRepository = new PrismaAnalysisRepository(prisma);
  const authService = new DefaultAuthService(prisma);
  const authMiddleware = buildAuthMiddleware(authService);

  const analyzeService = new DefaultAnalyzeService(
    aiClient,
    factCheckService,
    domainAnalysisService,
    scoringService,
    analysisRepository
  );
  const analyzeController = new AnalyzeController(analyzeService);
  const authController = new AuthController(authService);
  const learningController = new LearningController(learningService);

  // Keep API available even when DB is temporarily unavailable.
  prisma.$connect().catch((error) => {
    logger.error({ err: error }, "Database connection failed during startup");
  });

  app.use("/health", healthRouter);
  app.use("/api/v1", buildAnalyzeRouter(analyzeController, authMiddleware));
  app.use("/api/v1/auth", buildAuthRouter(authController, authMiddleware.requireAuth));
  app.use("/api/v1/learn", buildLearningRouter(learningController, authMiddleware.optionalAuth));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
