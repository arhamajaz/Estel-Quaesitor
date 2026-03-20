import { randomUUID } from "crypto";
import { NextFunction, Request, Response } from "express";

declare module "express-serve-static-core" {
  interface Request {
    requestId?: string;
  }
}

export function requestIdMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const headerId = req.header("x-request-id");
  req.requestId = headerId && headerId.trim() ? headerId : randomUUID();
  res.setHeader("x-request-id", req.requestId);
  next();
}
