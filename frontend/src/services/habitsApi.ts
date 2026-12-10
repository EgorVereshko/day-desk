import type {
  Habit,
  HabitCompletion,
  HabitHistory,
  HabitHistoryPeriod,
  HabitInput,
} from "../types/habits";

const endpoint = "/api/habits";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function request(
  path: string,
  init?: RequestInit,
): Promise<unknown> {
  const response = await fetch(path, init);
  let payload: unknown = null;
  if (response.status !== 204) {
    try {
      payload = await response.json();
    } catch {
      throw new Error("Сервер вернул некорректный ответ.");
    }
  }

  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : "Не удалось выполнить запрос к серверу.";
    throw new Error(message);
  }
  return payload;
}

function parseHabit(value: unknown): Habit {
  if (
    !isRecord(value) ||
    typeof value.id !== "number" ||
    !Number.isInteger(value.id) ||
    typeof value.title !== "string" ||
    typeof value.description !== "string" ||
    typeof value.createdAt !== "string" ||
    typeof value.updatedAt !== "string"
  ) {
    throw new Error("Сервер вернул некорректные данные привычки.");
  }
  return {
    id: value.id,
    title: value.title,
    description: value.description,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  };
}

function parseCompletion(value: unknown): HabitCompletion {
  if (
    !isRecord(value) ||
    typeof value.id !== "number" ||
    !Number.isInteger(value.id) ||
    typeof value.habitId !== "number" ||
    !Number.isInteger(value.habitId) ||
    typeof value.completionDate !== "string" ||
    typeof value.createdAt !== "string"
  ) {
    throw new Error("Сервер вернул некорректные данные выполнения.");
  }
  return {
    id: value.id,
    habitId: value.habitId,
    completionDate: value.completionDate,
    createdAt: value.createdAt,
  };
}

function parseHistory(value: unknown): HabitHistory {
  if (
    !isRecord(value) ||
    typeof value.habitId !== "number" ||
    (value.period !== "7" && value.period !== "30" && value.period !== "all") ||
    typeof value.completedDays !== "number" ||
    typeof value.completedInPeriod !== "number" ||
    typeof value.daysSinceCreation !== "number" ||
    typeof value.eligibleDays !== "number" ||
    typeof value.completionPercentage !== "number" ||
    !Array.isArray(value.recentCompletions) ||
    !value.recentCompletions.every((date) => typeof date === "string")
  ) {
    throw new Error("Сервер вернул некорректные данные истории.");
  }
  return {
    habitId: value.habitId,
    period: value.period,
    completedDays: value.completedDays,
    completedInPeriod: value.completedInPeriod,
    daysSinceCreation: value.daysSinceCreation,
    eligibleDays: value.eligibleDays,
    completionPercentage: value.completionPercentage,
    recentCompletions: value.recentCompletions,
  };
}

function jsonBody(value: unknown): Pick<RequestInit, "headers" | "body"> {
  return {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(value),
  };
}

export async function getHabits(): Promise<Habit[]> {
  const payload = await request(endpoint);
  if (!isRecord(payload) || !Array.isArray(payload.habits)) {
    throw new Error("Сервер вернул некорректный список привычек.");
  }
  return payload.habits.map(parseHabit);
}

export async function getCompletions(date: string): Promise<HabitCompletion[]> {
  const payload = await request(`${endpoint}/completions?date=${encodeURIComponent(date)}`);
  if (
    !isRecord(payload) ||
    payload.date !== date ||
    !Array.isArray(payload.completions)
  ) {
    throw new Error("Сервер вернул некорректные отметки выполнения.");
  }
  return payload.completions.map(parseCompletion);
}

export async function createHabit(input: HabitInput): Promise<Habit> {
  const payload = await request(endpoint, {
    method: "POST",
    ...jsonBody(input),
  });
  if (!isRecord(payload)) {
    throw new Error("Сервер не вернул созданную привычку.");
  }
  return parseHabit(payload.habit);
}

export async function updateHabit(id: number, input: HabitInput): Promise<Habit> {
  const payload = await request(`${endpoint}/${id}`, {
    method: "PUT",
    ...jsonBody(input),
  });
  if (!isRecord(payload)) {
    throw new Error("Сервер не вернул обновлённую привычку.");
  }
  return parseHabit(payload.habit);
}

export async function deleteHabit(id: number): Promise<void> {
  await request(`${endpoint}/${id}`, { method: "DELETE" });
}

export async function markHabitCompleted(
  id: number,
  date: string,
): Promise<HabitCompletion> {
  const payload = await request(`${endpoint}/${id}/completions`, {
    method: "POST",
    ...jsonBody({ date }),
  });
  if (!isRecord(payload)) {
    throw new Error("Сервер не вернул отметку выполнения.");
  }
  return parseCompletion(payload.completion);
}

export async function unmarkHabitCompleted(id: number, date: string): Promise<void> {
  await request(`${endpoint}/${id}/completions/${encodeURIComponent(date)}`, {
    method: "DELETE",
  });
}

export async function getHabitHistory(
  id: number,
  period: HabitHistoryPeriod,
): Promise<HabitHistory> {
  const payload = await request(`${endpoint}/${id}/history?period=${period}`);
  if (!isRecord(payload)) {
    throw new Error("Сервер не вернул историю привычки.");
  }
  return parseHistory(payload.history);
}
