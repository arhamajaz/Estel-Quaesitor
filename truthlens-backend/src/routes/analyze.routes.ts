import { RequestHandler, Router } from "express";
import { AnalyzeController } from "../controllers/analyze.controller";

export function buildAnalyzeRouter(
  controller: AnalyzeController,
  middlewares: {
    optionalAuth: RequestHandler;
    requireAuth: RequestHandler;
  }
): Router {
  const router = Router();
  router.post("/analyze", middlewares.optionalAuth, controller.analyze);
  router.get("/history", middlewares.requireAuth, controller.history);
  return router;
}
