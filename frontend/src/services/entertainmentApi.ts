import type {
  DiceRoll,
  HistoryPage,
  TarotCardData,
  TarotDraw,
} from "../types/entertainment";

const suits = new Set(["Жезлы", "Кубки", "Мечи", "Пентакли"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isTarotCard(value: unknown): value is TarotCardData {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    (value.arcana === "major" || value.arcana === "minor") &&
    typeof value.number === "number" &&
    Number.isInteger(value.number) &&
    typeof value.numberLabel === "string" &&
    (value.suit === null || (typeof value.suit === "string" && suits.has(value.suit))) &&
    typeof value.symbol === "string" &&
    typeof value.description === "string" &&
    typeof value.meaning === "string" &&
    typeof value.reflection === "string"
  );
}

function isTarotDraw(value: unknown): value is TarotDraw {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.requestId === "string" &&
    typeof value.createdAt === "string" &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    isTarotCard(value.card)
  );
}

function isDiceRoll(value: unknown): value is DiceRoll {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    Number.isInteger(value.id) &&
    typeof value.requestId === "string" &&
    typeof value.createdAt === "string" &&
    Number.isFinite(Date.parse(value.createdAt)) &&
    typeof value.result === "number" &&
    Number.isInteger(value.result) &&
    value.result >= 1 &&
    value.result <= 6
  );
}

function parseHistoryPage<T>(
  value: unknown,
  isItem: (item: unknown) => item is T,
): HistoryPage<T> {
  if (
    !isRecord(value) ||
    !Array.isArray(value.history) ||
    !value.history.every(isItem) ||
    typeof value.hasMore !== "boolean" ||
    typeof value.nextOffset !== "number" ||
    !Number.isSafeInteger(value.nextOffset) ||
    value.nextOffset < 0
  ) {
    throw new Error("Сервер вернул некорректный формат истории.");
  }
  return {
    history: value.history,
    hasMore: value.hasMore,
    nextOffset: value.nextOffset,
  };
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path, init);
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new Error("Не удалось подключиться к серверу. Попробуй ещё раз.", {
      cause: error,
    });
  }

  if (response.status === 204) {
    return null;
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error: unknown) {
    throw new Error("Сервер вернул некорректный ответ.", { cause: error });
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

function createRequestOptions(): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ requestId: crypto.randomUUID() }),
  };
}

export async function drawTarotCard(): Promise<TarotDraw> {
  const payload = await request("/api/tarot/draw", createRequestOptions());
  if (!isRecord(payload) || !isTarotDraw(payload.draw)) {
    throw new Error("Сервер вернул некорректный результат карты.");
  }
  return payload.draw;
}

export async function getTarotHistory(
  offset: number,
  signal?: AbortSignal,
): Promise<HistoryPage<TarotDraw>> {
  const params = new URLSearchParams({ limit: "10", offset: String(offset) });
  const payload = await request(`/api/tarot/history?${params.toString()}`, { signal });
  return parseHistoryPage(payload, isTarotDraw);
}

export async function clearTarotHistory(): Promise<void> {
  await request("/api/tarot/history", { method: "DELETE" });
}

export async function rollDice(): Promise<DiceRoll> {
  const payload = await request("/api/dice/roll", createRequestOptions());
  if (!isRecord(payload) || !isDiceRoll(payload.roll)) {
    throw new Error("Сервер вернул некорректный результат кубика.");
  }
  return payload.roll;
}

export async function getDiceHistory(
  offset: number,
  signal?: AbortSignal,
): Promise<HistoryPage<DiceRoll>> {
  const params = new URLSearchParams({ limit: "10", offset: String(offset) });
  const payload = await request(`/api/dice/history?${params.toString()}`, { signal });
  return parseHistoryPage(payload, isDiceRoll);
}

export async function clearDiceHistory(): Promise<void> {
  await request("/api/dice/history", { method: "DELETE" });
}
