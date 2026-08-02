import { addMinutes as fnsAddMinutes, format, parseISO } from "date-fns";
import { fromZonedTime, toZonedTime, formatInTimeZone } from "date-fns-tz";

/**
 * Converte uma data (YYYY-MM-DD) + hora local (HH:mm) de um timezone de
 * estabelecimento para um instante absoluto (UTC) armazenável no banco.
 */
export function localToUtc(dateStr: string, timeStr: string, timezone: string): Date {
  const isoLocal = `${dateStr}T${timeStr}:00`;
  return fromZonedTime(isoLocal, timezone);
}

/**
 * Converte um instante absoluto (Date/UTC) para a hora local (HH:mm) de um
 * timezone de estabelecimento.
 */
export function utcToLocalTime(date: Date, timezone: string): string {
  return formatInTimeZone(date, timezone, "HH:mm");
}

export function utcToLocalDateStr(date: Date, timezone: string): string {
  return formatInTimeZone(date, timezone, "yyyy-MM-dd");
}

/**
 * Retorna o dia da semana (0=domingo...6=sábado) de uma data (YYYY-MM-DD)
 * considerando o timezone do estabelecimento (meio-dia local para evitar
 * problemas de borda de DST).
 */
export function getWeekdayForDate(dateStr: string, timezone: string): number {
  const zoned = toZonedTime(`${dateStr}T12:00:00`, timezone);
  return zoned.getDay();
}

export function addMinutes(date: Date, minutes: number): Date {
  return fnsAddMinutes(date, minutes);
}

export function timeStrToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTimeStr(minutes: number): string {
  const h = Math.floor(minutes / 60)
    .toString()
    .padStart(2, "0");
  const m = (minutes % 60).toString().padStart(2, "0");
  return `${h}:${m}`;
}

export function isValidDateStr(dateStr: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateStr) && !Number.isNaN(parseISO(dateStr).getTime());
}

export function formatDayMonth(date: Date, timezone: string): string {
  return formatInTimeZone(date, timezone, "dd/MM");
}

export function todayInTimezone(timezone: string): string {
  return formatInTimeZone(new Date(), timezone, "yyyy-MM-dd");
}

export { format };
