import type {
  NewsFeedback,
  NewsFeedbackRecord,
  NewsCategory,
  NewsItem,
  NewsPayload,
  NewsPreferences,
  NewsSourceStatus,
} from "../types/news";
import { INTEREST_CATEGORIES, type InterestCategory } from "../types/profile";

const endpoint = "/api/news";
const categories = new Set<string>([
  "general",
  "technology",
  "science",
  "business",
  "sports",
  "culture",
  "world",
  "games",
  "health",
  "education",
  "cinema",
  "music",
  "travel",
]);
const sourceStatuses = new Set<string>([
  "pending",
  "available",
  "stale",
  "unavailable",
]);
const interestCategories = new Set<string>(INTEREST_CATEGORIES);
const feedbackValues = new Set<string>(["interested", "not_interested", "neutral"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCategory(value: unknown): value is NewsCategory {
  return typeof value === "string" && categories.has(value);
}

function isInterest(value: unknown): value is InterestCategory {
  return typeof value === "string" && interestCategories.has(value);
}

function isFeedback(value: unknown): value is NewsFeedback {
  return typeof value === "string" && feedbackValues.has(value);
}

function isSourceStatus(value: unknown): value is NewsSourceStatus["status"] {
  return typeof value === "string" && sourceStatuses.has(value);
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isValidExternalUrl(value: unknown, secureOnly: boolean): value is string {
  if (typeof value !== "string") {
    return false;
  }
  try {
    const url = new URL(value);
    return (
      (url.protocol === "https:" || (!secureOnly && url.protocol === "http:")) &&
      url.username.length === 0 &&
      url.password.length === 0
    );
  } catch {
    return false;
  }
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, init);
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Сервер вернул некорректный ответ.");
  }

  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : "Не удалось выполнить запрос к серверу.";
    throw new Error(message);
  }
  return payload;
}

function parseNewsItem(value: unknown): NewsItem {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.title !== "string" ||
    value.title.trim().length === 0 ||
    !isNullableString(value.description) ||
    typeof value.source !== "string" ||
    value.source.trim().length === 0 ||
    !isValidExternalUrl(value.url, false) ||
    !isNullableString(value.publishedAt) ||
    !isCategory(value.category) ||
    !isNullableString(value.imageUrl) ||
    (value.imageUrl !== null && !isValidExternalUrl(value.imageUrl, true)) ||
    !isFeedback(value.feedback) ||
    !Array.isArray(value.topics) ||
    !value.topics.every(isInterest) ||
    !Array.isArray(value.recommendationReasons) ||
    !value.recommendationReasons.every((reason) => typeof reason === "string")
  ) {
    throw new Error("Сервер вернул некорректную новость.");
  }

  return {
    id: value.id,
    title: value.title,
    description: value.description,
    source: value.source,
    url: value.url,
    publishedAt: value.publishedAt,
    category: value.category,
    imageUrl: value.imageUrl,
    feedback: value.feedback,
    topics: value.topics,
    recommendationReasons: value.recommendationReasons,
  };
}

function parsePreferences(value: unknown): NewsPreferences {
  if (
    !isRecord(value) ||
    !Array.isArray(value.interests) ||
    !value.interests.every(isInterest) ||
    !Number.isInteger(value.positiveFeedbackCount) ||
    !Number.isInteger(value.negativeFeedbackCount) ||
    Number(value.positiveFeedbackCount) < 0 ||
    Number(value.negativeFeedbackCount) < 0
  ) {
    throw new Error("Сервер вернул некорректные настройки персонализации.");
  }
  return {
    interests: value.interests,
    positiveFeedbackCount: Number(value.positiveFeedbackCount),
    negativeFeedbackCount: Number(value.negativeFeedbackCount),
  };
}

function parseSource(value: unknown): NewsSourceStatus {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    !isValidExternalUrl(value.url, false) ||
    !isCategory(value.category) ||
    !isSourceStatus(value.status) ||
    !isNullableString(value.lastCheckedAt) ||
    !isNullableString(value.lastFetchedAt) ||
    !isNullableString(value.message)
  ) {
    throw new Error("Сервер вернул некорректный статус RSS-источника.");
  }

  return {
    id: value.id,
    name: value.name,
    url: value.url,
    category: value.category,
    status: value.status,
    lastCheckedAt: value.lastCheckedAt,
    lastFetchedAt: value.lastFetchedAt,
    message: value.message,
  };
}

function parsePayload(value: unknown): NewsPayload {
  if (
    !isRecord(value) ||
    !Array.isArray(value.news) ||
    !Array.isArray(value.sources) ||
    !isNullableString(value.updatedAt) ||
    !isNullableString(value.checkedAt) ||
    typeof value.stale !== "boolean" ||
    !("preferences" in value)
  ) {
    throw new Error("Сервер вернул некорректную новостную ленту.");
  }
  return {
    news: value.news.map(parseNewsItem),
    sources: value.sources.map(parseSource),
    updatedAt: value.updatedAt,
    checkedAt: value.checkedAt,
    stale: value.stale,
    preferences: parsePreferences(value.preferences),
  };
}

function parseFeedbackRecord(value: unknown): NewsFeedbackRecord {
  if (
    !isRecord(value) ||
    typeof value.newsId !== "string" ||
    (value.feedback !== "interested" && value.feedback !== "not_interested") ||
    !isCategory(value.category) ||
    !Array.isArray(value.topics) ||
    !value.topics.every(isInterest) ||
    typeof value.createdAt !== "string" ||
    typeof value.updatedAt !== "string"
  ) {
    throw new Error("Сервер вернул некорректную оценку новости.");
  }
  return {
    newsId: value.newsId,
    feedback: value.feedback,
    category: value.category,
    topics: value.topics,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

export async function getNews(limit: number): Promise<NewsPayload> {
  const boundedLimit = Math.min(60, Math.max(1, Math.floor(limit)));
  return parsePayload(await request(`${endpoint}?limit=${boundedLimit}`));
}

export async function refreshNews(): Promise<NewsPayload> {
  return parsePayload(await request(`${endpoint}/refresh`, { method: "POST" }));
}

export async function getNewsFeedback(): Promise<NewsFeedbackRecord[]> {
  const payload = await request(`${endpoint}/feedback`);
  if (!isRecord(payload) || !Array.isArray(payload.feedback)) {
    throw new Error("Сервер вернул некорректный список оценок.");
  }
  return payload.feedback.map(parseFeedbackRecord);
}

export async function getNewsPreferences(): Promise<NewsPreferences> {
  const payload = await request(`${endpoint}/preferences`);
  if (!isRecord(payload) || !("preferences" in payload)) {
    throw new Error("Сервер вернул некорректные настройки персонализации.");
  }
  return parsePreferences(payload.preferences);
}

export async function setNewsFeedback(
  item: NewsItem,
  feedback: NewsFeedback,
): Promise<{ feedback: NewsFeedback; preferences: NewsPreferences }> {
  const payload = await request(`${endpoint}/${encodeURIComponent(item.id)}/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      feedback,
      category: item.category,
      url: item.url,
      title: item.title,
      description: item.description,
    }),
  });
  if (!isRecord(payload) || !isFeedback(payload.feedback) || !("preferences" in payload)) {
    throw new Error("Сервер вернул некорректный результат оценки.");
  }
  return {
    feedback: payload.feedback,
    preferences: parsePreferences(payload.preferences),
  };
}

export async function resetNewsPersonalization(): Promise<NewsPreferences> {
  const payload = await request(`${endpoint}/reset-personalization`, { method: "POST" });
  if (!isRecord(payload) || !("preferences" in payload)) {
    throw new Error("Сервер вернул некорректный результат сброса.");
  }
  return parsePreferences(payload.preferences);
}

export async function getNewsSources(): Promise<NewsSourceStatus[]> {
  const payload = await request(`${endpoint}/sources`);
  if (!isRecord(payload) || !Array.isArray(payload.sources)) {
    throw new Error("Сервер вернул некорректный список источников.");
  }
  return payload.sources.map(parseSource);
}
