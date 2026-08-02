import { z } from "zod";
import { ScheduleExceptionType } from "../../entities/enums";

const timeStr = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Horário deve estar no formato HH:mm");

const businessHourDaySchema = z
  .object({
    weekday: z.coerce.number().int().min(0).max(6),
    isClosed: z.boolean().default(false),
    startTime: timeStr.nullable().optional(),
    endTime: timeStr.nullable().optional(),
    breakStart: timeStr.nullable().optional(),
    breakEnd: timeStr.nullable().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.isClosed) {
      if (!data.startTime || !data.endTime) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "startTime e endTime são obrigatórios quando o dia não está fechado",
        });
        return;
      }
      if (data.startTime >= data.endTime) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "endTime deve ser maior que startTime" });
      }
      if ((data.breakStart && !data.breakEnd) || (!data.breakStart && data.breakEnd)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "breakStart e breakEnd devem ser informados juntos",
        });
      }
    }
  });

export const updateBusinessHoursSchema = z.object({
  days: z.array(businessHourDaySchema).min(1).max(7),
});

export const createExceptionSchema = z
  .object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data deve estar no formato YYYY-MM-DD"),
    type: z.nativeEnum(ScheduleExceptionType),
    startTime: timeStr.optional(),
    endTime: timeStr.optional(),
    reason: z.string().trim().max(255).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type !== ScheduleExceptionType.CLOSED_DAY && (!data.startTime || !data.endTime)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "startTime e endTime são obrigatórios para este tipo de exceção",
      });
    }
  });

export const listExceptionsQuerySchema = z.object({
  from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type UpdateBusinessHoursInput = z.infer<typeof updateBusinessHoursSchema>;
export type CreateExceptionInput = z.infer<typeof createExceptionSchema>;
export type ListExceptionsQuery = z.infer<typeof listExceptionsQuerySchema>;
