import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middlewares/validate";
import { publicBookingRateLimiter } from "../../middlewares/rateLimiter";
import { AssistantPublicController } from "./assistant-public.controller";
import { sendMessageSchema, startSessionSchema } from "./assistant.schemas";

export const assistantPublicRouter = Router();

assistantPublicRouter.use(publicBookingRateLimiter);

assistantPublicRouter.post(
  "/:slug/start",
  validate(startSessionSchema),
  asyncHandler(AssistantPublicController.start)
);
assistantPublicRouter.post(
  "/:slug/message",
  validate(sendMessageSchema),
  asyncHandler(AssistantPublicController.message)
);
