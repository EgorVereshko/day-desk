import type {
  NewsCategory,
  NewsItem,
  NewsPayload,
  NewsSourceStatus,
} from "../types/news";

const endpoint = "/api/news";
const categories = new Set<string>([
  "general",
  "technology",
  "science",
  "business",
  "sports",
  "culture",
  "world",
]);
const sourceStatuses = new Set<string>([
  "pending",
  "available",
  "stale",
  "unavailable",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCategory(value: unknown): value is NewsCategory {
  return typeof value === "string" && categories.has(value);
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
    (value.imageUrl !== null && !isValidExternalUrl(value.imageUrl, true))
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
  };
}

function parseSource(value: unknown): NewsSourceStatus {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    !isValidExternalUrl(value.url, true) ||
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
    typeof value.stale !== "boolean"
  ) {
    throw new Error("Сервер вернул некорректную новостную ленту.");
  }
  return {
    news: value.news.map(parseNewsItem),
    sources: value.sources.map(parseSource),
    updatedAt: value.updatedAt,
    checkedAt: value.checkedAt,
    stale: value.stale,
  };
}

export async function getNews(limit: number): Promise<NewsPayload> {
  const boundedLimit = Math.min(60, Math.max(1, Math.floor(limit)));
  return parsePayload(await request(`${endpoint}?limit=${boundedLimit}`));
}

export async function refreshNews(): Promise<NewsPayload> {
  return parsePayload(await request(`${endpoint}/refresh`, { method: "POST" }));
}

export async function getNewsSources(): Promise<NewsSourceStatus[]> {
  const payload = await request(`${endpoint}/sources`);
  if (!isRecord(payload) || !Array.isArray(payload.sources)) {
    throw new Error("Сервер вернул некорректный список источников.");
  }
  return payload.sources.map(parseSource);
}
