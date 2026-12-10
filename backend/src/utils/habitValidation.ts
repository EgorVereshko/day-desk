import type { HabitInput } from "../types/habits.js";

type ValidationResult =
  | { success: true; input: HabitInput }
  | { success: false; error: string };

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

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
}

export function validateHabitInput(value: unknown): ValidationResult {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return { success: false, error: "Переданы некорректные данные привычки." };
  }

  const candidate = value as Record<string, unknown>;
  if (typeof candidate.title !== "string") {
    return { success: false, error: "Укажи название привычки." };
  }

  const title = candidate.title.trim();
  if (title.length === 0 || title.length > 80) {
    return {
      success: false,
      error: "Название должно содержать от 1 до 80 символов.",
    };
  }

  if (candidate.description !== undefined && typeof candidate.description !== "string") {
    return { success: false, error: "Описание привычки должно быть текстом." };
  }

  const description =
    typeof candidate.description === "string" ? candidate.description.trim() : "";
  if (description.length > 240) {
    return {
      success: false,
      error: "Описание не должно превышать 240 символов.",
    };
  }

  return { success: true, input: { title, description } };
}

export function isValidHabitId(value: unknown): value is string {
  return typeof value === "string" && /^[1-9]\d*$/.test(value);
}
