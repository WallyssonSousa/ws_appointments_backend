import { z } from "zod";

export const updateAssistantConfigSchema = z.object({
  welcomeMessage: z.string().trim().min(1).max(1000).optional(),
  closingMessage: z.string().trim().min(1).max(1000).optional(),
  confirmationMessage: z.string().trim().min(1).max(1000).optional(),
  cancellationMessage: z.string().trim().min(1).max(1000).optional(),
  reschedulingMessage: z.string().trim().min(1).max(1000).optional(),
  closedMessage: z.string().trim().min(1).max(1000).optional(),
  fallbackMessage: z.string().trim().min(1).max(1000).optional(),
  enabledOptions: z
    .array(z.enum(["BOOKING", "SERVICES", "PRICES", "BUSINESS_HOURS", "ADDRESS", "CONTACT", "MY_APPOINTMENTS"]))
    .min(1)
    .optional(),
});

export const startSessionSchema = z.object({
  sessionId: z.string().trim().min(6).max(200).optional(),
});

export const sendMessageSchema = z.object({
  sessionId: z.string().trim().min(6).max(200),
  input: z.string().trim().min(1).max(500),
});

export type UpdateAssistantConfigInput = z.infer<typeof updateAssistantConfigSchema>;
export type StartSessionInput = z.infer<typeof startSessionSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
