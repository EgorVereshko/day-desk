import type { InterestCategory } from "./profile.js";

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

export type NewsSourceConfig = {
  id: string;
  name: string;
  url: string;
  category: NewsCategory;
};

export type NewsSourceStatus = NewsSourceConfig & {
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
};

export type NewsPayload = {
  news: NewsItem[];
  sources: NewsSourceStatus[];
  updatedAt: string | null;
  checkedAt: string | null;
  stale: boolean;
};

export type NewsFeedback = "interested" | "not_interested" | "neutral";

export type NewsFeedbackSignal = {
  newsId: string;
  feedback: Exclude<NewsFeedback, "neutral">;
  category: NewsCategory;
  topics: InterestCategory[];
};

export type PersonalizedNewsItem = NewsItem & {
  feedback: NewsFeedback;
  topics: InterestCategory[];
  recommendationReasons: string[];
};

export type NewsPreferences = {
  interests: InterestCategory[];
  positiveFeedbackCount: number;
  negativeFeedbackCount: number;
};

export type PersonalizedNewsPayload = Omit<NewsPayload, "news"> & {
  news: PersonalizedNewsItem[];
  preferences: NewsPreferences;
};
