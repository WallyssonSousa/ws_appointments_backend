import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { validate } from "../../middlewares/validate";
import { authenticate } from "../../middlewares/authenticate";
import { attachEstablishment } from "../../middlewares/attachEstablishment";
import { requireFeature } from "../../middlewares/requireFeature";
import { Feature } from "../plans/plans.constants";
import { FinancialController } from "./financial.controller";
import {
  createFinanceRecordSchema,
  financeSummaryQuerySchema,
  listFinanceQuerySchema,
  updateFinanceRecordSchema,
} from "./financial.schemas";

export const financialRouter = Router();

financialRouter.use(authenticate, attachEstablishment, requireFeature(Feature.FINANCIAL));

financialRouter.get("/summary", validate(financeSummaryQuerySchema, "query"), asyncHandler(FinancialController.summary));
financialRouter.get("/records", validate(listFinanceQuerySchema, "query"), asyncHandler(FinancialController.list));
financialRouter.get("/records/:id", asyncHandler(FinancialController.getById));
financialRouter.post("/records", validate(createFinanceRecordSchema), asyncHandler(FinancialController.create));
financialRouter.patch("/records/:id", validate(updateFinanceRecordSchema), asyncHandler(FinancialController.update));
