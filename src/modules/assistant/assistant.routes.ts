import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/authenticate";
import { attachEstablishment } from "../../middlewares/attachEstablishment";
import { requireFeature } from "../../middlewares/requireFeature";
import { Feature } from "../plans/plans.constants";
import { AssistantController } from "./assistant.controller";
import { updateAssistantConfigSchema } from "./assistant.schemas";

export const assistantRouter = Router();

assistantRouter.use(authenticate, attachEstablishment, requireFeature(Feature.ASSISTANT));

assistantRouter.get("/config", asyncHandler(AssistantController.getConfig));
assistantRouter.patch("/config", validate(updateAssistantConfigSchema), asyncHandler(AssistantController.updateConfig));
