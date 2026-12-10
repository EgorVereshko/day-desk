import { describe, expect, it } from "vitest";
import {
  calculateFeedbackScore,
  classifyNewsTopics,
  rankNews,
} from "../src/services/newsRecommendationService";
import type { NewsFeedbackSignal, NewsItem } from "../src/types/news";

function article(
  id: string,
  title: string,
  category: NewsItem["category"],
  publishedAt: string | null = null,
): NewsItem {
  return {
    id,
    title,
    description: null,
    source: "Источник",
    url: `https://example.com/${id}`,
    publishedAt,
    category,
    imageUrl: null,
  };
}

describe("news recommendation service", () => {
  it.each([
    { category: "games", interest: "Игры" },
    { category: "health", interest: "Здоровье" },
    { category: "education", interest: "Образование" },
    { category: "cinema", interest: "Кино" },
    { category: "music", interest: "Музыка" },
    { category: "travel", interest: "Путешествия" },
  ] as const)("maps $category sources to $interest", ({ category, interest }) => {
    expect(classifyNewsTopics(
      article(`source-${category}`, "Публикация из тематической ленты", category),
    )).toContain(interest);
  });

  it("matches interest categories and additional keyword topics", () => {
    expect(classifyNewsTopics(
      article("tech-game", "Новости о видеоиграх и смартфонах", "technology"),
    )).toEqual(["Технологии", "Игры"]);
  });

  it("does not classify a sports program as technology", () => {
    const sportsArticle = article(
      "figure-skating",
      "Малинин лидирует после короткой программы в финале Гран-при",
      "sports",
    );

    expect(classifyNewsTopics(sportsArticle)).toEqual(["Спорт"]);
    expect(rankNews({
      news: [sportsArticle],
      interests: ["Технологии"],
      feedback: [],
    })[0].recommendationReasons).not.toContain("Совпадает с интересом «Технологии».");
  });

  it("does not treat general surveys and industry experiments as science", () => {
    expect(classifyNewsTopics(article(
      "sports-experiment",
      "Лига проведет эксперимент с новым временем взвешивания",
      "sports",
    ))).toEqual(["Спорт"]);
    expect(classifyNewsTopics({
      ...article("business-survey", "Меняются потребности покупателей", "technology"),
      description: "По данным исследования ORO, большинство пользователей меняют привычки.",
    })).toEqual(["Технологии"]);
    expect(classifyNewsTopics(article(
      "science-discovery",
      "Учёные обнаружили новый вид в глубине океана",
      "general",
    ))).toContain("Наука");
  });

  it("ranks matching interests and reports only actual ranking reasons", () => {
    const now = Date.parse("2026-12-10T12:00:00.000Z");
    const result = rankNews({
      news: [
        article("sports", "Новости футбола", "sports", "2026-12-10T10:00:00.000Z"),
        article("tech", "Обзор новых технологий", "technology", "2026-12-01T10:00:00.000Z"),
      ],
      interests: ["Технологии"],
      feedback: [],
      now,
    });

    expect(result[0].id).toBe("tech");
    expect(result.find(({ id }) => id === "tech")?.recommendationReasons).toContain(
      "Совпадает с интересом «Технологии».",
    );
    expect(result.find(({ id }) => id === "sports")?.recommendationReasons).toEqual([
      "Новость свежая.",
    ]);
  });

  it("uses positive and negative feedback with a bounded per-rating influence", () => {
    const target = article("target", "Новости о гаджетах", "technology");
    const makeFeedback = (
      newsId: string,
      feedback: NewsFeedbackSignal["feedback"],
    ): NewsFeedbackSignal => ({
      newsId,
      feedback,
      category: "technology",
      topics: ["Технологии"],
    });
    const positive = calculateFeedbackScore(target, [makeFeedback("liked", "interested")]);
    const negative = calculateFeedbackScore(target, [makeFeedback("disliked", "not_interested")]);
    const manyPositive = calculateFeedbackScore(
      target,
      Array.from({ length: 100 }, (_, index) =>
        makeFeedback(`liked-${index}`, "interested"),
      ),
    );
    const manyNegative = calculateFeedbackScore(
      target,
      Array.from({ length: 100 }, (_, index) =>
        makeFeedback(`disliked-${index}`, "not_interested"),
      ),
    );

    expect(positive).toBeGreaterThan(0);
    expect(negative).toBeLessThan(0);
    expect(positive).toBeLessThanOrEqual(1.4);
    expect(manyPositive).toBe(1.4);
    expect(manyNegative).toBe(-1.4);
    expect(calculateFeedbackScore(target, [makeFeedback("target", "interested")])).toBe(0);
  });

  it("uses stable ordering when no ranking signal is present", () => {
    const stories = [
      article("b", "Статья без даты", "general"),
      article("a", "Ещё одна статья", "general"),
    ];
    const result = rankNews({ news: stories, interests: [], feedback: [], now: 0 });
    expect(result.map(({ id }) => id)).toEqual(["a", "b"]);
  });
});
