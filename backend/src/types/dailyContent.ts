import type { ZodiacSign } from "../utils/zodiac.js";

export type Horoscope = {
  date: string;
  sign: ZodiacSign;
  mood: string;
  workAndStudy: string;
  relationships: string;
  wellbeing: string;
  advice: string;
  disclaimer: string;
};

export type DailyAffirmation = {
  date: string;
  text: string;
};
