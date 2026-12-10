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

export type Profile = {
  id: number;
  name: string;
  birthDate: string;
  interests: InterestCategory[];
};

export type ProfileInput = Omit<Profile, "id">;

export type ProfileResponse = {
  profile: Profile | null;
};

export type ProfileFormErrors = Partial<
  Record<"name" | "birthDate" | "interests", string>
>;
