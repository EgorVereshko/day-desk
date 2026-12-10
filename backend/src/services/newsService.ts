import { createHash } from "node:crypto";
import Parser from "rss-parser";
import { NEWS_SOURCES } from "../config/newsSources.js";
import { isRussianText } from "../utils/newsLanguage.js";
import type {
  NewsItem,
  NewsPayload,
  NewsSourceConfig,
  NewsSourceStatus,
} from "../types/news.js";

const CACHE_TTL_MS = 12 * 60 * 1000;
const MAX_STALE_MS = 24 * 60 * 60 * 1000;
const MAX_CACHED_NEWS = 60;
const MAX_ITEMS_PER_SOURCE = 18;
const MAX_FEED_BYTES = 1_000_000;
const FEED_TIMEOUT_MS = 8_000;
const DESCRIPTION_LIMIT = 360;
const REFRESH_COOLDOWN_MS = 60_000;
const DEFAULT_LIMIT = 12;

type RssItemExtras = {
  "media:thumbnail"?: unknown;
  "media:content"?: unknown;
  "content:encoded"?: unknown;
};

type RssItem = Parser.Item & RssItemExtras;
type SourceCache = { items: NewsItem[]; fetchedAt: number };
type FetchItems = (source: NewsSourceConfig) => Promise<readonly unknown[]>;

type NewsServiceOptions = {
  sources?: readonly NewsSourceConfig[];
  fetchItems?: FetchItems;
  now?: () => number;
  cacheTtlMs?: number;
  maxStaleMs?: number;
  refreshCooldownMs?: number;
};

export class RefreshCooldownError extends Error {
  readonly retryAfterSeconds: number;

  constructor(retryAfterMs: number) {
    super("Новости недавно обновлялись. Попробуй ещё раз немного позже.");
    this.name = "RefreshCooldownError";
    this.retryAfterSeconds = Math.max(1, Math.ceil(retryAfterMs / 1000));
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getString(value: unknown): string | null {
  if (typeof value === "string") {
    return value;
  }
  if (Array.isArray(value)) {
    for (const entry of value) {
      const text = getString(entry);
      if (text) {
        return text;
      }
    }
  }
  return null;
}

function decodeEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_match, hex: string) => {
      const codePoint = Number.parseInt(hex, 16);
      return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : " ";
    })
    .replace(/&#(\d+);/g, (_match, decimal: string) => {
      const codePoint = Number.parseInt(decimal, 10);
      return codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : " ";
    })
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, "\"")
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function cleanText(value: unknown, limit: number): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const text = decodeEntities(value)
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) {
    return null;
  }

  const characters = Array.from(text);
  return characters.length > limit
    ? `${characters.slice(0, limit - 1).join("").trimEnd()}…`
    : text;
}

function normalizeUrl(value: unknown, baseUrl: string, image = false): string | null {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > 2048) {
    return null;
  }

  try {
    const url = new URL(value.trim(), baseUrl);
    if (
      (url.protocol !== "https:" && (image || url.protocol !== "http:")) ||
      url.username.length > 0 ||
      url.password.length > 0
    ) {
      return null;
    }

    url.hash = "";
    if (!image) {
      for (const key of [...url.searchParams.keys()]) {
        if (/^utm_/i.test(key) || key === "at_medium" || key === "at_campaign") {
          url.searchParams.delete(key);
        }
      }
    } else if (/(?:pixel|tracking|spacer)/i.test(url.pathname)) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

function getMediaUrl(value: unknown): string | null {
  if (Array.isArray(value)) {
    for (const entry of value) {
      const url = getMediaUrl(entry);
      if (url) {
        return url;
      }
    }
    return null;
  }
  if (!isRecord(value)) {
    return typeof value === "string" ? value : null;
  }

  if (typeof value.url === "string") {
    return value.url;
  }
  if (typeof value.src === "string") {
    return value.src;
  }
  if (isRecord(value.$)) {
    if (typeof value.$.url === "string") {
      return value.$.url;
    }
    if (typeof value.$.src === "string") {
      return value.$.src;
    }
  }
  return null;
}

function getContentImage(value: unknown): string | null {
  const content = getString(value);
  if (!content) {
    return null;
  }
  const decoded = decodeEntities(content);
  const match = /<img\b[^>]*\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))/i.exec(decoded);
  return match?.[1] ?? match?.[2] ?? match?.[3] ?? null;
}

function getPublishedAt(item: Record<string, unknown>): string | null {
  for (const value of [item.isoDate, item.pubDate]) {
    if (typeof value !== "string") {
      continue;
    }
    const timestamp = Date.parse(value);
    if (Number.isFinite(timestamp)) {
      return new Date(timestamp).toISOString();
    }
  }
  return null;
}

function normalizeNewsItem(
  source: NewsSourceConfig,
  value: unknown,
): NewsItem | null {
  if (!isRecord(value)) {
    return null;
  }

  const title = cleanText(value.title, 220);
  const url = normalizeUrl(value.link, source.url);
  if (!title || !url || !isRussianText(title)) {
    return null;
  }

  const description =
    cleanText(value.contentSnippet, DESCRIPTION_LIMIT) ??
    cleanText(value.description, DESCRIPTION_LIMIT) ??
    cleanText(value.content, DESCRIPTION_LIMIT) ??
    cleanText(value["content:encoded"], DESCRIPTION_LIMIT);
  if (description && !isRussianText(description)) {
    return null;
  }
  const rawImage =
    getMediaUrl(value["media:thumbnail"]) ??
    getMediaUrl(value.enclosure) ??
    getMediaUrl(value["media:content"]) ??
    getContentImage(value["content:encoded"]) ??
    getContentImage(value.content);
  const imageUrl = normalizeUrl(rawImage, source.url, true);

  return {
    id: createHash("sha256").update(url).digest("hex"),
    title,
    description,
    source: source.name,
    url,
    publishedAt: getPublishedAt(value),
    category: source.category,
    imageUrl,
  };
}

export function normalizeNewsItems(
  source: NewsSourceConfig,
  values: readonly unknown[],
): NewsItem[] {
  return values
    .map((value) => normalizeNewsItem(source, value))
    .filter((item): item is NewsItem => item !== null);
}

function titleKey(title: string): string {
  return title
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

function deduplicateNews(items: readonly NewsItem[]): NewsItem[] {
  const sorted = [...items].sort((left, right) => {
    if (!left.publishedAt) {
      return right.publishedAt ? 1 : 0;
    }
    if (!right.publishedAt) {
      return -1;
    }
    return Date.parse(right.publishedAt) - Date.parse(left.publishedAt);
  });
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const unique: NewsItem[] = [];

  for (const item of sorted) {
    const normalizedTitle = titleKey(item.title);
    if (seenUrls.has(item.url) || seenTitles.has(normalizedTitle)) {
      continue;
    }
    seenUrls.add(item.url);
    seenTitles.add(normalizedTitle);
    unique.push(item);
  }
  return unique;
}

const rssParser = new Parser<Record<string, unknown>, RssItem>({
  customFields: {
    item: [
      ["media:thumbnail", "media:thumbnail", { keepArray: true }],
      ["media:content", "media:content", { keepArray: true }],
      "content:encoded",
    ],
  },
});

async function downloadFeed(url: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FEED_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "Accept": "application/rss+xml, application/xml, text/xml;q=0.9",
        "User-Agent": "PersonalCalendarNews/1.0",
      },
    });
    if (!response.ok) {
      throw new Error(`RSS returned HTTP ${response.status}.`);
    }

    const contentLength = Number(response.headers.get("content-length"));
    if (Number.isFinite(contentLength) && contentLength > MAX_FEED_BYTES) {
      throw new Error("RSS feed exceeded the size limit.");
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error("RSS response has no body.");
    }
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      totalBytes += value.byteLength;
      if (totalBytes > MAX_FEED_BYTES) {
        await reader.cancel().catch(() => undefined);
        throw new Error("RSS feed exceeded the size limit.");
      }
      chunks.push(value);
    }
    const body = Buffer.concat(chunks);
    const prefix = body.subarray(0, 200).toString("ascii");
    const headerCharset = response.headers
      .get("content-type")
      ?.match(/charset\s*=\s*["']?([^;"'\s]+)/i)?.[1];
    const xmlCharset = prefix.match(/<\?xml[^>]+encoding=["']([^"']+)["']/i)?.[1];
    return new TextDecoder(headerCharset ?? xmlCharset ?? "utf-8").decode(body);
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchRssItems(source: NewsSourceConfig): Promise<readonly unknown[]> {
  const xml = await downloadFeed(source.url);
  const feed = await rssParser.parseString(xml);
  if (!Array.isArray(feed.items)) {
    throw new Error("RSS feed does not contain a publication list.");
  }
  return feed.items.slice(0, MAX_ITEMS_PER_SOURCE);
}

function toIsoString(timestamp: number): string {
  return new Date(timestamp).toISOString();
}

function initialSourceStatus(source: NewsSourceConfig): NewsSourceStatus {
  return {
    ...source,
    status: "pending",
    lastCheckedAt: null,
    lastFetchedAt: null,
    message: null,
  };
}

export function createNewsService(options: NewsServiceOptions = {}) {
  const sources = options.sources ?? NEWS_SOURCES;
  const fetchItems = options.fetchItems ?? fetchRssItems;
  const now = options.now ?? Date.now;
  const cacheTtlMs = options.cacheTtlMs ?? CACHE_TTL_MS;
  const maxStaleMs = options.maxStaleMs ?? MAX_STALE_MS;
  const refreshCooldownMs = options.refreshCooldownMs ?? REFRESH_COOLDOWN_MS;
  const sourceCache = new Map<string, SourceCache>();
  const statuses = new Map(
    sources.map((source) => [source.id, initialSourceStatus(source)]),
  );
  let cachedPayload: NewsPayload | null = null;
  let cacheExpiresAt = 0;
  let refreshPromise: Promise<NewsPayload> | null = null;
  let lastManualRefreshAt: number | null = null;

  function getSourceStatuses(): NewsSourceStatus[] {
    return sources.map((source) => ({
      ...(statuses.get(source.id) ?? initialSourceStatus(source)),
    }));
  }

  function buildPayload(checkedAt: string): NewsPayload {
    const allItems: NewsItem[] = [];
    let latestSuccess = 0;
    for (const source of sources) {
      const cachedSource = sourceCache.get(source.id);
      if (!cachedSource) {
        continue;
      }
      allItems.push(...cachedSource.items);
      latestSuccess = Math.max(latestSuccess, cachedSource.fetchedAt);
    }

    const sourceStatuses = getSourceStatuses();
    return {
      news: deduplicateNews(allItems).slice(0, MAX_CACHED_NEWS),
      sources: sourceStatuses,
      updatedAt: latestSuccess > 0 ? toIsoString(latestSuccess) : null,
      checkedAt,
      stale: sourceStatuses.some(({ status }) => status === "stale"),
    };
  }

  async function updateSources(): Promise<NewsPayload> {
    const startedAt = now();
    await Promise.all(sources.map(async (source) => {
      const checkedAt = toIsoString(now());
      const previous = sourceCache.get(source.id);
      statuses.set(source.id, {
        ...source,
        status: "pending",
        lastCheckedAt: checkedAt,
        lastFetchedAt: previous ? toIsoString(previous.fetchedAt) : null,
        message: null,
      });

      try {
        const values = await fetchItems(source);
        const fetchedAt = now();
        const items = normalizeNewsItems(source, values).slice(0, MAX_ITEMS_PER_SOURCE);
        sourceCache.set(source.id, { items, fetchedAt });
        statuses.set(source.id, {
          ...source,
          status: "available",
          lastCheckedAt: toIsoString(fetchedAt),
          lastFetchedAt: toIsoString(fetchedAt),
          message: null,
        });
      } catch {
        const failedAt = now();
        const cached = sourceCache.get(source.id);
        if (cached && failedAt - cached.fetchedAt <= maxStaleMs) {
          statuses.set(source.id, {
            ...source,
            status: "stale",
            lastCheckedAt: toIsoString(failedAt),
            lastFetchedAt: toIsoString(cached.fetchedAt),
            message: "Источник временно недоступен; показан последний успешный кэш.",
          });
        } else {
          sourceCache.delete(source.id);
          statuses.set(source.id, {
            ...source,
            status: "unavailable",
            lastCheckedAt: toIsoString(failedAt),
            lastFetchedAt: cached ? toIsoString(cached.fetchedAt) : null,
            message: "Источник временно недоступен.",
          });
        }
      }
    }));

    const checkedAt = toIsoString(Math.max(startedAt, now()));
    cachedPayload = buildPayload(checkedAt);
    cacheExpiresAt = now() + cacheTtlMs;
    return cachedPayload;
  }

  function refresh(): Promise<NewsPayload> {
    if (refreshPromise) {
      return refreshPromise;
    }
    refreshPromise = updateSources().finally(() => {
      refreshPromise = null;
    });
    return refreshPromise;
  }

  async function getNews(limit = DEFAULT_LIMIT): Promise<NewsPayload> {
    const payload =
      cachedPayload && now() < cacheExpiresAt ? cachedPayload : await refresh();
    return { ...payload, news: payload.news.slice(0, limit) };
  }

  async function forceRefresh(): Promise<NewsPayload> {
    const requestTime = now();
    if (
      lastManualRefreshAt !== null &&
      requestTime - lastManualRefreshAt < refreshCooldownMs
    ) {
      throw new RefreshCooldownError(
        refreshCooldownMs - (requestTime - lastManualRefreshAt),
      );
    }
    lastManualRefreshAt = requestTime;
    return refresh();
  }

  return {
    getNews,
    forceRefresh,
    getSourceStatuses,
  };
}

export const newsService = createNewsService();
