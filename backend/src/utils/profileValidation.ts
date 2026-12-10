import {
  INTEREST_CATEGORIES,
  type InterestCategory,
  type ProfileInput,
} from "../types/profile.js";

const allowedInterests = new Set<string>(INTEREST_CATEGORIES);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isInterestCategory(value: unknown): value is InterestCategory {
  return typeof value === "string" && allowedInterests.has(value);
}

function validateInterests(
  value: unknown,
):
  | { success: true; interests: InterestCategory[] }
  | { success: false; error: string } {
  if (!Array.isArray(value)) {
    return { success: false, error: "Выбери интересы из предложенного списка." };
  }

  const entries: unknown[] = value;
  const interests: InterestCategory[] = [];
  const selected = new Set<InterestCategory>();

  for (const entry of entries) {
    if (!isInterestCategory(entry)) {
      return { success: false, error: "Выбери интересы из предложенного списка." };
    }
    if (selected.has(entry)) {
      return { success: false, error: "Интересы не должны повторяться." };
    }

    interests.push(entry);
    selected.add(entry);
  }

  return { success: true, interests };
}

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

export function validateProfileInput(
  value: unknown,
):
  | { success: true; profile: ProfileInput }
  | { success: false; error: string } {
  if (!isRecord(value)) {
    return { success: false, error: "Переданы некорректные данные профиля." };
  }

  const name = typeof value.name === "string" ? value.name.trim() : "";
  if (name.length === 0 || name.length > 80) {
    return {
      success: false,
      error: "Имя должно содержать от 1 до 80 символов.",
    };
  }

  if (!isValidBirthDate(value.birthDate)) {
    return {
      success: false,
      error: "Укажи корректную дату рождения не из будущего.",
    };
  }

  const validatedInterests = validateInterests(value.interests);
  if (!validatedInterests.success) {
    return validatedInterests;
  }

  return {
    success: true,
    profile: {
      name,
      birthDate: value.birthDate,
      interests: validatedInterests.interests,
    },
  };
}

export function parseStoredInterests(value: string): InterestCategory[] {
  const parsed: unknown = JSON.parse(value);
  const parsedInterests = validateInterests(parsed);
  if (!parsedInterests.success) {
    throw new Error("Stored profile interests are invalid.");
  }

  return parsedInterests.interests;
}
