import { z } from "zod";
import { paginationSchema } from "../../shared/pagination";

export const createServiceSchema = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().max(2000).optional(),
  price: z.coerce.number().nonnegative("Preço deve ser maior ou igual a zero"),
  durationMinutes: z.coerce.number().int().min(5, "Duração mínima de 5 minutos").max(600),
  active: z.boolean().optional().default(true),
});

export const updateServiceSchema = createServiceSchema.partial();

export const listServicesQuerySchema = paginationSchema.extend({
  active: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === "true")),
});

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
export type ListServicesQuery = z.infer<typeof listServicesQuerySchema>;
