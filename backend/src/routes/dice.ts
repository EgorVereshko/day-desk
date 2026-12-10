import type { Express, Response } from "express";
import type { EntertainmentService } from "../services/entertainmentService.js";
import {
  actionRequestSchema,
  parseHistoryPage,
} from "../utils/historyRequestValidation.js";

function sendError(response: Response, error: unknown): void {
  console.error("Dice API request failed.", error);
  response.status(500).json({ error: "Не удалось выполнить бросок кубика." });
}

export function registerDiceRoutes(
  app: Express,
  entertainment: EntertainmentService,
): void {
  app.post("/api/dice/roll", (request, response) => {
    const body = actionRequestSchema.safeParse(request.body);
    if (!body.success) {
      response.status(400).json({ error: "Передан некорректный идентификатор запроса." });
      return;
    }

    try {
      const result = entertainment.rollDice(body.data.requestId);
      response.status(result.created ? 201 : 200).json({ roll: result.roll });
    } catch (error: unknown) {
      sendError(response, error);
    }
  });

  app.get("/api/dice/history", (request, response) => {
    const page = parseHistoryPage(request.query.limit, request.query.offset);
    if (!page) {
      response.status(400).json({ error: "Укажи корректные параметры истории." });
      return;
    }
    try {
      response.json(entertainment.getDiceHistory(page.limit, page.offset));
    } catch (error: unknown) {
      sendError(response, error);
    }
  });

  app.delete("/api/dice/history", (_request, response) => {
    try {
      entertainment.clearDiceHistory();
      response.status(204).end();
    } catch (error: unknown) {
      sendError(response, error);
    }
  });
}
