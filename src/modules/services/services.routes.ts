import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/authenticate";
import { attachEstablishment } from "../../middlewares/attachEstablishment";
import { ServicesController } from "./services.controller";
import { createServiceSchema, listServicesQuerySchema, updateServiceSchema } from "./services.schemas";

export const servicesRouter = Router();

servicesRouter.use(authenticate, attachEstablishment);

servicesRouter.get("/", validate(listServicesQuerySchema, "query"), asyncHandler(ServicesController.list));
servicesRouter.post("/", validate(createServiceSchema), asyncHandler(ServicesController.create));
servicesRouter.get("/:id", asyncHandler(ServicesController.getById));
servicesRouter.patch("/:id", validate(updateServiceSchema), asyncHandler(ServicesController.update));
servicesRouter.delete("/:id", asyncHandler(ServicesController.remove));
