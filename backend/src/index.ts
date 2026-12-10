import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { createApiRateLimiter } from "./middleware/apiRateLimit.js";
import { registerHabitRoutes } from "./routes/habits.js";
import { registerDailyContentRoutes } from "./routes/dailyContent.js";
import { registerDiceRoutes } from "./routes/dice.js";
import { registerNewsRoutes } from "./routes/news.js";
import { registerTarotRoutes } from "./routes/tarot.js";
import { registerWeatherRoutes } from "./routes/weather.js";
import { ensureEntertainmentSchema } from "./db/entertainmentSchema.js";
import { ensureWeatherSchema } from "./db/weatherSchema.js";
import { createEntertainmentService } from "./services/entertainmentService.js";
import { createWeatherService } from "./services/weatherService.js";
import { ensureNewsFeedbackSchema } from "./db/newsFeedbackSchema.js";
import type { Profile, ProfileRow } from "./types/profile.js";
import {
  parseStoredInterests,
  validateProfileInput,
} from "./utils/profileValidation.js";

const backendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const runtimeConfigSchema = z.object({
  port: z.coerce.number().int().min(1).max(65535).default(3000),
  host: z.string().trim().min(1).default("127.0.0.1"),
  databasePath: z.string().trim().min(1).optional(),
});
const runtimeConfig = runtimeConfigSchema.parse({
  port: process.env.PORT,
  host: process.env.HOST,
  databasePath: process.env.DATABASE_PATH,
});
const databasePath = runtimeConfig.databasePath
  ? isAbsolute(runtimeConfig.databasePath)
    ? runtimeConfig.databasePath
    : resolve(backendDirectory, runtimeConfig.databasePath)
  : resolve(backendDirectory, "data", "app.sqlite");

mkdirSync(dirname(databasePath), { recursive: true });

const database = new Database(databasePath);
database.pragma("foreign_keys = ON");
database.pragma("journal_mode = WAL");
database.pragma("busy_timeout = 5000");
database.exec(`
  CREATE TABLE IF NOT EXISTS app_metadata (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )
`);
database.exec(`
  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL,
    birth_date TEXT NOT NULL,
    interests TEXT NOT NULL
  )
`);
database.exec(`
  CREATE TABLE IF NOT EXISTS habits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);
database.exec(`
  CREATE TABLE IF NOT EXISTS habit_completions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    habit_id INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
    completion_date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (habit_id, completion_date)
  )
`);
database.exec(`
  CREATE INDEX IF NOT EXISTS idx_habit_completions_date
  ON habit_completions (completion_date)
`);
ensureNewsFeedbackSchema(database);
ensureEntertainmentSchema(database);
ensureWeatherSchema(database);
database.prepare("SELECT 1").get();

const app = express();
app.disable("x-powered-by");
app.use((_request, response, next) => {
  response.set({
    "Content-Security-Policy": [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "img-src 'self' https:",
      "style-src 'self' 'unsafe-inline'",
      "script-src 'self'",
      "connect-src 'self'",
    ].join("; "),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  });
  next();
});
app.use("/api", (_request, response, next) => {
  response.set("Cache-Control", "no-store");
  next();
});
app.use("/api", createApiRateLimiter());
app.use(express.json({ limit: "10kb" }));

const findProfile = database.prepare(
  "SELECT id, name, birth_date, interests FROM profile WHERE id = 1",
);
const saveProfile = database.prepare(`
  INSERT INTO profile (id, name, birth_date, interests)
  VALUES (1, @name, @birthDate, @interests)
  ON CONFLICT(id) DO UPDATE SET
    name = excluded.name,
    birth_date = excluded.birth_date,
    interests = excluded.interests
`);

function toProfile(row: ProfileRow): Profile {
  return {
    id: row.id,
    name: row.name,
    birthDate: row.birth_date,
    interests: parseStoredInterests(row.interests),
  };
}

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.get("/api/profile", (_request, response) => {
  const row = findProfile.get() as ProfileRow | undefined;
  response.json({ profile: row ? toProfile(row) : null });
});

app.put("/api/profile", (request, response) => {
  const validation = validateProfileInput(request.body as unknown);
  if (!validation.success) {
    response.status(400).json({ error: validation.error });
    return;
  }

  saveProfile.run({
    name: validation.profile.name,
    birthDate: validation.profile.birthDate,
    interests: JSON.stringify(validation.profile.interests),
  });

  const row = findProfile.get() as ProfileRow | undefined;
  if (!row) {
    response.status(500).json({ error: "Не удалось получить сохранённый профиль." });
    return;
  }

  response.json({ profile: toProfile(row) });
});

registerHabitRoutes(app, database);
registerDailyContentRoutes(app, database);
const entertainmentService = createEntertainmentService(database);
registerTarotRoutes(app, entertainmentService);
registerDiceRoutes(app, entertainmentService);
registerWeatherRoutes(app, database, createWeatherService());
registerNewsRoutes(app, database);

app.use("/api", (_request, response) => {
  response.status(404).json({ error: "Маршрут API не найден." });
});

const frontendDirectory = resolve(backendDirectory, "..", "frontend", "dist");
app.use(express.static(frontendDirectory, {
  index: false,
  maxAge: "1y",
  immutable: true,
}));
app.use((request, response, next) => {
  if ((request.method !== "GET" && request.method !== "HEAD") || request.path.startsWith("/api")) {
    next();
    return;
  }
  response.set("Cache-Control", "no-cache");
  response.sendFile(resolve(frontendDirectory, "index.html"), (error) => {
    if (error) next(error);
  });
});
app.use((
  error: unknown,
  _request: Request,
  response: Response,
  next: NextFunction,
) => {
  if (response.headersSent) {
    next(error);
    return;
  }

  const errorType =
    typeof error === "object" && error !== null && "type" in error
      ? error.type
      : undefined;
  const errorMessage = error instanceof Error ? error.message : "Unknown request error.";
  console.error("Unhandled request error.", errorMessage);
  if (errorType === "entity.too.large") {
    response.status(413).json({ error: "Размер запроса слишком большой." });
    return;
  }
  if (errorType === "entity.parse.failed") {
    response.status(400).json({ error: "Некорректный формат запроса." });
    return;
  }
  response.status(500).json({ error: "Внутренняя ошибка сервера." });
});

app.listen(runtimeConfig.port, runtimeConfig.host, () => {
  console.log(`API listening on http://${runtimeConfig.host}:${runtimeConfig.port}`);
});
