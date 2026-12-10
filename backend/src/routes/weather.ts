import Database from "better-sqlite3";
import type { Express, Response } from "express";
import { z } from "zod";
import type { WeatherCity, WeatherSettingsRow } from "../types/weather.js";
import {
  WeatherProviderError,
  WeatherRefreshCooldownError,
  type WeatherService,
} from "../services/weatherService.js";

type SqliteDatabase = InstanceType<typeof Database>;

function isValidTimeZone(value: string | null): boolean {
  if (value === null) return true;
  try {
    new Intl.DateTimeFormat("ru-RU", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const citySchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1).max(100),
  admin1: z.string().trim().max(100).nullable(),
  country: z.string().trim().min(1).max(100),
  countryCode: z.string().trim().max(3).nullable(),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  timezone: z.string().trim().max(100).nullable().refine(isValidTimeZone),
}).strict();

function toWeatherCity(row: WeatherSettingsRow): WeatherCity {
  return {
    id: row.city_id,
    name: row.name,
    admin1: row.admin1,
    country: row.country,
    countryCode: row.country_code,
    latitude: row.latitude,
    longitude: row.longitude,
    timezone: row.timezone,
  };
}

function sendWeatherError(response: Response, error: unknown): void {
  if (error instanceof WeatherRefreshCooldownError) {
    response
      .set("Retry-After", String(error.retryAfterSeconds))
      .status(429)
      .json({ error: error.message, retryAfterSeconds: error.retryAfterSeconds });
    return;
  }
  if (error instanceof WeatherProviderError) {
    console.warn("Open-Meteo request failed.", error);
    response.status(502).json({
      error: "Сервис погоды временно недоступен. Попробуй обновить прогноз позже.",
    });
    return;
  }
  console.error("Weather API request failed.", error);
  response.status(500).json({ error: "Не удалось обработать запрос погоды." });
}

export function registerWeatherRoutes(
  app: Express,
  database: SqliteDatabase,
  weatherService: WeatherService,
): void {
  const findSettings = database.prepare(`
    SELECT id, city_id, name, admin1, country, country_code, latitude, longitude, timezone, updated_at
    FROM weather_settings WHERE id = 1
  `);
  const saveSettings = database.prepare(`
    INSERT INTO weather_settings (
      id, city_id, name, admin1, country, country_code, latitude, longitude, timezone, updated_at
    )
    VALUES (1, @id, @name, @admin1, @country, @countryCode, @latitude, @longitude, @timezone, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
      city_id = excluded.city_id,
      name = excluded.name,
      admin1 = excluded.admin1,
      country = excluded.country,
      country_code = excluded.country_code,
      latitude = excluded.latitude,
      longitude = excluded.longitude,
      timezone = excluded.timezone,
      updated_at = CURRENT_TIMESTAMP
  `);

  app.get("/api/weather/cities", async (request, response) => {
    const query = z.string().trim().min(2).max(80).safeParse(request.query.q);
    if (!query.success) {
      response.status(400).json({ error: "Введи не менее двух символов для поиска города." });
      return;
    }
    try {
      response.json({ cities: await weatherService.searchCities(query.data) });
    } catch (error: unknown) {
      sendWeatherError(response, error);
    }
  });

  app.get("/api/weather/settings", (_request, response) => {
    try {
      const row = findSettings.get() as WeatherSettingsRow | undefined;
      response.json({ city: row ? toWeatherCity(row) : null });
    } catch (error: unknown) {
      sendWeatherError(response, error);
    }
  });

  app.put("/api/weather/settings", (request, response) => {
    const result = citySchema.safeParse(request.body);
    if (!result.success) {
      response.status(400).json({ error: "Выбери город из результатов поиска." });
      return;
    }
    try {
      saveSettings.run(result.data);
      weatherService.invalidateWeatherCache();
      const row = findSettings.get() as WeatherSettingsRow | undefined;
      if (!row) {
        response.status(500).json({ error: "Не удалось сохранить выбранный город." });
        return;
      }
      response.json({ city: toWeatherCity(row) });
    } catch (error: unknown) {
      sendWeatherError(response, error);
    }
  });

  app.get("/api/weather", async (_request, response) => {
    try {
      const row = findSettings.get() as WeatherSettingsRow | undefined;
      if (!row) {
        response.status(404).json({ error: "Сначала выбери город для прогноза погоды." });
        return;
      }
      response.json({ weather: await weatherService.getCurrentWeather(toWeatherCity(row)) });
    } catch (error: unknown) {
      sendWeatherError(response, error);
    }
  });

  app.post("/api/weather/refresh", async (_request, response) => {
    try {
      const row = findSettings.get() as WeatherSettingsRow | undefined;
      if (!row) {
        response.status(404).json({ error: "Сначала выбери город для прогноза погоды." });
        return;
      }
      response.json({ weather: await weatherService.forceRefresh(toWeatherCity(row)) });
    } catch (error: unknown) {
      sendWeatherError(response, error);
    }
  });
}
