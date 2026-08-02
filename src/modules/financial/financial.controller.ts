import { Request, Response } from "express";
import { sendPaginated, sendSuccess } from "../../shared/http/ApiResponse";
import { AppError } from "../../shared/errors/AppError";
import { FinancialService } from "./financial.service";

function establishmentId(req: Request): string {
  if (!req.establishmentId) throw AppError.unauthorized();
  return req.establishmentId;
}

export const FinancialController = {
  async summary(req: Request, res: Response) {
    const summary = await FinancialService.getSummary(establishmentId(req), req.query as any);
    return sendSuccess(res, summary);
  },

  async list(req: Request, res: Response) {
    const { items, total, page, limit } = await FinancialService.list(establishmentId(req), req.query as any);
    return sendPaginated(res, items, { page, limit, total });
  },

  async getById(req: Request, res: Response) {
    const record = await FinancialService.getById(establishmentId(req), req.params.id);
    return sendSuccess(res, record);
  },

  async create(req: Request, res: Response) {
    const record = await FinancialService.create(establishmentId(req), req.body);
    return sendSuccess(res, record, 201);
  },

  async update(req: Request, res: Response) {
    const record = await FinancialService.update(establishmentId(req), req.params.id, req.body);
    return sendSuccess(res, record);
  },
};
