import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/authenticate";
import { attachEstablishment } from "../../middlewares/attachEstablishment";
import { EstablishmentsController } from "./establishments.controller";
import { changePlanSchema, createEstablishmentSchema, updateEstablishmentSchema } from "./establishments.schemas";

export const establishmentsRouter = Router();

establishmentsRouter.use(authenticate);

establishmentsRouter.post("/", validate(createEstablishmentSchema), asyncHandler(EstablishmentsController.create));

establishmentsRouter.get("/me", attachEstablishment, asyncHandler(EstablishmentsController.me));

establishmentsRouter.patch(
  "/me",
  attachEstablishment,
  validate(updateEstablishmentSchema),
  asyncHandler(EstablishmentsController.update)
);

establishmentsRouter.patch(
  "/me/plan",
  attachEstablishment,
  validate(changePlanSchema),
  asyncHandler(EstablishmentsController.changePlan)
);
