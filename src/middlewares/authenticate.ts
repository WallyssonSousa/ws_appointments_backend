import { NextFunction, Request, Response } from "express";
import { AppError } from "../shared/errors/AppError";
import { verifyAccessToken } from "../shared/security/tokens";

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return next(AppError.unauthorized("Token de acesso ausente"));
  }

  const token = header.slice("Bearer ".length).trim();

  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, name: payload.name, email: payload.email };
    next();
  } catch {
    next(AppError.unauthorized("Token de acesso inválido ou expirado"));
  }
}
