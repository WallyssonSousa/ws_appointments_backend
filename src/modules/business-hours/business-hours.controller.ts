import { Request, Response } from "express";
import { sendSuccess } from "../../shared/http/ApiResponse";
import { AppError } from "../../shared/errors/AppError";
import { BusinessHoursService } from "./business-hours.service";

function establishmentId(req: Request): string {
  if (!req.establishmentId) throw AppError.unauthorized();
  return req.establishmentId;
}

export const BusinessHoursController = {
  async getWeek(req: Request, res: Response) {
    const week = await BusinessHoursService.getWeek(establishmentId(req));
    return sendSuccess(res, week);
  },

  async updateWeek(req: Request, res: Response) {
    const week = await BusinessHoursService.updateWeek(establishmentId(req), req.body);
    return sendSuccess(res, week);
  },

  async listExceptions(req: Request, res: Response) {
    const { from, to } = req.query as { from?: string; to?: string };
    const exceptions = await BusinessHoursService.listExceptions(establishmentId(req), from, to);
    return sendSuccess(res, exceptions);
  },

  async createException(req: Request, res: Response) {
    const exception = await BusinessHoursService.createException(establishmentId(req), req.body);
    return sendSuccess(res, exception, 201);
  },

  async deleteException(req: Request, res: Response) {
    await BusinessHoursService.deleteException(establishmentId(req), req.params.id);
    return sendSuccess(res, { message: "Exceção removida com sucesso" });
  },
};
