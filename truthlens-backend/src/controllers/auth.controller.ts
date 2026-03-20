import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AuthenticationError } from "../errors/authentication-error";
import { ValidationError } from "../errors/validation-error";
import { AuthService } from "../services/auth.service";

const registerSchema = z.object({
  email: z.string().trim().email().max(191),
  password: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Z]/, "Password must include at least one uppercase character")
    .regex(/[a-z]/, "Password must include at least one lowercase character")
    .regex(/[0-9]/, "Password must include at least one number"),
  name: z.string().trim().max(120).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(191),
  password: z.string().min(8).max(128),
});

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError(
          "Invalid register payload",
          parsed.error.flatten()
        );
      }

      const result = await this.authService.register({
        email: parsed.data.email,
        password: parsed.data.password,
        name: parsed.data.name ?? null,
      });

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  login = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new ValidationError("Invalid login payload", parsed.error.flatten());
      }

      const result = await this.authService.login({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  me = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.user) {
        throw new AuthenticationError("Authentication required");
      }

      const profile = await this.authService.getProfile(req.user.id);
      res.status(200).json(profile);
    } catch (error) {
      next(error);
    }
  };
}
