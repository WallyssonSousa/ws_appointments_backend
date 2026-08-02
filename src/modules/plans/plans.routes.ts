import { Router } from "express";
import { PlansController } from "./plans.controller";

export const plansRouter = Router();

plansRouter.get("/", PlansController.list);
