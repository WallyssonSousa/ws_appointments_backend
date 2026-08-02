import { Request, Response } from "express";
import { sendSuccess } from "../../shared/http/ApiResponse";
import { AppError } from "../../shared/errors/AppError";
import { DashboardService } from "./dashboard.service";

export const DashboardController = {
  async overview(req: Request, res: Response) {
    if (!req.establishmentId) throw AppError.unauthorized();
    const overview = await DashboardService.getOverview(req.establishmentId);
    return sendSuccess(res, overview);
  },
};
