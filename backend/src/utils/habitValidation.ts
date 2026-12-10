import { z } from "zod";
import type { HabitInput } from "../types/habits.js";

type ValidationResult =
  | { success: true; input: HabitInput }
  | { success: false; error: string };

export function isValidDateKey(value: unknown): value is string {
  return dateKeySchema.safeParse(value).success;
}

const dateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const [yearText, monthText, dayText] = value.split("-");
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
});

const habitInputSchema = z.object({
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(240).optional().default(""),
});

const habitIdSchema = z.string()
  .regex(/^[1-9]\d*$/)
  .refine((value) => Number.isSafeInteger(Number(value)));

export function validateHabitInput(value: unknown): ValidationResult {
  const validation = habitInputSchema.safeParse(value);
  if (validation.success) {
    return { success: true, input: validation.data };
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { success: false, error: "Переданы некорректные данные привычки." };
  }

  const candidate = value as Record<string, unknown>;
  if (typeof candidate.title !== "string") {
    return { success: false, error: "Укажи название привычки." };
  }

  if (candidate.title.trim().length === 0 || candidate.title.trim().length > 80) {
    return {
      success: false,
      error: "Название должно содержать от 1 до 80 символов.",
    };
  }

  if (candidate.description !== undefined && typeof candidate.description !== "string") {
    return { success: false, error: "Описание привычки должно быть текстом." };
  }

  const description = typeof candidate.description === "string"
    ? candidate.description.trim()
    : "";
  if (description.length > 240) {
    return {
      success: false,
      error: "Описание не должно превышать 240 символов.",
    };
  }

  return { success: false, error: "Переданы некорректные данные привычки." };
}

export function isValidHabitId(value: unknown): value is string {
  return habitIdSchema.safeParse(value).success;
}
