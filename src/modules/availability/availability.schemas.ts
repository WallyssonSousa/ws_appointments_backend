import { z } from "zod";

export const availabilityQuerySchema = z.object({
  serviceId: z.string().uuid("serviceId deve ser um UUID válido"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date deve estar no formato YYYY-MM-DD"),
});

export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;
