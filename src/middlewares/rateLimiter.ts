import rateLimit from "express-rate-limit";
import { env } from "../config/env";
import { sendError } from "../shared/http/ApiResponse";

export const generalRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: env.RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    sendError(res, 429, "RATE_LIMITED", "Muitas requisições. Tente novamente em instantes.");
  },
});

export const authRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    sendError(res, 429, "RATE_LIMITED", "Muitas tentativas. Tente novamente em instantes.");
  },
});

export const publicBookingRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    sendError(res, 429, "RATE_LIMITED", "Muitas requisições. Tente novamente em instantes.");
  },
});
