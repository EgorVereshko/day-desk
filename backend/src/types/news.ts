export type NewsCategory =
  | "general"
  | "technology"
  | "science"
  | "business"
  | "sports"
  | "culture"
  | "world";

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
