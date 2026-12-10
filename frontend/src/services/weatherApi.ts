import type { WeatherCity, WeatherSnapshot } from "../types/weather";

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(path, init);
  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new Error("Сервер вернул некорректный ответ.");
  }
  if (!response.ok) {
    const message = isRecord(payload) && typeof payload.error === "string"
      ? payload.error
      : "Не удалось выполнить запрос к серверу.";
    throw new Error(message);
  }
  return payload;
}

function parseCity(value: unknown): WeatherCity {
  if (
    !isRecord(value) ||
    typeof value.id !== "number" ||
    !Number.isInteger(value.id) ||
    typeof value.name !== "string" ||
    !isNullableString(value.admin1) ||
    typeof value.country !== "string" ||
    !isNullableString(value.countryCode) ||
    typeof value.latitude !== "number" ||
    !Number.isFinite(value.latitude) ||
    typeof value.longitude !== "number" ||
    !Number.isFinite(value.longitude) ||
    !isNullableString(value.timezone)
  ) {
    throw new Error("Сервер вернул некорректные данные о городе.");
  }
  return {
    id: value.id,
    name: value.name,
    admin1: value.admin1,
    country: value.country,
    countryCode: value.countryCode,
    latitude: value.latitude,
    longitude: value.longitude,
    timezone: value.timezone,
  };
}

function parseWeather(value: unknown): WeatherSnapshot {
  if (!isRecord(value) || !isRecord(value.current)) {
    throw new Error("Сервер вернул некорректный прогноз погоды.");
  }
  const current = value.current;
  if (
    typeof current.temperature !== "number" ||
    typeof current.apparentTemperature !== "number" ||
    typeof current.relativeHumidity !== "number" ||
    typeof current.weatherCode !== "number" ||
    typeof current.windSpeed !== "number" ||
    typeof current.isDay !== "boolean" ||
    typeof value.updatedAt !== "string" ||
    typeof value.stale !== "boolean"
  ) {
    throw new Error("Сервер вернул неполные данные о погоде.");
  }
  return {
    current: {
      temperature: current.temperature,
      apparentTemperature: current.apparentTemperature,
      relativeHumidity: current.relativeHumidity,
      weatherCode: current.weatherCode,
      windSpeed: current.windSpeed,
      isDay: current.isDay,
    },
    updatedAt: value.updatedAt,
    stale: value.stale,
  };
}

export async function searchWeatherCities(
  query: string,
  signal?: AbortSignal,
): Promise<WeatherCity[]> {
  const payload = await request(
    `/api/weather/cities?q=${encodeURIComponent(query)}`,
    { signal },
  );
  if (!isRecord(payload) || !Array.isArray(payload.cities)) {
    throw new Error("Сервер вернул некорректные результаты поиска.");
  }
  return payload.cities.map(parseCity);
}

export async function getWeatherSettings(): Promise<WeatherCity | null> {
  const payload = await request("/api/weather/settings");
  if (!isRecord(payload) || !("city" in payload)) {
    throw new Error("Сервер вернул некорректные настройки города.");
  }
  return payload.city === null ? null : parseCity(payload.city);
}

export async function saveWeatherCity(
  city: WeatherCity,
): Promise<WeatherCity> {
  const payload = await request("/api/weather/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(city),
  });
  if (!isRecord(payload) || !("city" in payload)) {
    throw new Error("Сервер не подтвердил сохранение города.");
  }
  return parseCity(payload.city);
}

export async function getCurrentWeather(
  signal?: AbortSignal,
): Promise<WeatherSnapshot> {
  const payload = await request("/api/weather", { signal });
  if (!isRecord(payload) || !("weather" in payload)) {
    throw new Error("Сервер вернул некорректный прогноз погоды.");
  }
  return parseWeather(payload.weather);
}

export async function refreshCurrentWeather(
  signal?: AbortSignal,
): Promise<WeatherSnapshot> {
  const payload = await request("/api/weather/refresh", {
    method: "POST",
    signal,
  });
  if (!isRecord(payload) || !("weather" in payload)) {
    throw new Error("Сервер вернул некорректный прогноз погоды.");
  }
  return parseWeather(payload.weather);
}
