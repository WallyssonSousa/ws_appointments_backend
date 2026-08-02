import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middlewares/validate";
import { publicBookingRateLimiter } from "../../middlewares/rateLimiter";
import { PublicBookingController } from "./public-booking.controller";
import { createPublicAppointmentSchema, publicAvailabilityQuerySchema } from "./public-booking.schemas";

export const publicBookingRouter = Router();

publicBookingRouter.use(publicBookingRateLimiter);

publicBookingRouter.get("/:slug", asyncHandler(PublicBookingController.getProfile));
publicBookingRouter.get("/:slug/services", asyncHandler(PublicBookingController.getServices));
publicBookingRouter.get("/:slug/business-hours", asyncHandler(PublicBookingController.getBusinessHours));
publicBookingRouter.get(
  "/:slug/availability",
  validate(publicAvailabilityQuerySchema, "query"),
  asyncHandler(PublicBookingController.getAvailability)
);
publicBookingRouter.post(
  "/:slug/appointments",
  validate(createPublicAppointmentSchema),
  asyncHandler(PublicBookingController.createAppointment)
);
