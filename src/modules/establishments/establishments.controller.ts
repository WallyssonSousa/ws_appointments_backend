import { Request, Response } from "express";
import { sendSuccess } from "../../shared/http/ApiResponse";
import { AppError } from "../../shared/errors/AppError";
import { EstablishmentsService } from "./establishments.service";

export const EstablishmentsController = {
  async create(req: Request, res: Response) {
    if (!req.user) throw AppError.unauthorized();
    const establishment = await EstablishmentsService.createForOwner(req.user.id, req.body);
    return sendSuccess(res, establishment, 201);
  },

  async me(req: Request, res: Response) {
    if (!req.establishment) throw AppError.notFound();
    return sendSuccess(res, req.establishment);
  },

  async update(req: Request, res: Response) {
    if (!req.establishmentId) throw AppError.notFound();
    const establishment = await EstablishmentsService.update(req.establishmentId, req.body);
    return sendSuccess(res, establishment);
  },

  async changePlan(req: Request, res: Response) {
    if (!req.establishmentId) throw AppError.notFound();
    const establishment = await EstablishmentsService.changePlan(req.establishmentId, req.body.plan);
    return sendSuccess(res, establishment);
  },
};
