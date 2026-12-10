import { z } from "zod";

export const actionRequestSchema = z.object({
  requestId: z.string().uuid(),
}).strict();

export type HistoryPageRequest = {
  limit: number;
  offset: number;
};

const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const MAX_OFFSET = 1_000_000;

const limitSchema = z.string()
  .regex(/^[1-9]\d*$/)
  .refine((value) => Number.isSafeInteger(Number(value)));
const offsetSchema = z.string()
  .regex(/^(0|[1-9]\d*)$/)
  .refine((value) => Number.isSafeInteger(Number(value)) && Number(value) <= MAX_OFFSET);

export function parseHistoryPage(
  limitValue: unknown,
  offsetValue: unknown,
): HistoryPageRequest | null {
  const parsedLimit = limitValue === undefined
    ? { success: true as const, data: DEFAULT_LIMIT }
    : limitSchema.safeParse(limitValue);
  const parsedOffset = offsetValue === undefined
    ? { success: true as const, data: 0 }
    : offsetSchema.safeParse(offsetValue);
  if (!parsedLimit.success || !parsedOffset.success) {
    return null;
  }
  return {
    limit: Math.min(
      typeof parsedLimit.data === "string" ? Number(parsedLimit.data) : parsedLimit.data,
      MAX_LIMIT,
    ),
    offset: typeof parsedOffset.data === "string"
      ? Number(parsedOffset.data)
      : parsedOffset.data,
  };
}
