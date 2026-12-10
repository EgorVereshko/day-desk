import { describe, expect, it } from "vitest";
import {
  createDailyAffirmation,
  createHoroscope,
} from "../src/services/dailyContentService.js";
import { getZodiacSign } from "../src/utils/zodiac.js";

describe("daily content service", () => {
  it.each([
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
    ["2020-01-20", "Водолей", "♒"],
    ["2020-02-19", "Рыбы", "♓"],
  ])("determines the sign for %s", (birthDate, name, symbol) => {
    expect(getZodiacSign(birthDate)).toEqual({ name, symbol });
  });

  it("rejects invalid birth dates", () => {
    expect(getZodiacSign("2021-02-29")).toBeNull();
    expect(getZodiacSign("not-a-date")).toBeNull();
  });

  it("creates deterministic horoscope sections for every sign", () => {
    const signs = [
      "2020-03-21", "2020-04-20", "2020-05-21", "2020-06-21",
      "2020-07-23", "2020-08-23", "2020-09-23", "2020-10-23",
      "2020-11-22", "2020-12-22", "2020-01-20", "2020-02-19",
    ];
    for (const birthDate of signs) {
      const sign = getZodiacSign(birthDate);
      expect(sign).not.toBeNull();
      const horoscope = createHoroscope(sign!, "2026-12-10");
      expect(horoscope).toEqual(createHoroscope(sign!, "2026-12-10"));
      expect(horoscope).toMatchObject({
        date: "2026-12-10",
        sign,
        disclaimer: "Развлекательный контент. Не является достоверным предсказанием.",
      });
      expect([
        horoscope.mood,
        horoscope.workAndStudy,
        horoscope.relationships,
        horoscope.wellbeing,
        horoscope.advice,
      ].every((text) => text.length > 0)).toBe(true);
    }
  });

  it("uses the selected date for the forecast and daily phrase", () => {
    const sign = getZodiacSign("2000-03-21");
    if (!sign) {
      throw new Error("The test birth date must resolve to a zodiac sign.");
    }

    const horoscopeToday = createHoroscope(sign, "2026-12-10");
    const horoscopeNextDay = createHoroscope(sign, "2026-12-11");
    const affirmationToday = createDailyAffirmation("2026-12-10");
    const affirmationNextDay = createDailyAffirmation("2026-12-11");

    expect(horoscopeToday.workAndStudy).not.toBe(horoscopeNextDay.workAndStudy);
    expect(affirmationToday.text).not.toBe(affirmationNextDay.text);
  });

  it("keeps affirmations stable and avoids repeats across the available rotation", () => {
    const first = createDailyAffirmation("2026-12-10");
    const lastDate = new Date("2026-12-10T00:00:00.000Z");
    const affirmations = new Set([first.text]);

    for (let offset = 1; offset < 42; offset += 1) {
      const date = new Date(lastDate.getTime() + offset * 86_400_000)
        .toISOString()
        .slice(0, 10);
      affirmations.add(createDailyAffirmation(date).text);
    }

    expect(createDailyAffirmation("2026-12-10")).toEqual(first);
    expect(affirmations.size).toBe(42);
  });
});
