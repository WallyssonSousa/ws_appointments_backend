import "reflect-metadata";
import express, { Express } from "express";
import cors from "cors";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env";
import { apiRouter, publicRouter } from "./routes";
import { errorHandler } from "./middlewares/errorHandler";
import { notFoundHandler } from "./middlewares/notFound";
import { generalRateLimiter } from "./middlewares/rateLimiter";
import { openApiDocument } from "./docs/openapi";
import { sendSuccess } from "./shared/http/ApiResponse";

export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN === "*" ? true : env.CORS_ORIGIN.split(","),
      credentials: true,
    })
  );
  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));
  app.use(generalRateLimiter);

  app.get("/health", (req, res) => sendSuccess(res, { status: "ok", timestamp: new Date().toISOString() }));

  app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApiDocument));

  app.use("/api", apiRouter);
  app.use("/public", publicRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
