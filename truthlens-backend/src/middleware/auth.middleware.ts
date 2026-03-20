import { NextFunction, Request, Response } from "express";
import { AuthenticationError } from "../errors/authentication-error";
import { AuthService } from "../services/auth.service";

export interface AuthenticatedRequestUser {
  id: string;
  email: string;
  name: string | null;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedRequestUser;
    }
  }
}

export function buildAuthMiddleware(authService: AuthService) {
  const parseBearerToken = (headerValue?: string): string | null => {
    if (!headerValue) {
      return null;
    }
    const [scheme, token] = headerValue.split(" ");
    if (!scheme || !token || scheme.toLowerCase() !== "bearer") {
      return null;
    }
    return token.trim() || null;
  };

  const optionalAuth = (req: Request, _res: Response, next: NextFunction): void => {
    const token = parseBearerToken(req.header("authorization"));
    if (!token) {
      next();
      return;
    }

    try {
      const payload = authService.verifyAccessToken(token);
      req.user = {
        id: payload.sub,
        email: payload.email,
        name: payload.name,
      };
      next();
    } catch (error) {
      next(error);
    }
  };

  const requireAuth = (req: Request, _res: Response, next: NextFunction): void => {
    const token = parseBearerToken(req.header("authorization"));
    if (!token) {
      next(new AuthenticationError("Missing Bearer token"));
      return;
    }

    try {
      const payload = authService.verifyAccessToken(token);
      req.user = {
        id: payload.sub,
        email: payload.email,
        name: payload.name,
      };
      next();
    } catch (error) {
      next(error);
    }
  };

  return {
    optionalAuth,
    requireAuth,
  };
}
