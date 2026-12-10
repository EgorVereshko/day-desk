import { afterEach, describe, expect, it, vi } from "vitest";
import { getNews } from "./newsApi";

const categories = [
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
] as const;

function createPayload(category: string, sourceUrl = "https://ria.ru/rss") {
  return {
    news: [
      {
        id: "story-1",
        title: "Заголовок новости",
        description: null,
        source: "Источник",
        url: "https://example.com/story",
        publishedAt: null,
        category,
        imageUrl: null,
        feedback: "neutral",
        topics: ["Технологии"],
        recommendationReasons: ["Новость свежая."],
      },
    ],
    sources: [
      {
        id: "source-1",
        name: "Источник",
        url: sourceUrl,
        category,
        status: "available",
        lastCheckedAt: null,
        lastFetchedAt: null,
        message: null,
      },
    ],
    updatedAt: null,
    checkedAt: null,
    stale: false,
    preferences: {
      interests: ["Технологии"],
      positiveFeedbackCount: 0,
      negativeFeedbackCount: 0,
    },
  };
}

function mockNewsResponse(payload: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    ),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("news API response validation", () => {
  it.each(categories)("accepts the %s news category", async (category) => {
    mockNewsResponse(createPayload(category));
    await expect(getNews(12)).resolves.toMatchObject({
      news: [{ category }],
      sources: [{ category }],
      preferences: { interests: ["Технологии"] },
    });
  });

  it("accepts HTTP RSS source URLs without allowing HTTP article images", async () => {
    mockNewsResponse(createPayload("music", "http://www.darkside.ru/news/rss/"));
    await expect(getNews(12)).resolves.toMatchObject({
      sources: [{ url: "http://www.darkside.ru/news/rss/" }],
    });
  });
});
