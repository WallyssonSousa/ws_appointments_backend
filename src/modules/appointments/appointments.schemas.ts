import { z } from "zod";
import { paginationSchema } from "../../shared/pagination";
import { AppointmentStatus } from "../../entities/enums";

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date deve estar no formato YYYY-MM-DD");
const timeStr = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "startTime deve estar no formato HH:mm");

export const createAppointmentSchema = z
  .object({
    serviceId: z.string().uuid(),
    date: dateStr,
    startTime: timeStr,
    notes: z.string().trim().max(2000).optional(),
    customerId: z.string().uuid().optional(),
    customerName: z.string().trim().min(2).max(150).optional(),
    customerPhone: z.string().trim().min(8).max(30).optional(),
    customerEmail: z.string().trim().email().max(180).optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.customerId && !(data.customerName && data.customerPhone)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Informe customerId ou (customerName e customerPhone) para identificar o cliente",
      });
    }
  });

export const rescheduleAppointmentSchema = z.object({
  date: dateStr,
  startTime: timeStr,
});

export const updateAppointmentNotesSchema = z.object({
  notes: z.string().trim().max(2000).nullable(),
});

export const statusActionSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export const listAppointmentsQuerySchema = paginationSchema.extend({
  from: dateStr.optional(),
  to: dateStr.optional(),
  status: z.nativeEnum(AppointmentStatus).optional(),
  customerId: z.string().uuid().optional(),
  serviceId: z.string().uuid().optional(),
});

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type RescheduleAppointmentInput = z.infer<typeof rescheduleAppointmentSchema>;
export type ListAppointmentsQuery = z.infer<typeof listAppointmentsQuerySchema>;
