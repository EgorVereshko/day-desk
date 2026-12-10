import type { DailyAffirmation, Horoscope } from "../types/dailyContent";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

async function request(path: string, signal?: AbortSignal): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path, { signal });
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new Error(
      "Не удалось подключиться к серверу. Попробуй ещё раз.",
      { cause: error },
    );
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Сервер вернул некорректный ответ.");
  }

  if (!response.ok) {
    const message =
      isRecord(payload) && typeof payload.error === "string"
        ? payload.error
        : "Не удалось получить данные на выбранную дату.";
    throw new Error(message);
  }

  return payload;
}

function isHoroscope(value: unknown, date: string): value is Horoscope {
  return (
    isRecord(value) &&
    value.date === date &&
    isRecord(value.sign) &&
    typeof value.sign.name === "string" &&
    typeof value.sign.symbol === "string" &&
    typeof value.mood === "string" &&
    typeof value.workAndStudy === "string" &&
    typeof value.relationships === "string" &&
    typeof value.wellbeing === "string" &&
    typeof value.advice === "string" &&
    typeof value.disclaimer === "string"
  );
}

function isDailyAffirmation(
  value: unknown,
  date: string,
): value is DailyAffirmation {
  return (
    isRecord(value) &&
    value.date === date &&
    typeof value.text === "string" &&
    value.text.trim().length > 0
  );
}

export async function getHoroscope(
  date: string,
  signal?: AbortSignal,
): Promise<Horoscope> {
  const params = new URLSearchParams({ date });
  const payload = await request(`/api/horoscope?${params.toString()}`, signal);
  if (!isRecord(payload) || !isHoroscope(payload.horoscope, date)) {
    throw new Error("Сервер вернул некорректный гороскоп.");
  }
  return payload.horoscope;
}

export async function getDailyAffirmation(
  date: string,
  signal?: AbortSignal,
): Promise<DailyAffirmation> {
  const params = new URLSearchParams({ date });
  const payload = await request(`/api/daily-affirmation?${params.toString()}`, signal);
  if (!isRecord(payload) || !isDailyAffirmation(payload.affirmation, date)) {
    throw new Error("Сервер вернул некорректную установку дня.");
  }
  return payload.affirmation;
}
