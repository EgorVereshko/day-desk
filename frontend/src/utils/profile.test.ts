import { describe, expect, it } from "vitest";
import { INTEREST_CATEGORIES, type ProfileInput } from "../types/profile";
import {
  calculateAge,
  formatAge,
  getZodiacSign,
  isValidBirthDate,
} from "./profile";
import { validateProfileInput } from "./profileValidation";

const today = new Date(2026, 11, 10, 12);

describe("calculateAge", () => {
  it("accounts for whether the birthday has passed this year", () => {
    expect(calculateAge("2000-12-10", today)).toBe(26);
    expect(calculateAge("2000-12-11", today)).toBe(25);
  });

  it("handles leap-day birthdays on the calendar anniversary", () => {
    expect(calculateAge("2000-02-29", new Date(2021, 1, 28, 12))).toBe(20);
    expect(calculateAge("2000-02-29", new Date(2021, 2, 1, 12))).toBe(21);
  });

  it("returns null for impossible and future dates", () => {
    expect(calculateAge("2001-02-29", today)).toBeNull();
    expect(calculateAge("2026-12-11", today)).toBeNull();
  });

  it("formats Russian age units correctly", () => {
    expect(formatAge(21)).toBe("21 год");
    expect(formatAge(24)).toBe("24 года");
    expect(formatAge(25)).toBe("25 лет");
    expect(formatAge(112)).toBe("112 лет");
  });
});

describe("getZodiacSign", () => {
  it.each([
    ["2020-03-20", "Рыбы", "♓"],
    ["2020-03-21", "Овен", "♈"],
    ["2020-04-20", "Телец", "♉"],
    ["2020-05-21", "Близнецы", "♊"],
    ["2020-06-21", "Рак", "♋"],
    ["2020-07-23", "Лев", "♌"],
    ["2020-08-23", "Дева", "♍"],
    ["2020-09-23", "Весы", "♎"],
    ["2020-10-23", "Скорпион", "♏"],
    ["2020-11-22", "Стрелец", "♐"],
    ["2020-12-22", "Козерог", "♑"],
    ["2020-01-19", "Козерог", "♑"],
    ["2020-01-20", "Водолей", "♒"],
    ["2020-02-19", "Рыбы", "♓"],
  ])("returns %s as the expected sign", (date, name, symbol) => {
    expect(getZodiacSign(date)).toEqual({ name, symbol });
  });

  it("rejects impossible dates", () => {
    expect(getZodiacSign("2021-02-29")).toBeNull();
  });
});

describe("profile date validation", () => {
  it("rejects future dates and impossible calendar dates", () => {
    expect(isValidBirthDate("2026-12-11", today)).toBe(false);
    expect(isValidBirthDate("2024-02-30", today)).toBe(false);
    expect(isValidBirthDate("2024-02-29", today)).toBe(true);
  });
});

describe("validateProfileInput", () => {
  const validProfile: ProfileInput = {
    name: " Анна Смирнова ",
    birthDate: "1998-06-15",
    interests: ["Культура", "Путешествия"],
  };

  it("accepts valid details", () => {
    expect(validateProfileInput(validProfile)).toEqual({});
  });

  it("rejects duplicate and unsupported interests", () => {
    expect(
      validateProfileInput({
        ...validProfile,
        interests: ["Культура", "Культура"],
      }).interests,
    ).toBe("Проверь выбранные интересы.");

    expect(
      validateProfileInput({
        ...validProfile,
        interests: ["Культура", "Неизвестно"] as ProfileInput["interests"],
      }).interests,
    ).toBe("Проверь выбранные интересы.");
  });

  it("allows an empty selection and supports all published categories", () => {
    expect(validateProfileInput({ ...validProfile, interests: [] })).toEqual({});
    expect(INTEREST_CATEGORIES).toHaveLength(12);
  });
});
