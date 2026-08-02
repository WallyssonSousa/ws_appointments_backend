import { Request, Response } from "express";
import { sendSuccess } from "../../shared/http/ApiResponse";
import { AppError } from "../../shared/errors/AppError";
import { AvailabilityService } from "./availability.service";

export const AvailabilityController = {
  async get(req: Request, res: Response) {
    if (!req.establishmentId) throw AppError.unauthorized();
    const { serviceId, date } = req.query as { serviceId: string; date: string };
    const result = await AvailabilityService.getAvailableSlots({
      establishmentId: req.establishmentId,
      serviceId,
      date,
    });
    return sendSuccess(res, result);
  },
};
