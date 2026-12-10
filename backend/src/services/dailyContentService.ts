import {
  DAILY_AFFIRMATIONS,
  HOROSCOPE_TEXT,
  ZODIAC_FOCUSES,
} from "../config/dailyContent.js";
import type { DailyAffirmation, Horoscope } from "../types/dailyContent.js";
import type { ZodiacSign } from "../utils/zodiac.js";
import { isValidDateKey } from "../utils/habitValidation.js";

function stableHash(value: string): number {
  let hash = 2_166_136_261;
  for (const character of value) {
    hash ^= character.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 16_777_619);
  }
  return hash >>> 0;
}

function choose<T>(values: readonly T[], seed: string): T {
  return values[stableHash(seed) % values.length];
}

function getUtcDayNumber(date: string): number {
  if (!isValidDateKey(date)) {
    throw new RangeError("Некорректная дата календаря.");
  }
  const [yearText, monthText, dayText] = date.split("-");
  const value = new Date(0);
  value.setUTCHours(0, 0, 0, 0);
  value.setUTCFullYear(Number(yearText), Number(monthText) - 1, Number(dayText));
  return value.getTime() / 86_400_000;
}

export function createHoroscope(sign: ZodiacSign, date: string): Horoscope {
  getUtcDayNumber(date);
  const seed = `${sign.name}:${date}`;
  const focus = ZODIAC_FOCUSES[sign.name] ?? "внимание к себе";

  return {
    date,
    sign,
    mood: `Сегодня ${focus} может стать хорошим ориентиром — выбери, как поддержать это качество в своём ритме.`,
    workAndStudy: choose(HOROSCOPE_TEXT.workAndStudy, `${seed}:work`),
    relationships: choose(HOROSCOPE_TEXT.relationships, `${seed}:relationships`),
    wellbeing: choose(HOROSCOPE_TEXT.wellbeing, `${seed}:wellbeing`),
    advice: choose(HOROSCOPE_TEXT.advice, `${seed}:advice`),
    disclaimer: "Развлекательный контент. Не является достоверным предсказанием.",
  };
}

export function createDailyAffirmation(date: string): DailyAffirmation {
  const dayNumber = getUtcDayNumber(date);
  const index =
    ((dayNumber % DAILY_AFFIRMATIONS.length) + DAILY_AFFIRMATIONS.length) %
    DAILY_AFFIRMATIONS.length;

  return {
    date,
    text: DAILY_AFFIRMATIONS[index],
  };
}
