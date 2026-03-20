import { NextFunction, Request, Response } from "express";
import { analyzeRequestSchema } from "../dto/analyze-request.dto";
import { AnalyzeApiResponseDto } from "../dto/analyze-response.dto";
import { AuthenticationError } from "../errors/authentication-error";
import { AnalyzeService } from "../services/analyze.service";
import { ValidationError } from "../errors/validation-error";

export class AnalyzeController {
  constructor(private readonly analyzeService: AnalyzeService) {}

  analyze = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    const start = Date.now();

    try {
      const parsed = analyzeRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Invalid request payload", parsed.error.flatten());
      }

      const result = await this.analyzeService.analyze(
        parsed.data,
        req.user?.id ?? null
      );
      const response: AnalyzeApiResponseDto = {
        ...result,
        meta: {
          request_id: req.requestId ?? "unknown",
          processed_at: new Date().toISOString(),
          elapsed_ms: Date.now() - start,
        },
      };

      res.status(200).json(response);
    } catch (error) {
      next(error);
    }
  };

  history = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const rawLimit = req.query.limit;
      const parsedLimit =
        typeof rawLimit === "string" && rawLimit.trim()
          ? Number.parseInt(rawLimit, 10)
          : undefined;
      const limit =
        parsedLimit !== undefined && Number.isFinite(parsedLimit)
          ? Math.max(1, Math.min(100, parsedLimit))
          : undefined;

      if (!req.user?.id) {
        throw new AuthenticationError("Login required to view history");
      }

      const reports = await this.analyzeService.getHistory(req.user.id, limit);
      res.status(200).json({ reports });
    } catch (error) {
      next(error);
    }
  };
}
