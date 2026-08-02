import { Request, Response } from "express";
import { sendSuccess } from "../../shared/http/ApiResponse";
import { AppError } from "../../shared/errors/AppError";
import { AssistantService } from "./assistant.service";

function establishmentId(req: Request): string {
  if (!req.establishmentId) throw AppError.unauthorized();
  return req.establishmentId;
}

export const AssistantController = {
  async getConfig(req: Request, res: Response) {
    const config = await AssistantService.getConfig(establishmentId(req));
    return sendSuccess(res, config);
  },

  async updateConfig(req: Request, res: Response) {
    const config = await AssistantService.updateConfig(establishmentId(req), req.body);
    return sendSuccess(res, config);
  },
};
