import { z } from "zod";
import { paginationSchema } from "../../shared/pagination";
import { FinanceStatus, PaymentMethod } from "../../entities/enums";

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date deve estar no formato YYYY-MM-DD");

export const createFinanceRecordSchema = z.object({
  appointmentId: z.string().uuid().optional(),
  amount: z.coerce.number().nonnegative(),
  status: z.nativeEnum(FinanceStatus).default(FinanceStatus.PENDING),
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
  paidAt: z.string().datetime().optional(),
});

export const updateFinanceRecordSchema = z.object({
  status: z.nativeEnum(FinanceStatus).optional(),
  paymentMethod: z.nativeEnum(PaymentMethod).optional(),
  paidAt: z.string().datetime().optional(),
});

export const financeSummaryQuerySchema = z.object({
  from: dateStr.optional(),
  to: dateStr.optional(),
});

export const listFinanceQuerySchema = paginationSchema.extend({
  status: z.nativeEnum(FinanceStatus).optional(),
  from: dateStr.optional(),
  to: dateStr.optional(),
});

export type CreateFinanceRecordInput = z.infer<typeof createFinanceRecordSchema>;
export type UpdateFinanceRecordInput = z.infer<typeof updateFinanceRecordSchema>;
export type FinanceSummaryQuery = z.infer<typeof financeSummaryQuerySchema>;
export type ListFinanceQuery = z.infer<typeof listFinanceQuerySchema>;
