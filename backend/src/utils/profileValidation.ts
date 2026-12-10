import { z } from "zod";
import {
  INTEREST_CATEGORIES,
  type InterestCategory,
  type ProfileInput,
} from "../types/profile.js";

function isValidBirthDate(value: unknown, today = new Date()): value is string {
  if (typeof value !== "string") {
    return false;
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return false;
  }

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day
  ) {
    return false;
  }

  const todayParts = {
    year: today.getFullYear(),
    month: today.getMonth() + 1,
    day: today.getDate(),
  };

  return (
    year < todayParts.year ||
    (year === todayParts.year && month < todayParts.month) ||
    (year === todayParts.year && month === todayParts.month && day <= todayParts.day)
  );
}

const profileInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  birthDate: z.string().refine((value) => isValidBirthDate(value)),
  interests: z.array(z.enum(INTEREST_CATEGORIES)).superRefine((interests, context) => {
    if (new Set(interests).size !== interests.length) {
      context.addIssue({
        code: "custom",
        message: "Интересы не должны повторяться.",
      });
    }
  }),
});

const storedInterestsSchema = z.array(z.enum(INTEREST_CATEGORIES)).refine(
  (interests) => new Set(interests).size === interests.length,
);

export function validateProfileInput(
  value: unknown,
):
  | { success: true; profile: ProfileInput }
  | { success: false; error: string } {
  const validation = profileInputSchema.safeParse(value);
  if (!validation.success) {
    const field = validation.error.issues[0]?.path[0];
    if (field === "name") {
      return { success: false, error: "Имя должно содержать от 1 до 80 символов." };
    }
    if (field === "birthDate") {
      return { success: false, error: "Укажи корректную дату рождения не из будущего." };
    }
    if (field === "interests") {
      const isDuplicate = validation.error.issues.some(
        ({ message }) => message === "Интересы не должны повторяться.",
      );
      return {
        success: false,
        error: isDuplicate
          ? "Интересы не должны повторяться."
          : "Выбери интересы из предложенного списка.",
      };
    }
    return { success: false, error: "Переданы некорректные данные профиля." };
  }

  return {
    success: true,
    profile: validation.data,
  };
}

export function parseStoredInterests(value: string): InterestCategory[] {
  const parsed: unknown = JSON.parse(value);
  const parsedInterests = storedInterestsSchema.safeParse(parsed);
  if (!parsedInterests.success) {
    throw new Error("Stored profile interests are invalid.");
  }

  return parsedInterests.data;
}
