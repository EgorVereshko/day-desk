import Database from "better-sqlite3";
import type { Express, Response } from "express";
import { z } from "zod";
import type {
  Habit,
  HabitCompletion,
  HabitCompletionRow,
  HabitHistory,
  HabitInput,
  HabitRow,
} from "../types/habits.js";
import {
  isValidDateKey,
  isValidHabitId,
  validateHabitInput,
} from "../utils/habitValidation.js";

type SqliteDatabase = InstanceType<typeof Database>;
const historyPeriodSchema = z.enum(["7", "30", "all"]);

function toHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toCompletion(row: HabitCompletionRow): HabitCompletion {
  return {
    id: row.id,
    habitId: row.habit_id,
    completionDate: row.completion_date,
    createdAt: row.created_at,
  };
}

function getTodayDateKey(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${today.getFullYear()}-${month}-${day}`;
}

function dateNumber(value: string): number {
  const [year, month, day] = value.split("-").map(Number);
  return Date.UTC(year, month - 1, day) / 86_400_000;
}

function dateKeyFromNumber(value: number): string {
  return new Date(value * 86_400_000).toISOString().slice(0, 10);
}

function getLocalDateKey(timestamp: string): string {
  const date = new Date(`${timestamp.replace(" ", "T")}Z`);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function sendMissingHabit(response: Response): void {
  response.status(404).json({ error: "Привычка не найдена." });
}

function readHabit(database: SqliteDatabase, id: number): HabitRow | undefined {
  return database
    .prepare("SELECT id, title, description, created_at, updated_at FROM habits WHERE id = ?")
    .get(id) as HabitRow | undefined;
}

function readCompletion(
  database: SqliteDatabase,
  habitId: number,
  date: string,
): HabitCompletionRow | undefined {
  return database
    .prepare(`
      SELECT id, habit_id, completion_date, created_at
      FROM habit_completions
      WHERE habit_id = ? AND completion_date = ?
    `)
    .get(habitId, date) as HabitCompletionRow | undefined;
}

function registerHabitRoutes(app: Express, database: SqliteDatabase): void {
  app.get("/api/habits/completions", (request, response) => {
    const date = request.query.date;
    if (!isValidDateKey(date)) {
      response.status(400).json({ error: "Укажи корректную дату в формате YYYY-MM-DD." });
      return;
    }

    const rows = database
      .prepare(`
        SELECT id, habit_id, completion_date, created_at
        FROM habit_completions
        WHERE completion_date = ?
        ORDER BY habit_id
      `)
      .all(date) as HabitCompletionRow[];
    response.json({ date, completions: rows.map(toCompletion) });
  });

  app.get("/api/habits", (_request, response) => {
    const rows = database
      .prepare(`
        SELECT id, title, description, created_at, updated_at
        FROM habits
        ORDER BY created_at, id
      `)
      .all() as HabitRow[];
    response.json({ habits: rows.map(toHabit) });
  });

  app.post("/api/habits", (request, response) => {
    const validation = validateHabitInput(request.body as unknown);
    if (!validation.success) {
      response.status(400).json({ error: validation.error });
      return;
    }

    const result = database
      .prepare("INSERT INTO habits (title, description) VALUES (@title, @description)")
      .run(validation.input as HabitInput);
    const row = readHabit(database, Number(result.lastInsertRowid));
    if (!row) {
      response.status(500).json({ error: "Не удалось получить созданную привычку." });
      return;
    }

    response.status(201).json({ habit: toHabit(row) });
  });

  app.put("/api/habits/:id", (request, response) => {
    if (!isValidHabitId(request.params.id)) {
      response.status(400).json({ error: "Некорректный идентификатор привычки." });
      return;
    }

    const validation = validateHabitInput(request.body as unknown);
    if (!validation.success) {
      response.status(400).json({ error: validation.error });
      return;
    }

    const id = Number(request.params.id);
    const result = database
      .prepare(`
        UPDATE habits
        SET title = @title, description = @description, updated_at = CURRENT_TIMESTAMP
        WHERE id = @id
      `)
      .run({ ...validation.input, id });
    if (result.changes === 0) {
      sendMissingHabit(response);
      return;
    }

    const row = readHabit(database, id);
    if (!row) {
      response.status(500).json({ error: "Не удалось получить обновлённую привычку." });
      return;
    }
    response.json({ habit: toHabit(row) });
  });

  app.delete("/api/habits/:id", (request, response) => {
    if (!isValidHabitId(request.params.id)) {
      response.status(400).json({ error: "Некорректный идентификатор привычки." });
      return;
    }

    const result = database
      .prepare("DELETE FROM habits WHERE id = ?")
      .run(Number(request.params.id));
    if (result.changes === 0) {
      sendMissingHabit(response);
      return;
    }
    response.status(204).end();
  });

  app.post("/api/habits/:id/completions", (request, response) => {
    if (!isValidHabitId(request.params.id)) {
      response.status(400).json({ error: "Некорректный идентификатор привычки." });
      return;
    }

    const body = request.body as unknown;
    const date =
      typeof body === "object" && body !== null && !Array.isArray(body)
        ? (body as Record<string, unknown>).date
        : undefined;
    if (!isValidDateKey(date)) {
      response.status(400).json({ error: "Укажи корректную дату в формате YYYY-MM-DD." });
      return;
    }

    const habitId = Number(request.params.id);
    if (!readHabit(database, habitId)) {
      sendMissingHabit(response);
      return;
    }

    const result = database
      .prepare(`
        INSERT INTO habit_completions (habit_id, completion_date)
        VALUES (?, ?)
        ON CONFLICT(habit_id, completion_date) DO NOTHING
      `)
      .run(habitId, date);
    const row = readCompletion(database, habitId, date);
    if (!row) {
      response.status(500).json({ error: "Не удалось сохранить отметку выполнения." });
      return;
    }
    response.status(result.changes > 0 ? 201 : 200).json({ completion: toCompletion(row) });
  });

  app.delete("/api/habits/:id/completions/:date", (request, response) => {
    if (!isValidHabitId(request.params.id)) {
      response.status(400).json({ error: "Некорректный идентификатор привычки." });
      return;
    }
    if (!isValidDateKey(request.params.date)) {
      response.status(400).json({ error: "Укажи корректную дату в формате YYYY-MM-DD." });
      return;
    }

    const habitId = Number(request.params.id);
    if (!readHabit(database, habitId)) {
      sendMissingHabit(response);
      return;
    }
    database
      .prepare("DELETE FROM habit_completions WHERE habit_id = ? AND completion_date = ?")
      .run(habitId, request.params.date);
    response.status(204).end();
  });

  app.get("/api/habits/:id/history", (request, response) => {
    if (!isValidHabitId(request.params.id)) {
      response.status(400).json({ error: "Некорректный идентификатор привычки." });
      return;
    }

    const rawPeriod = request.query.period;
    const period = rawPeriod === undefined ? "7" : historyPeriodSchema.safeParse(rawPeriod);
    if (typeof period !== "string" && !period.success) {
      response.status(400).json({ error: "Период должен быть 7, 30 или all." });
      return;
    }
    const selectedPeriod = typeof period === "string" ? period : period.data;

    const habitId = Number(request.params.id);
    const habit = readHabit(database, habitId);
    if (!habit) {
      sendMissingHabit(response);
      return;
    }

    const today = getTodayDateKey();
    const createdDate = getLocalDateKey(habit.created_at);
    const daysSinceCreation = Math.max(0, dateNumber(today) - dateNumber(createdDate) + 1);
    const selectedPeriodDays = selectedPeriod === "all" ? null : Number(selectedPeriod);
    const periodStart = selectedPeriodDays === null
      ? createdDate
      : dateKeyFromNumber(dateNumber(today) - selectedPeriodDays + 1);
    const eligibleStart = periodStart > createdDate ? periodStart : createdDate;
    const eligibleDays = Math.max(0, dateNumber(today) - dateNumber(eligibleStart) + 1);
    const rows = database
      .prepare(`
        SELECT completion_date
        FROM habit_completions
        WHERE habit_id = ? AND completion_date <= ?
        ORDER BY completion_date DESC
      `)
      .all(habitId, today) as Array<{ completion_date: string }>;
    const completedDays = rows.length;
    const completedInPeriod = rows.filter(
      ({ completion_date }) => completion_date >= eligibleStart,
    ).length;
    const history: HabitHistory = {
      habitId,
      period: selectedPeriod,
      completedDays,
      completedInPeriod,
      daysSinceCreation,
      eligibleDays,
      completionPercentage: eligibleDays > 0
        ? Math.round((completedInPeriod / eligibleDays) * 100)
        : 0,
      recentCompletions: rows.slice(0, 5).map(({ completion_date }) => completion_date),
    };

    response.json({ history });
  });
}

export { registerHabitRoutes };
