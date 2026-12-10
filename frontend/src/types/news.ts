import type { InterestCategory } from "./profile";

export type NewsCategory =
  | "general"
  | "technology"
  | "science"
  | "business"
  | "sports"
  | "culture"
  | "world"
  | "games"
  | "health"
  | "education"
  | "cinema"
  | "music"
  | "travel";

export type NewsSourceStatus = {
  id: string;
  name: string;
  url: string;
  category: NewsCategory;
  status: "pending" | "available" | "stale" | "unavailable";
  lastCheckedAt: string | null;
  lastFetchedAt: string | null;
  message: string | null;
};

export type NewsItem = {
  id: string;
  title: string;
  description: string | null;
  source: string;
  url: string;
  publishedAt: string | null;
  category: NewsCategory;
  imageUrl: string | null;
  feedback: NewsFeedback;
  topics: InterestCategory[];
  recommendationReasons: string[];
};

export type NewsFeedback = "interested" | "not_interested" | "neutral";

export type NewsPreferences = {
  interests: InterestCategory[];
  positiveFeedbackCount: number;
  negativeFeedbackCount: number;
};

export type NewsFeedbackRecord = {
  newsId: string;
  feedback: Exclude<NewsFeedback, "neutral">;
  category: NewsCategory;
  topics: InterestCategory[];
  createdAt: string;
  updatedAt: string;
};

export type NewsPayload = {
  news: NewsItem[];
  sources: NewsSourceStatus[];
  updatedAt: string | null;
  checkedAt: string | null;
  stale: boolean;
  preferences: NewsPreferences;
};
