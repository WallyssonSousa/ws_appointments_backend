import { Request, Response } from "express";
import { sendSuccess } from "../../shared/http/ApiResponse";
import { PublicBookingService } from "./public-booking.service";

export const PublicBookingController = {
  async getProfile(req: Request, res: Response) {
    const profile = await PublicBookingService.getProfile(req.params.slug);
    return sendSuccess(res, profile);
  },

  async getServices(req: Request, res: Response) {
    const services = await PublicBookingService.getServices(req.params.slug);
    return sendSuccess(res, services);
  },

  async getBusinessHours(req: Request, res: Response) {
    const hours = await PublicBookingService.getBusinessHours(req.params.slug);
    return sendSuccess(res, hours);
  },

  async getAvailability(req: Request, res: Response) {
    const { serviceId, date } = req.query as { serviceId: string; date: string };
    const availability = await PublicBookingService.getAvailability(req.params.slug, serviceId, date);
    return sendSuccess(res, availability);
  },

  async createAppointment(req: Request, res: Response) {
    const appointment = await PublicBookingService.createAppointment(req.params.slug, req.body);
    return sendSuccess(res, appointment, 201);
  },
};
