import { Request, Response } from "express";
import { sendPaginated, sendSuccess } from "../../shared/http/ApiResponse";
import { AppError } from "../../shared/errors/AppError";
import { ServicesService } from "./services.service";

function establishmentId(req: Request): string {
  if (!req.establishmentId) throw AppError.unauthorized();
  return req.establishmentId;
}

export const ServicesController = {
  async list(req: Request, res: Response) {
    const { items, total, page, limit } = await ServicesService.list(establishmentId(req), req.query as any);
    return sendPaginated(res, items, { page, limit, total });
  },

  async getById(req: Request, res: Response) {
    const service = await ServicesService.getById(establishmentId(req), req.params.id);
    return sendSuccess(res, service);
  },

  async create(req: Request, res: Response) {
    const service = await ServicesService.create(establishmentId(req), req.body);
    return sendSuccess(res, service, 201);
  },

  async update(req: Request, res: Response) {
    const service = await ServicesService.update(establishmentId(req), req.params.id, req.body);
    return sendSuccess(res, service);
  },

  async remove(req: Request, res: Response) {
    await ServicesService.delete(establishmentId(req), req.params.id);
    return sendSuccess(res, { message: "Serviço removido com sucesso" });
  },
};
