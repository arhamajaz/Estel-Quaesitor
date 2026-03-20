import { RequestHandler, Router } from "express";
import { LearningController } from "../controllers/learning.controller";

export function buildLearningRouter(
  controller: LearningController,
  optionalAuth: RequestHandler
): Router {
  const router = Router();
  router.post("/generate", optionalAuth, controller.generate);
  return router;
}
