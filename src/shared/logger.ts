import winston from "winston";
import { isProduction } from "../config/env";

const SENSITIVE_KEYS = ["password", "passwordHash", "token", "accessToken", "refreshToken", "authorization"];

function redact(info: winston.Logform.TransformableInfo): winston.Logform.TransformableInfo {
  for (const key of Object.keys(info)) {
    if (SENSITIVE_KEYS.some((s) => key.toLowerCase().includes(s.toLowerCase()))) {
      (info as Record<string, unknown>)[key] = "[REDACTED]";
    }
  }
  return info;
}

const redactFormat = winston.format((info) => redact(info))();

export const logger = winston.createLogger({
  level: isProduction ? "info" : "debug",
  format: winston.format.combine(
    redactFormat,
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    isProduction ? winston.format.json() : winston.format.simple()
  ),
  transports: [new winston.transports.Console()],
});
