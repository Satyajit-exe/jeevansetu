import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "@/utils/AppError";
import { logger } from "@/utils/logger";
import { env } from "@/config/env";

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}`, code: "ROUTE_NOT_FOUND" });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (err instanceof ZodError) {
    return res.status(422).json({
      success: false,
      message: "Validation failed",
      code: "VALIDATION_ERROR",
      errors: err.errors.map((e) => ({ path: e.path.join("."), message: e.message })),
    });
  }

  if (err instanceof AppError) {
    if (err.statusCode >= 500) logger.error(err.message, { code: err.code, path: req.originalUrl });
    return res.status(err.statusCode).json({ success: false, message: err.message, code: err.code });
  }

  const error = err as Error & { code?: number };
  // Mongoose duplicate key
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: "Duplicate resource", code: "DUPLICATE" });
  }

  logger.error("Unhandled error", { message: error.message, stack: env.isProduction ? undefined : error.stack, path: req.originalUrl });

  return res.status(500).json({
    success: false,
    message: env.isProduction ? "Internal server error" : error.message,
    code: "INTERNAL_ERROR",
  });
}
