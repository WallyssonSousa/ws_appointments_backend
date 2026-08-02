import { z } from "zod";
import { PlanType } from "../../entities/enums";

const hexColor = z
  .string()
  .regex(/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/, "Cor deve estar em formato hexadecimal, ex: #111827")
  .optional();

export const createEstablishmentSchema = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().trim().max(2000).optional(),
  phone: z.string().trim().max(30).optional(),
  email: z.string().trim().email().max(180).optional(),
  address: z.string().trim().max(255).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(60).optional(),
  zipCode: z.string().trim().max(20).optional(),
  timezone: z.string().trim().max(60).default("America/Sao_Paulo"),
  primaryColor: hexColor,
  secondaryColor: hexColor,
});

export const updateEstablishmentSchema = createEstablishmentSchema.partial().extend({
  logoUrl: z.string().trim().url().max(2048).nullable().optional(),
  coverImageUrl: z.string().trim().url().max(2048).nullable().optional(),
});

export const changePlanSchema = z.object({
  plan: z.nativeEnum(PlanType),
});

export type CreateEstablishmentInput = z.infer<typeof createEstablishmentSchema>;
export type UpdateEstablishmentInput = z.infer<typeof updateEstablishmentSchema>;
export type ChangePlanInput = z.infer<typeof changePlanSchema>;
