import { NextFunction, Request, Response } from "express";
import { ZodError, ZodTypeAny } from "zod";
import { sendError } from "../shared/http/ApiResponse";

type Source = "body" | "query" | "params";

export function validate(schema: ZodTypeAny, source: Source = "body") {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const parsed = schema.parse(req[source]);
      (req as any)[source] = parsed;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        return sendError(res, 422, "VALIDATION_ERROR", "Dados inválidos", err.flatten());
      }
      next(err);
    }
  };
}
