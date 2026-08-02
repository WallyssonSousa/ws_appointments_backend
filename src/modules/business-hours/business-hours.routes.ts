import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/authenticate";
import { attachEstablishment } from "../../middlewares/attachEstablishment";
import { BusinessHoursController } from "./business-hours.controller";
import {
  createExceptionSchema,
  listExceptionsQuerySchema,
  updateBusinessHoursSchema,
} from "./business-hours.schemas";

export const businessHoursRouter = Router();

businessHoursRouter.use(authenticate, attachEstablishment);

businessHoursRouter.get("/", asyncHandler(BusinessHoursController.getWeek));
businessHoursRouter.put("/", validate(updateBusinessHoursSchema), asyncHandler(BusinessHoursController.updateWeek));

businessHoursRouter.get(
  "/exceptions",
  validate(listExceptionsQuerySchema, "query"),
  asyncHandler(BusinessHoursController.listExceptions)
);
businessHoursRouter.post(
  "/exceptions",
  validate(createExceptionSchema),
  asyncHandler(BusinessHoursController.createException)
);
businessHoursRouter.delete("/exceptions/:id", asyncHandler(BusinessHoursController.deleteException));
