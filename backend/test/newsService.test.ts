import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  createNewsService,
  normalizeNewsItems,
  RefreshCooldownError,
} from "../src/services/newsService";
import { isRussianText } from "../src/utils/newsLanguage";
import type { NewsSourceConfig } from "../src/types/news";

const sourceA: NewsSourceConfig = {
  id: "source-a",
  name: "Source A",
  url: "https://feeds.example/a.xml",
  category: "technology",
};

const sourceB: NewsSourceConfig = {
  id: "source-b",
  name: "Source B",
  url: "https://feeds.example/b.xml",
  category: "world",
};

function item(
  title: string,
  link: string,
  additional: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    title,
    link,
    pubDate: "Thu, 10 Dec 2026 10:00:00 GMT",
    ...additional,
  };
}

describe("Russian language detection", () => {
  it("accepts Russian text and rejects English and Ukrainian text", () => {
    expect(isRussianText("Путин рассказал о новой технологии")).toBe(true);
    expect(isRussianText("NASA announces a new discovery")).toBe(false);
    expect(isRussianText("Президент України заявив про нові заходи")).toBe(false);
  });
});

describe("RSS news normalization", () => {
  it("drops malformed records and bounds optional text and URLs", () => {
    const [normalized] = normalizeNewsItems(sourceA, [
      item("  Важные новости: вопрос  ", "https://example.com/article?utm_source=rss#top", {
        description: `<p>${"Президент заявил, что исследования важны для России. ".repeat(30)}</p>`,
        pubDate: "not a date",
        enclosure: { url: "https://cdn.example/pixel.png" },
      }),
      item("   ", "https://example.com/blank"),
      item("Unsafe link", "javascript:alert(1)"),
      { title: "No publication URL" },
    ]);

    expect(normalized).toMatchObject({
      title: "Важные новости: вопрос",
      url: "https://example.com/article",
      publishedAt: null,
      imageUrl: null,
      category: "technology",
    });
    expect(normalized.description.length).toBeLessThanOrEqual(360);
    expect(normalized.description).not.toContain("<p>");
  });

  it("keeps a valid HTTPS image and does not invent missing descriptions", () => {
    const [normalized] = normalizeNewsItems(sourceA, [
      item("Путин рассказал о новой технологии", "https://example.com/story", {
        "media:thumbnail": [{ $: { url: "https://cdn.example/story.jpg" } }],
      }),
    ]);

    expect(normalized.description).toBeNull();
    expect(normalized.imageUrl).toBe("https://cdn.example/story.jpg");
  });

  it("only keeps Russian headlines and descriptions", () => {
    const normalized = normalizeNewsItems(sourceA, [
      item("Путин пообещал победу", "https://example.com/russian"),
      item("NASA announces a new discovery", "https://example.com/english"),
      item("Президент України заявив про нові заходи", "https://example.com/ukrainian"),
      item("Путин рассказал о новой технологии", "https://example.com/english-description", {
        description: "The company announced a new product today.",
      }),
    ]);

    expect(normalized.map(({ url }) => url)).toEqual(["https://example.com/russian"]);
  });
});

describe("news cache service", () => {
  let now: number;

  beforeEach(() => {
    now = Date.parse("2026-12-10T10:00:00.000Z");
  });

  it("shares concurrent refreshes, deduplicates stories, and applies the response limit", async () => {
    const fetchItems = vi.fn(async (source: NewsSourceConfig) => {
      await Promise.resolve();
      return source.id === sourceA.id
        ? [
            item("Общая новость о вопросе", "https://example.com/shared?utm_source=a"),
            item("Ученые сообщили новые факты", "https://example.com/second"),
          ]
        : [
            item("Общая новость о вопросе", "https://example.com/shared?utm_source=b", {
              pubDate: "Thu, 10 Dec 2026 11:00:00 GMT",
            }),
          ];
    });
    const service = createNewsService({
      sources: [sourceA, sourceB],
      fetchItems,
      now: () => now,
    });

    const [limited, complete] = await Promise.all([
      service.getNews(1),
      service.getNews(60),
    ]);

    expect(fetchItems).toHaveBeenCalledTimes(2);
    expect(limited.news).toHaveLength(1);
    expect(complete.news).toHaveLength(2);
    expect(complete.news[0].source).toBe("Source B");
    expect(complete.news[1].description).toBeNull();
    expect(complete.sources.every(({ status }) => status === "available")).toBe(true);

    await service.getNews(60);
    expect(fetchItems).toHaveBeenCalledTimes(2);
  });

  it("uses a bounded per-source cache when feeds fail and expires old fallback data", async () => {
    let cycle = 0;
    const fetchItems = vi.fn(async (source: NewsSourceConfig) => {
      if (cycle === 2 || (cycle === 1 && source.id === sourceA.id)) {
        throw new Error("private upstream error");
      }
      return [item(`Вопрос номер ${cycle} источник ${source.id}`, `https://example.com/${source.id}-${cycle}`)];
    });
    const service = createNewsService({
      sources: [sourceA, sourceB],
      fetchItems,
      now: () => now,
      cacheTtlMs: 100,
      maxStaleMs: 1_000,
    });

    const first = await service.getNews(60);
    expect(first.news).toHaveLength(2);

    cycle = 1;
    now += 101;
    const partial = await service.getNews(60);
    expect(partial.sources.find(({ id }) => id === sourceA.id)?.status).toBe("stale");
    expect(partial.news.some(({ url }) => url.endsWith("/source-a-0"))).toBe(true);
    expect(partial.news.some(({ url }) => url.endsWith("/source-b-1"))).toBe(true);

    cycle = 2;
    now += 1_001;
    const expired = await service.getNews(60);
    expect(expired.news).toHaveLength(0);
    expect(expired.updatedAt).toBeNull();
    expect(expired.sources.every(({ status }) => status === "unavailable")).toBe(true);
  });

  it("throttles manual refreshes", async () => {
    const service = createNewsService({
      sources: [sourceA],
      fetchItems: async () => [],
      now: () => now,
      refreshCooldownMs: 5_000,
    });

    await service.forceRefresh();
    await expect(service.forceRefresh()).rejects.toBeInstanceOf(RefreshCooldownError);
    now += 5_000;
    await expect(service.forceRefresh()).resolves.toMatchObject({ news: [] });
  });
});
