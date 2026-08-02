import { z } from "zod";

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  sort: z.string().trim().optional(),
});

export type PaginationQuery = z.infer<typeof paginationSchema>;

export function parseSort(sort: string | undefined, allowedFields: string[], defaultField: string) {
  if (!sort) return { field: defaultField, direction: "DESC" as const };
  const [fieldRaw, directionRaw] = sort.split(":");
  const field = allowedFields.includes(fieldRaw) ? fieldRaw : defaultField;
  const direction = directionRaw?.toUpperCase() === "ASC" ? ("ASC" as const) : ("DESC" as const);
  return { field, direction };
}

export function getOffset(page: number, limit: number) {
  return (page - 1) * limit;
}
