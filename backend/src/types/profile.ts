export const INTEREST_CATEGORIES = [
  "Технологии",
  "Наука",
  "Спорт",
  "Бизнес",
  "Культура",
  "Игры",
  "Здоровье",
  "Образование",
  "Политика",
  "Кино",
  "Музыка",
  "Путешествия",
] as const;

export type InterestCategory = (typeof INTEREST_CATEGORIES)[number];

export type ProfileInput = {
  name: string;
  birthDate: string;
  interests: InterestCategory[];
};

export type Profile = ProfileInput & {
  id: number;
};

export type ProfileRow = {
  id: number;
  name: string;
  birth_date: string;
  interests: string;
};
