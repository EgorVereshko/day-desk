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

export function parseHistoryPage(
  limitValue: unknown,
  offsetValue: unknown,
): HistoryPageRequest | null {
  const limit = limitValue === undefined
    ? DEFAULT_LIMIT
    : typeof limitValue === "string" && /^[1-9]\d*$/.test(limitValue)
      ? Math.min(Number(limitValue), MAX_LIMIT)
      : null;
  const offset = offsetValue === undefined
    ? 0
    : typeof offsetValue === "string" && /^(0|[1-9]\d*)$/.test(offsetValue)
      ? Number(offsetValue)
      : null;

  if (
    limit === null ||
    offset === null ||
    !Number.isSafeInteger(limit) ||
    !Number.isSafeInteger(offset) ||
    offset > MAX_OFFSET
  ) {
    return null;
  }
  return { limit, offset };
}
