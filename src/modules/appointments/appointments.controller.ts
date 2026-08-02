import { Request, Response } from "express";
import { sendPaginated, sendSuccess } from "../../shared/http/ApiResponse";
import { AppError } from "../../shared/errors/AppError";
import { AppointmentSource } from "../../entities/enums";
import { AppointmentsService } from "./appointments.service";

function establishmentId(req: Request): string {
  if (!req.establishmentId) throw AppError.unauthorized();
  return req.establishmentId;
}

export const AppointmentsController = {
  async list(req: Request, res: Response) {
    const { items, total, page, limit } = await AppointmentsService.list(establishmentId(req), req.query as any);
    return sendPaginated(res, items, { page, limit, total });
  },

  async getById(req: Request, res: Response) {
    const appointment = await AppointmentsService.getById(establishmentId(req), req.params.id);
    return sendSuccess(res, appointment);
  },

  async create(req: Request, res: Response) {
    const appointment = await AppointmentsService.create(establishmentId(req), req.body, AppointmentSource.DASHBOARD);
    return sendSuccess(res, appointment, 201);
  },

  async reschedule(req: Request, res: Response) {
    const appointment = await AppointmentsService.reschedule(establishmentId(req), req.params.id, req.body);
    return sendSuccess(res, appointment);
  },

  async updateNotes(req: Request, res: Response) {
    const appointment = await AppointmentsService.updateNotes(establishmentId(req), req.params.id, req.body.notes);
    return sendSuccess(res, appointment);
  },

  async confirm(req: Request, res: Response) {
    const appointment = await AppointmentsService.confirm(establishmentId(req), req.params.id);
    return sendSuccess(res, appointment);
  },

  async cancel(req: Request, res: Response) {
    const appointment = await AppointmentsService.cancel(establishmentId(req), req.params.id, req.body?.reason);
    return sendSuccess(res, appointment);
  },

  async complete(req: Request, res: Response) {
    const appointment = await AppointmentsService.complete(establishmentId(req), req.params.id);
    return sendSuccess(res, appointment);
  },

  async noShow(req: Request, res: Response) {
    const appointment = await AppointmentsService.noShow(establishmentId(req), req.params.id);
    return sendSuccess(res, appointment);
  },
};
