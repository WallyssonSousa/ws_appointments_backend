import { Request, Response } from "express";
import { sendPaginated, sendSuccess } from "../../shared/http/ApiResponse";
import { AppError } from "../../shared/errors/AppError";
import { CustomersService } from "./customers.service";

function establishmentId(req: Request): string {
  if (!req.establishmentId) throw AppError.unauthorized();
  return req.establishmentId;
}

export const CustomersController = {
  async list(req: Request, res: Response) {
    const { items, total, page, limit } = await CustomersService.list(establishmentId(req), req.query as any);
    return sendPaginated(res, items, { page, limit, total });
  },

  async getById(req: Request, res: Response) {
    const customer = await CustomersService.getById(establishmentId(req), req.params.id);
    return sendSuccess(res, customer);
  },

  async create(req: Request, res: Response) {
    const customer = await CustomersService.create(establishmentId(req), req.body);
    return sendSuccess(res, customer, 201);
  },

  async update(req: Request, res: Response) {
    const customer = await CustomersService.update(establishmentId(req), req.params.id, req.body);
    return sendSuccess(res, customer);
  },

  async remove(req: Request, res: Response) {
    await CustomersService.delete(establishmentId(req), req.params.id);
    return sendSuccess(res, { message: "Cliente removido com sucesso" });
  },

  async history(req: Request, res: Response) {
    const history = await CustomersService.getHistory(establishmentId(req), req.params.id);
    return sendSuccess(res, history);
  },
};
