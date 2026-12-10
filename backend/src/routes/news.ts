import type { Express, Request, Response } from "express";
import { newsService, RefreshCooldownError } from "../services/newsService.js";

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 60;

function parseLimit(value: unknown): number | null {
  if (value === undefined) {
    return DEFAULT_LIMIT;
  }
  if (
    typeof value !== "string" ||
    !/^[1-9]\d*$/.test(value) ||
    !Number.isSafeInteger(Number(value))
  ) {
    return null;
  }
  return Math.min(Number(value), MAX_LIMIT);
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
  response.status(500).json({ error: "Не удалось получить новости. Попробуй ещё раз." });
}

function registerNewsRoutes(app: Express): void {
  app.get("/api/news/sources", (_request, response) => {
    response.json({ sources: newsService.getSourceStatuses() });
  });

  app.get("/api/news", async (request, response) => {
    const limit = parseLimit(request.query.limit);
    if (limit === null) {
      response.status(400).json({ error: "Параметр limit должен быть положительным целым числом." });
      return;
    }

    try {
      response.json(await newsService.getNews(limit));
    } catch (error: unknown) {
      sendNewsError(response, error);
    }
  });

  app.post("/api/news/refresh", async (_request: Request, response: Response) => {
    try {
      const payload = await newsService.forceRefresh();
      response.json({ ...payload, news: payload.news.slice(0, DEFAULT_LIMIT) });
    } catch (error: unknown) {
      sendNewsError(response, error);
    }
  });
}

export { registerNewsRoutes };
