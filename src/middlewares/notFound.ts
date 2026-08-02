import { Request, Response } from "express";
import { sendError } from "../shared/http/ApiResponse";

export function notFoundHandler(req: Request, res: Response) {
  return sendError(res, 404, "NOT_FOUND", `Rota ${req.method} ${req.originalUrl} não encontrada`);
}
