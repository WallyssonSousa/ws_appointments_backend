import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../shared/errors/AppError";
import { sendError } from "../shared/http/ApiResponse";
import { logger } from "../shared/logger";
import { isProduction } from "../config/env";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error(err.message, { code: err.code, stack: err.stack });
    }
    return sendError(res, err.statusCode, err.code, err.message, err.details);
  }

  if (err instanceof ZodError) {
    return sendError(res, 422, "VALIDATION_ERROR", "Dados inválidos", err.flatten());
  }

  const error = err as Error;
  logger.error(error?.message ?? "Erro desconhecido", { stack: error?.stack });

  return sendError(
    res,
    500,
    "INTERNAL_ERROR",
    "Erro interno do servidor",
    isProduction ? undefined : { message: error?.message, stack: error?.stack }
  );
}
