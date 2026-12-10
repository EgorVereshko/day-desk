import type { Express, Response } from "express";
import type { EntertainmentService } from "../services/entertainmentService.js";
import {
  actionRequestSchema,
  parseHistoryPage,
} from "../utils/historyRequestValidation.js";

function sendError(response: Response, error: unknown): void {
  console.error("Tarot API request failed.", error);
  response.status(500).json({ error: "Не удалось выполнить действие с картами Таро." });
}

export function registerTarotRoutes(
  app: Express,
  entertainment: EntertainmentService,
): void {
  app.post("/api/tarot/draw", (request, response) => {
    const body = actionRequestSchema.safeParse(request.body);
    if (!body.success) {
      response.status(400).json({ error: "Передан некорректный идентификатор запроса." });
      return;
    }

    try {
      const result = entertainment.drawTarot(body.data.requestId);
      response.status(result.created ? 201 : 200).json({ draw: result.draw });
    } catch (error: unknown) {
      sendError(response, error);
    }
  });

  app.get("/api/tarot/history", (request, response) => {
    const page = parseHistoryPage(request.query.limit, request.query.offset);
    if (!page) {
      response.status(400).json({ error: "Укажи корректные параметры истории." });
      return;
    }
    try {
      response.json(entertainment.getTarotHistory(page.limit, page.offset));
    } catch (error: unknown) {
      sendError(response, error);
    }
  });

  app.delete("/api/tarot/history", (_request, response) => {
    try {
      entertainment.clearTarotHistory();
      response.status(204).end();
    } catch (error: unknown) {
      sendError(response, error);
    }
  });
}
