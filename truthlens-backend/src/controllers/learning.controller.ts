import { NextFunction, Request, Response } from "express";
import {
  learningGenerateRequestSchema,
} from "../dto/learning-generate.dto";
import { LearningService } from "../services/learning.service";
import { ValidationError } from "../errors/validation-error";

export class LearningController {
  constructor(private readonly learningService: LearningService) {}

  generate = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const parsed = learningGenerateRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError(
          "Invalid learning generation payload",
          parsed.error.flatten()
        );
      }

      const result = await this.learningService.generate(parsed.data);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };
}
