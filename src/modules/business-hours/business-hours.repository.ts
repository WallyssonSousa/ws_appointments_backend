import { Between } from "typeorm";
import { AppDataSource } from "../../database/data-source";
import { BusinessHour } from "../../entities/BusinessHour";
import { ScheduleException } from "../../entities/ScheduleException";

export const BusinessHoursRepository = {
  hoursRepo: () => AppDataSource.getRepository(BusinessHour),
  exceptionsRepo: () => AppDataSource.getRepository(ScheduleException),

  findWeek(establishmentId: string) {
    return BusinessHoursRepository.hoursRepo().find({
      where: { establishmentId },
      order: { weekday: "ASC" },
    });
  },

  findByWeekday(establishmentId: string, weekday: number) {
    return BusinessHoursRepository.hoursRepo().findOne({ where: { establishmentId, weekday } });
  },

  async upsertDay(establishmentId: string, weekday: number, data: Partial<BusinessHour>) {
    const existing = await BusinessHoursRepository.findByWeekday(establishmentId, weekday);
    const repo = BusinessHoursRepository.hoursRepo();
    if (existing) {
      await repo.update({ id: existing.id }, data);
      return repo.findOne({ where: { id: existing.id } });
    }
    const created = repo.create({ establishmentId, weekday, ...data });
    return repo.save(created);
  },

  findExceptions(establishmentId: string, from?: string, to?: string) {
    return BusinessHoursRepository.exceptionsRepo().find({
      where: {
        establishmentId,
        ...(from && to ? { date: Between(from, to) } : {}),
      },
      order: { date: "ASC" },
    });
  },

  findExceptionsForDate(establishmentId: string, date: string) {
    return BusinessHoursRepository.exceptionsRepo().find({ where: { establishmentId, date } });
  },

  findExceptionById(id: string, establishmentId: string) {
    return BusinessHoursRepository.exceptionsRepo().findOne({ where: { id, establishmentId } });
  },

  async createException(establishmentId: string, data: Partial<ScheduleException>) {
    const repo = BusinessHoursRepository.exceptionsRepo();
    const exception = repo.create({ ...data, establishmentId });
    return repo.save(exception);
  },

  async deleteException(id: string, establishmentId: string) {
    const result = await BusinessHoursRepository.exceptionsRepo().delete({ id, establishmentId });
    return (result.affected ?? 0) > 0;
  },
};
