import { Request, Response } from "express";
import { sendSuccess } from "../../shared/http/ApiResponse";
import { getPlanList } from "./plans.constants";

export const PlansController = {
  list(req: Request, res: Response) {
    return sendSuccess(res, getPlanList());
  },
};
