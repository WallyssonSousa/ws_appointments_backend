import { AppError } from "../../shared/errors/AppError";
import { BusinessHoursRepository } from "./business-hours.repository";
import { CreateExceptionInput, UpdateBusinessHoursInput } from "./business-hours.schemas";

export const BusinessHoursService = {
  async getWeek(establishmentId: string) {
    return BusinessHoursRepository.findWeek(establishmentId);
  },

  async updateWeek(establishmentId: string, input: UpdateBusinessHoursInput) {
    const results = [];
    for (const day of input.days) {
      const updated = await BusinessHoursRepository.upsertDay(establishmentId, day.weekday, {
        isClosed: day.isClosed,
        startTime: day.isClosed ? null : day.startTime ?? null,
        endTime: day.isClosed ? null : day.endTime ?? null,
        breakStart: day.isClosed ? null : day.breakStart ?? null,
        breakEnd: day.isClosed ? null : day.breakEnd ?? null,
      });
      results.push(updated);
    }
    return results;
  },

  async listExceptions(establishmentId: string, from?: string, to?: string) {
    return BusinessHoursRepository.findExceptions(establishmentId, from, to);
  },

  async createException(establishmentId: string, input: CreateExceptionInput) {
    return BusinessHoursRepository.createException(establishmentId, {
      date: input.date,
      type: input.type,
      startTime: input.startTime ?? null,
      endTime: input.endTime ?? null,
      reason: input.reason ?? null,
    });
  },

  async deleteException(establishmentId: string, id: string) {
    const exception = await BusinessHoursRepository.findExceptionById(id, establishmentId);
    if (!exception) {
      throw AppError.notFound("Exceção não encontrada");
    }
    await BusinessHoursRepository.deleteException(id, establishmentId);
  },
};
