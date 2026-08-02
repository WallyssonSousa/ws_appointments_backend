import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { authenticate } from "../../middlewares/authenticate";
import { attachEstablishment } from "../../middlewares/attachEstablishment";
import { DashboardController } from "./dashboard.controller";

export const dashboardRouter = Router();

dashboardRouter.use(authenticate, attachEstablishment);

dashboardRouter.get("/overview", asyncHandler(DashboardController.overview));
