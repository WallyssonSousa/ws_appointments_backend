import { z } from "zod";

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date deve estar no formato YYYY-MM-DD");
const timeStr = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "startTime deve estar no formato HH:mm");

export const publicAvailabilityQuerySchema = z.object({
  serviceId: z.string().uuid(),
  date: dateStr,
});

export const createPublicAppointmentSchema = z.object({
  serviceId: z.string().uuid(),
  date: dateStr,
  startTime: timeStr,
  customerName: z.string().trim().min(2).max(150),
  customerPhone: z.string().trim().min(8).max(30),
  customerEmail: z.string().trim().email().max(180).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export type PublicAvailabilityQuery = z.infer<typeof publicAvailabilityQuerySchema>;
export type CreatePublicAppointmentInput = z.infer<typeof createPublicAppointmentSchema>;
