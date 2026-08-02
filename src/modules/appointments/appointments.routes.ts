import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/authenticate";
import { attachEstablishment } from "../../middlewares/attachEstablishment";
import { AppointmentsController } from "./appointments.controller";
import {
  createAppointmentSchema,
  listAppointmentsQuerySchema,
  rescheduleAppointmentSchema,
  statusActionSchema,
  updateAppointmentNotesSchema,
} from "./appointments.schemas";

export const appointmentsRouter = Router();

appointmentsRouter.use(authenticate, attachEstablishment);

appointmentsRouter.get(
  "/",
  validate(listAppointmentsQuerySchema, "query"),
  asyncHandler(AppointmentsController.list)
);
appointmentsRouter.post("/", validate(createAppointmentSchema), asyncHandler(AppointmentsController.create));
appointmentsRouter.get("/:id", asyncHandler(AppointmentsController.getById));
appointmentsRouter.patch(
  "/:id/reschedule",
  validate(rescheduleAppointmentSchema),
  asyncHandler(AppointmentsController.reschedule)
);
appointmentsRouter.patch(
  "/:id/notes",
  validate(updateAppointmentNotesSchema),
  asyncHandler(AppointmentsController.updateNotes)
);
appointmentsRouter.post(
  "/:id/confirm",
  validate(statusActionSchema),
  asyncHandler(AppointmentsController.confirm)
);
appointmentsRouter.post("/:id/cancel", validate(statusActionSchema), asyncHandler(AppointmentsController.cancel));
appointmentsRouter.post(
  "/:id/complete",
  validate(statusActionSchema),
  asyncHandler(AppointmentsController.complete)
);
appointmentsRouter.post(
  "/:id/no-show",
  validate(statusActionSchema),
  asyncHandler(AppointmentsController.noShow)
);
