export type TarotSuit = "Жезлы" | "Кубки" | "Мечи" | "Пентакли";

export type TarotCardData = {
  id: string;
  title: string;
  arcana: "major" | "minor";
  number: number;
  numberLabel: string;
  suit: TarotSuit | null;
  symbol: string;
  description: string;
  meaning: string;
  reflection: string;
};

export type TarotDraw = {
  id: number;
  requestId: string;
  createdAt: string;
  card: TarotCardData;
};

export type DiceRoll = {
  id: number;
  requestId: string;
  createdAt: string;
  result: number;
};

export type HistoryPage<T> = {
  history: T[];
  hasMore: boolean;
  nextOffset: number;
};
