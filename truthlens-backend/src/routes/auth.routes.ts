import { RequestHandler, Router } from "express";
import { AuthController } from "../controllers/auth.controller";

export function buildAuthRouter(
  controller: AuthController,
  requireAuth: RequestHandler
): Router {
  const router = Router();
  router.post("/register", controller.register);
  router.post("/login", controller.login);
  router.get("/me", requireAuth, controller.me);
  return router;
}
