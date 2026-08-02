import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/authenticate";
import { attachEstablishment } from "../../middlewares/attachEstablishment";
import { AvailabilityController } from "./availability.controller";
import { availabilityQuerySchema } from "./availability.schemas";

export const availabilityRouter = Router();

availabilityRouter.use(authenticate, attachEstablishment);

availabilityRouter.get("/", validate(availabilityQuerySchema, "query"), asyncHandler(AvailabilityController.get));
