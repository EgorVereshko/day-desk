import { NEWS_INTEREST_RULES } from "../config/newsInterestRules.js";
import { INTEREST_CATEGORIES, type InterestCategory } from "../types/profile.js";
import type {
  NewsFeedback,
  NewsFeedbackSignal,
  NewsItem,
  PersonalizedNewsItem,
} from "../types/news.js";

type RecommendationOptions = {
  news: readonly NewsItem[];
  interests: readonly InterestCategory[];
  feedback: readonly NewsFeedbackSignal[];
  now?: number;
};

function matchesKeyword(text: string, keyword: string): boolean {
  if (/^[a-z0-9]+$/i.test(keyword)) {
    return new RegExp(`(^|[^a-z0-9])${keyword}([^a-z0-9]|$)`, "i").test(text);
  }
  return text.includes(keyword);
}

export function classifyNewsTopics(
  news: Pick<NewsItem, "title" | "description" | "category">,
): InterestCategory[] {
  const text = `${news.title} ${news.description ?? ""}`.normalize("NFKC").toLocaleLowerCase("ru-RU");
  return INTEREST_CATEGORIES.filter((interest) => {
    const rule = NEWS_INTEREST_RULES[interest];
    return (
      rule.categories.includes(news.category) ||
      rule.keywords.some((keyword) => matchesKeyword(text, keyword))
    );
  });
}

function getFreshnessScore(publishedAt: string | null, now: number): number {
  if (!publishedAt) {
    return 0;
  }
  const ageHours = Math.max(0, (now - Date.parse(publishedAt)) / 3_600_000);
  if (ageHours <= 6) {
    return 1.2;
  }
  if (ageHours <= 24) {
    return 0.8;
  }
  if (ageHours <= 72) {
    return 0.3;
  }
  return 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getFeedbackInfluence(
  news: NewsItem,
  topics: readonly InterestCategory[],
  feedback: readonly NewsFeedbackSignal[],
): { score: number; positive: boolean; negative: boolean } {
  let positiveWeight = 0;
  let negativeWeight = 0;

  for (const rating of feedback) {
    if (rating.newsId === news.id) {
      continue;
    }

    const sharedTopics = topics.filter((topic) => rating.topics.includes(topic)).length;
    const sameCategory = rating.category === news.category;
    if (!sameCategory && sharedTopics === 0) {
      continue;
    }

    const similarity = clamp(
      (sameCategory ? 0.35 : 0) + sharedTopics * 0.65 / Math.max(1, topics.length),
      0,
      1,
    );
    if (rating.feedback === "interested") {
      positiveWeight += similarity;
    } else {
      negativeWeight += similarity;
    }
  }

  const score = clamp((positiveWeight - negativeWeight) * 0.35, -1.4, 1.4);
  return {
    score,
    positive: positiveWeight > 0,
    negative: negativeWeight > 0,
  };
}

export function rankNews({
  news,
  interests,
  feedback,
  now = Date.now(),
}: RecommendationOptions): PersonalizedNewsItem[] {
  const ranked = news.map((item) => {
    const topics = classifyNewsTopics(item);
    const matchedInterests = interests.filter((interest) => topics.includes(interest));
    const interestScore = Math.min(6, matchedInterests.length * 2);
    const feedbackInfluence = getFeedbackInfluence(item, topics, feedback);
    const freshnessScore = getFreshnessScore(item.publishedAt, now);
    const recommendationReasons = [
      ...matchedInterests.map((interest) => `Совпадает с интересом «${interest}».`),
      ...(feedbackInfluence.positive
        ? ["Пользователь положительно оценивал похожие новости."]
        : []),
      ...(feedbackInfluence.negative
        ? ["Похожие публикации получали отрицательные оценки."]
        : []),
      ...(freshnessScore > 0 ? ["Новость свежая."] : []),
    ];

    return {
      ...item,
      topics,
      feedback: "neutral" as NewsFeedback,
      recommendationReasons,
      score: interestScore + feedbackInfluence.score + freshnessScore,
    };
  });

  ranked.sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }
    const leftDate = left.publishedAt ? Date.parse(left.publishedAt) : 0;
    const rightDate = right.publishedAt ? Date.parse(right.publishedAt) : 0;
    return rightDate - leftDate || left.id.localeCompare(right.id);
  });

  return ranked.map(({ score, ...item }) => {
    if (!Number.isFinite(score)) {
      throw new Error("News recommendation score is not finite.");
    }
    return item;
  });
}

export function calculateFeedbackScore(
  news: NewsItem,
  feedback: readonly NewsFeedbackSignal[],
): number {
  const topics = classifyNewsTopics(news);
  return getFeedbackInfluence(news, topics, feedback).score;
}

export function withNewsFeedback(
  news: readonly PersonalizedNewsItem[],
  feedback: ReadonlyMap<string, NewsFeedback>,
): PersonalizedNewsItem[] {
  return news.map((item) => ({
    ...item,
    feedback: feedback.get(item.id) ?? "neutral",
  }));
}
