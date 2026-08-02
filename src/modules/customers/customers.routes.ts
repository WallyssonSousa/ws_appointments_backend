import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/authenticate";
import { attachEstablishment } from "../../middlewares/attachEstablishment";
import { CustomersController } from "./customers.controller";
import { createCustomerSchema, listCustomersQuerySchema, updateCustomerSchema } from "./customers.schemas";

export const customersRouter = Router();

customersRouter.use(authenticate, attachEstablishment);

customersRouter.get("/", validate(listCustomersQuerySchema, "query"), asyncHandler(CustomersController.list));
customersRouter.post("/", validate(createCustomerSchema), asyncHandler(CustomersController.create));
customersRouter.get("/:id", asyncHandler(CustomersController.getById));
customersRouter.get("/:id/history", asyncHandler(CustomersController.history));
customersRouter.patch("/:id", validate(updateCustomerSchema), asyncHandler(CustomersController.update));
customersRouter.delete("/:id", asyncHandler(CustomersController.remove));
