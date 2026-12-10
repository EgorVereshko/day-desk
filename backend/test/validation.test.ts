import { describe, expect, it } from "vitest";
import {
  isValidDateKey,
  isValidHabitId,
  validateHabitInput,
} from "../src/utils/habitValidation.js";
import { validateProfileInput } from "../src/utils/profileValidation.js";

describe("API input validation", () => {
  it("validates profile fields, dates, and unique interests", () => {
    expect(validateProfileInput({
      name: "  Анна  ",
      birthDate: "2000-02-29",
      interests: ["Наука", "Технологии"],
    })).toEqual({
      success: true,
      profile: {
        name: "Анна",
        birthDate: "2000-02-29",
        interests: ["Наука", "Технологии"],
      },
    });

    expect(validateProfileInput({
      name: "Анна",
      birthDate: "2023-02-29",
      interests: [],
    })).toMatchObject({
      success: false,
      error: "Укажи корректную дату рождения не из будущего.",
    });
    expect(validateProfileInput({
      name: "Анна",
      birthDate: "2000-01-01",
      interests: ["Наука", "Наука"],
    })).toMatchObject({ success: false, error: "Интересы не должны повторяться." });
  });

  it("rejects impossible calendar dates and unsafe habit identifiers", () => {
    expect(isValidDateKey("2024-02-29")).toBe(true);
    expect(isValidDateKey("2023-02-29")).toBe(false);
    expect(isValidDateKey("2026-13-01")).toBe(false);
    expect(isValidHabitId("1")).toBe(true);
    expect(isValidHabitId("9007199254740992")).toBe(false);
    expect(isValidHabitId("1; DROP TABLE habits")).toBe(false);
  });

  it("trims and bounds habit data while rejecting invalid request shapes", () => {
    expect(validateHabitInput({ title: "  Читать  " })).toEqual({
      success: true,
      input: { title: "Читать", description: "" },
    });
    expect(validateHabitInput({ title: " ", description: "" }).success).toBe(false);
    expect(validateHabitInput({ title: "Читать", description: "x".repeat(241) }).success)
      .toBe(false);
    expect(validateHabitInput([])).toMatchObject({
      success: false,
      error: "Переданы некорректные данные привычки.",
    });
  });
});
