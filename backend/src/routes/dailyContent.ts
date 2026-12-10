import Database from "better-sqlite3";
import type { Express, Response } from "express";
import { createDailyAffirmation, createHoroscope } from "../services/dailyContentService.js";
import type { ProfileRow } from "../types/profile.js";
import { isValidDateKey } from "../utils/habitValidation.js";
import { getZodiacSign } from "../utils/zodiac.js";

type SqliteDatabase = InstanceType<typeof Database>;

function sendServerError(response: Response, error: unknown): void {
  console.error("Daily content API request failed.", error);
  response.status(500).json({ error: "Не удалось загрузить содержимое на выбранную дату." });
}

export function registerDailyContentRoutes(app: Express, database: SqliteDatabase): void {
  const findProfile = database.prepare(
    "SELECT id, name, birth_date, interests FROM profile WHERE id = 1",
  );

  app.get("/api/horoscope", (request, response) => {
    const date = request.query.date;
    if (!isValidDateKey(date)) {
      response.status(400).json({ error: "Укажи корректную дату в формате YYYY-MM-DD." });
      return;
    }

    try {
      const profile = findProfile.get() as ProfileRow | undefined;
      if (!profile || !profile.birth_date) {
        response.status(404).json({
          error: "Заполни профиль и укажи дату рождения, чтобы получить гороскоп.",
        });
        return;
      }

      const sign = getZodiacSign(profile.birth_date);
      if (!sign) {
        response.status(422).json({ error: "В профиле указана некорректная дата рождения." });
        return;
      }

      response.json({ horoscope: createHoroscope(sign, date) });
    } catch (error: unknown) {
      sendServerError(response, error);
    }
  });

  app.get("/api/daily-affirmation", (request, response) => {
    const date = request.query.date;
    if (!isValidDateKey(date)) {
      response.status(400).json({ error: "Укажи корректную дату в формате YYYY-MM-DD." });
      return;
    }

    try {
      response.json({ affirmation: createDailyAffirmation(date) });
    } catch (error: unknown) {
      sendServerError(response, error);
    }
  });
}
