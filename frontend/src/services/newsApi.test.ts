import { afterEach, describe, expect, it, vi } from "vitest";
import { getNews } from "./newsApi";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("news API response validation", () => {
  it("accepts Russian general-news items and source statuses", async () => {
    const payload = {
      news: [
        {
          id: "story-1",
          title: "Заголовок новости",
          description: null,
          source: "РИА Новости",
          url: "https://ria.ru/story",
          publishedAt: null,
          category: "general",
          imageUrl: null,
          feedback: "neutral",
          topics: ["Технологии"],
          recommendationReasons: ["Новость свежая."],
        },
      ],
      sources: [
        {
          id: "ria",
          name: "РИА Новости",
          url: "https://ria.ru/rss",
          category: "general",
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
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(payload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await expect(getNews(12)).resolves.toMatchObject({
      news: [{ category: "general" }],
      sources: [{ category: "general" }],
      preferences: { interests: ["Технологии"] },
    });
  });
});
