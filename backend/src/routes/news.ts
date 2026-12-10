import Database from "better-sqlite3";
import type { Express, Request, Response } from "express";
import { z } from "zod";
import { newsService, RefreshCooldownError } from "../services/newsService.js";
import { createNewsFeedbackService } from "../services/newsFeedbackService.js";
import {
  classifyNewsTopics,
  rankNews,
  withNewsFeedback,
} from "../services/newsRecommendationService.js";
import { createNewsId, normalizeNewsUrl } from "../utils/newsIdentity.js";
import type { NewsPayload } from "../types/news.js";

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 60;
const newsCategories = [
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
const feedbackValues = ["interested", "not_interested", "neutral"] as const;

const categorySchema = z.enum(newsCategories);
const feedbackSchema = z.enum(feedbackValues);
const newsLimitSchema = z.string()
  .regex(/^[1-9]\d*$/)
  .refine((value) => Number.isSafeInteger(Number(value)));
const feedbackRequestSchema = z.object({
  feedback: feedbackSchema,
  category: categorySchema,
  url: z.string().url(),
  title: z.string().trim().min(1).max(220),
  description: z.string().max(360).nullable(),
}).strict();
const newsIdSchema = z.string().regex(/^[a-f0-9]{64}$/);

type SqliteDatabase = InstanceType<typeof Database>;
type NewsProvider = Pick<
  typeof newsService,
  "getNews" | "forceRefresh" | "getSourceStatuses"
>;

function parseLimit(value: unknown): number | null {
  if (value === undefined) {
    return DEFAULT_LIMIT;
  }
  const parsed = newsLimitSchema.safeParse(value);
  if (!parsed.success) {
    return null;
  }
  return Math.min(Number(parsed.data), MAX_LIMIT);
}

function sendNewsError(response: Response, error: unknown): void {
  if (error instanceof RefreshCooldownError) {
    response
      .set("Retry-After", String(error.retryAfterSeconds))
      .status(429)
      .json({ error: error.message, retryAfterSeconds: error.retryAfterSeconds });
    return;
  }

  console.error("News API request failed.", error);
  response.status(500).json({ error: "Не удалось выполнить запрос к новостям." });
}

function registerNewsRoutes(
  app: Express,
  database: SqliteDatabase,
  provider: NewsProvider = newsService,
): void {
  const feedbackStore = createNewsFeedbackService(database);

  function personalize(payload: NewsPayload, limit: number) {
    const state = feedbackStore.getState();
    const rankedNews = rankNews({
      news: payload.news,
      interests: state.interests,
      feedback: state.feedback,
    });

    return {
      ...payload,
      news: withNewsFeedback(rankedNews, state.feedbackByNewsId).slice(0, limit),
      preferences: state.preferences,
    };
  }

  app.get("/api/news/sources", (_request, response) => {
    response.json({ sources: provider.getSourceStatuses() });
  });

  app.get("/api/news", async (request, response) => {
    const limit = parseLimit(request.query.limit);
    if (limit === null) {
      response.status(400).json({ error: "Параметр limit должен быть положительным целым числом." });
      return;
    }

    try {
      const payload = await provider.getNews(MAX_LIMIT);
      response.json(personalize(payload, limit));
    } catch (error: unknown) {
      sendNewsError(response, error);
    }
  });

  app.post("/api/news/refresh", async (_request: Request, response: Response) => {
    try {
      const payload = await provider.forceRefresh();
      response.json(personalize(payload, DEFAULT_LIMIT));
    } catch (error: unknown) {
      sendNewsError(response, error);
    }
  });

  app.get("/api/news/feedback", (_request, response) => {
    try {
      response.json({ feedback: feedbackStore.list() });
    } catch (error: unknown) {
      sendNewsError(response, error);
    }
  });

  app.get("/api/news/preferences", (_request, response) => {
    try {
      response.json({ preferences: feedbackStore.getState().preferences });
    } catch (error: unknown) {
      sendNewsError(response, error);
    }
  });

  app.post("/api/news/:id/feedback", (request, response) => {
    const id = newsIdSchema.safeParse(request.params.id);
    const body = feedbackRequestSchema.safeParse(request.body);
    if (!id.success || !body.success) {
      response.status(400).json({ error: "Переданы некорректные данные оценки новости." });
      return;
    }

    const normalizedUrl = normalizeNewsUrl(body.data.url, body.data.url);
    if (!normalizedUrl || createNewsId(normalizedUrl) !== id.data) {
      response.status(400).json({ error: "Идентификатор новости не совпадает с её ссылкой." });
      return;
    }

    try {
      const article = {
        title: body.data.title,
        description: body.data.description,
        category: body.data.category,
      };
      const result = feedbackStore.setFeedback({
        newsId: id.data,
        feedback: body.data.feedback,
        category: body.data.category,
        topics: classifyNewsTopics(article),
      });
      response.json(result);
    } catch (error: unknown) {
      sendNewsError(response, error);
    }
  });

  app.post("/api/news/reset-personalization", (_request, response) => {
    try {
      response.json({ preferences: feedbackStore.reset() });
    } catch (error: unknown) {
      sendNewsError(response, error);
    }
  });
}

export { registerNewsRoutes };
