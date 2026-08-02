import { AppDataSource } from "../../database/data-source";
import { Establishment } from "../../entities/Establishment";
import { Service } from "../../entities/Service";
import { Appointment } from "../../entities/Appointment";
import { AppointmentStatus, ScheduleExceptionType } from "../../entities/enums";
import { BusinessHoursRepository } from "../business-hours/business-hours.repository";
import { AppError } from "../../shared/errors/AppError";
import {
  getWeekdayForDate,
  timeStrToMinutes,
  minutesToTimeStr,
  localToUtc,
  todayInTimezone,
  utcToLocalDateStr,
  utcToLocalTime,
} from "../../utils/date";

/** Granularidade de geração de horários candidatos, em minutos. */
const SLOT_INTERVAL_MINUTES = 15;

interface Window {
  start: number;
  end: number;
}

export interface AvailableSlot {
  startTime: string;
  endTime: string;
  startAt: string;
  endAt: string;
}

function subtractInterval(windows: Window[], block: Window): Window[] {
  const result: Window[] = [];
  for (const w of windows) {
    if (block.end <= w.start || block.start >= w.end) {
      result.push(w);
      continue;
    }
    if (block.start > w.start) result.push({ start: w.start, end: Math.min(block.start, w.end) });
    if (block.end < w.end) result.push({ start: Math.max(block.end, w.start), end: w.end });
  }
  return result.filter((w) => w.end > w.start);
}

function minutesSinceLocalMidnight(instant: Date, timezone: string, referenceDate: string): number {
  const localDate = utcToLocalDateStr(instant, timezone);
  if (localDate < referenceDate) return 0;
  if (localDate > referenceDate) return 24 * 60;
  return timeStrToMinutes(utcToLocalTime(instant, timezone));
}

function currentMinutesInTimezone(timezone: string): number {
  return timeStrToMinutes(utcToLocalTime(new Date(), timezone));
}

/**
 * Motor de disponibilidade centralizado. Usado pelo dashboard, pela página
 * pública e pelo assistente virtual — a lógica de cálculo de horários vive
 * exclusivamente aqui para nunca ser duplicada.
 */
export const AvailabilityService = {
  async getAvailableSlots(params: {
    establishmentId: string;
    serviceId: string;
    date: string;
    excludeAppointmentId?: string;
  }): Promise<{ slots: AvailableSlot[]; closed: boolean; reason?: string }> {
    const { establishmentId, serviceId, date, excludeAppointmentId } = params;

    const establishment = await AppDataSource.getRepository(Establishment).findOne({
      where: { id: establishmentId },
    });
    if (!establishment) throw AppError.notFound("Estabelecimento não encontrado");

    const service = await AppDataSource.getRepository(Service).findOne({
      where: { id: serviceId, establishmentId },
    });
    if (!service || !service.active) throw AppError.notFound("Serviço não encontrado ou inativo");

    const timezone = establishment.timezone;
    const weekday = getWeekdayForDate(date, timezone);

    const businessHour = await BusinessHoursRepository.findByWeekday(establishmentId, weekday);
    const exceptions = await BusinessHoursRepository.findExceptionsForDate(establishmentId, date);

    const closedDayException = exceptions.find((e) => e.type === ScheduleExceptionType.CLOSED_DAY);
    if (closedDayException || !businessHour || businessHour.isClosed) {
      return { slots: [], closed: true, reason: "Estabelecimento fechado nesta data" };
    }

    const customHours = exceptions.find((e) => e.type === ScheduleExceptionType.CUSTOM_HOURS);
    const dayStart = timeStrToMinutes(customHours?.startTime ?? businessHour.startTime ?? "00:00");
    const dayEnd = timeStrToMinutes(customHours?.endTime ?? businessHour.endTime ?? "00:00");

    let windows: Window[] = [{ start: dayStart, end: dayEnd }];

    if (businessHour.breakStart && businessHour.breakEnd && !customHours) {
      windows = subtractInterval(windows, {
        start: timeStrToMinutes(businessHour.breakStart),
        end: timeStrToMinutes(businessHour.breakEnd),
      });
    }

    for (const ex of exceptions.filter((e) => e.type === ScheduleExceptionType.CLOSED_PERIOD)) {
      if (ex.startTime && ex.endTime) {
        windows = subtractInterval(windows, {
          start: timeStrToMinutes(ex.startTime),
          end: timeStrToMinutes(ex.endTime),
        });
      }
    }

    const dayStartUtc = localToUtc(date, "00:00", timezone);
    const dayEndUtc = localToUtc(date, "23:59", timezone);

    const existingAppointmentsQuery = AppDataSource.getRepository(Appointment)
      .createQueryBuilder("a")
      .where("a.establishment_id = :establishmentId", { establishmentId })
      .andWhere("a.status <> :cancelled", { cancelled: AppointmentStatus.CANCELLED })
      .andWhere("a.start_at < :dayEnd AND a.end_at > :dayStart", { dayEnd: dayEndUtc, dayStart: dayStartUtc });

    if (excludeAppointmentId) {
      existingAppointmentsQuery.andWhere("a.id <> :excludeAppointmentId", { excludeAppointmentId });
    }

    const existingAppointments = await existingAppointmentsQuery.getMany();

    for (const appt of existingAppointments) {
      const start = minutesSinceLocalMidnight(appt.startAt, timezone, date);
      const end = minutesSinceLocalMidnight(appt.endAt, timezone, date);
      windows = subtractInterval(windows, { start, end });
    }

    const duration = service.durationMinutes;
    const isToday = todayInTimezone(timezone) === date;
    const nowMinutes = isToday ? currentMinutesInTimezone(timezone) : -1;

    const slots: AvailableSlot[] = [];

    for (const w of windows) {
      let cursor = Math.ceil(w.start / SLOT_INTERVAL_MINUTES) * SLOT_INTERVAL_MINUTES;
      while (cursor + duration <= w.end) {
        if (cursor > nowMinutes) {
          const startTime = minutesToTimeStr(cursor);
          const endTime = minutesToTimeStr(cursor + duration);
          slots.push({
            startTime,
            endTime,
            startAt: localToUtc(date, startTime, timezone).toISOString(),
            endAt: localToUtc(date, endTime, timezone).toISOString(),
          });
        }
        cursor += SLOT_INTERVAL_MINUTES;
      }
    }

    return { slots, closed: false };
  },

  /**
   * Revalida, no momento da criação do agendamento, se o horário solicitado
   * ainda está entre os horários disponíveis calculados pelo motor. Isso é
   * obrigatório mesmo que o frontend já tenha consultado a disponibilidade
   * antes — o estado pode ter mudado entre a consulta e a submissão.
   */
  async isSlotStillAvailable(params: {
    establishmentId: string;
    serviceId: string;
    date: string;
    startTime: string;
    excludeAppointmentId?: string;
  }): Promise<boolean> {
    const { slots, closed } = await AvailabilityService.getAvailableSlots(params);
    if (closed) return false;
    return slots.some((s) => s.startTime === params.startTime);
  },
};
