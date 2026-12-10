import { z } from "zod";
import type { WeatherCity, WeatherSnapshot } from "../types/weather.js";

const GEOCODING_TTL_MS = 60 * 60 * 1000;
const WEATHER_TTL_MS = 10 * 60 * 1000;
const MAX_STALE_MS = 24 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8_000;
const MANUAL_REFRESH_COOLDOWN_MS = 60_000;
const MAX_CACHED_SEARCHES = 64;

const geocodingResultSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  country: z.string().trim().min(1),
  admin1: z.string().trim().nullable().optional(),
  country_code: z.string().trim().nullable().optional(),
  timezone: z.string().trim().nullable().optional(),
}).passthrough();

const geocodingResponseSchema = z.object({
  results: z.array(geocodingResultSchema).optional(),
}).passthrough();

const forecastResponseSchema = z.object({
  current: z.object({
    temperature_2m: z.number().finite(),
    apparent_temperature: z.number().finite(),
    relative_humidity_2m: z.number().int().min(0).max(100),
    weather_code: z.number().int().min(0).max(99),
    wind_speed_10m: z.number().finite().min(0),
    is_day: z.number().int().min(0).max(1),
  }).passthrough(),
}).passthrough();

type WeatherServiceOptions = {
  fetcher?: typeof fetch;
  now?: () => number;
  weatherTtlMs?: number;
  geocodingTtlMs?: number;
  maxStaleMs?: number;
  refreshCooldownMs?: number;
  timeoutMs?: number;
};

type WeatherCacheEntry = {
  key: string;
  value: WeatherSnapshot;
  expiresAt: number;
  staleUntil: number;
};

export class WeatherProviderError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "WeatherProviderError";
  }
}

export class WeatherRefreshCooldownError extends Error {
  readonly retryAfterSeconds: number;

  constructor(retryAfterMs: number) {
    super("Погода недавно обновлялась. Попробуй ещё раз немного позже.");
    this.name = "WeatherRefreshCooldownError";
    this.retryAfterSeconds = Math.max(1, Math.ceil(retryAfterMs / 1000));
  }
}

function cityKey(city: WeatherCity): string {
  return `${city.id}:${city.latitude}:${city.longitude}`;
}

export function createWeatherService(options: WeatherServiceOptions = {}) {
  const fetcher = options.fetcher ?? fetch;
  const now = options.now ?? Date.now;
  const weatherTtlMs = options.weatherTtlMs ?? WEATHER_TTL_MS;
  const geocodingTtlMs = options.geocodingTtlMs ?? GEOCODING_TTL_MS;
  const maxStaleMs = options.maxStaleMs ?? MAX_STALE_MS;
  const refreshCooldownMs = options.refreshCooldownMs ?? MANUAL_REFRESH_COOLDOWN_MS;
  const timeoutMs = options.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const searchCache = new Map<string, { expiresAt: number; cities: WeatherCity[] }>();
  const weatherRequests = new Map<string, Promise<WeatherSnapshot>>();
  let weatherCache: WeatherCacheEntry | null = null;
  let cacheGeneration = 0;
  let lastManualRefreshAt: number | null = null;

  async function fetchJson(url: URL): Promise<unknown> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      let response: Response;
      try {
        response = await fetcher(url, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });
      } catch (error: unknown) {
        throw new WeatherProviderError(
          "Не удалось подключиться к сервису погоды.",
          { cause: error },
        );
      }

      if (!response.ok) {
        throw new WeatherProviderError(`Сервис погоды вернул HTTP ${response.status}.`);
      }
      try {
        return await response.json() as unknown;
      } catch (error: unknown) {
        throw new WeatherProviderError(
          "Сервис погоды вернул некорректный ответ.",
          { cause: error },
        );
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  async function searchCities(query: string): Promise<WeatherCity[]> {
    const normalizedQuery = query.trim().replace(/\s+/g, " ").toLocaleLowerCase("ru-RU");
    const cached = searchCache.get(normalizedQuery);
    if (cached && now() < cached.expiresAt) {
      return [...cached.cities];
    }

    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", query.trim());
    url.searchParams.set("count", "8");
    url.searchParams.set("language", "ru");
    url.searchParams.set("format", "json");

    const raw = await fetchJson(url);
    const parsed = geocodingResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new WeatherProviderError("Сервис поиска городов вернул некорректные данные.", {
        cause: parsed.error,
      });
    }

    const cities = (parsed.data.results ?? []).map((city) => ({
      id: city.id,
      name: city.name,
      admin1: city.admin1 ?? null,
      country: city.country,
      countryCode: city.country_code ?? null,
      latitude: city.latitude,
      longitude: city.longitude,
      timezone: city.timezone ?? null,
    }));

    if (searchCache.size >= MAX_CACHED_SEARCHES) {
      const oldestKey = searchCache.keys().next().value;
      if (oldestKey !== undefined) searchCache.delete(oldestKey);
    }
    searchCache.set(normalizedQuery, {
      expiresAt: now() + geocodingTtlMs,
      cities,
    });
    return [...cities];
  }

  function invalidateWeatherCache(): void {
    cacheGeneration += 1;
    weatherCache = null;
    lastManualRefreshAt = null;
  }

  async function fetchCurrentWeather(city: WeatherCity): Promise<WeatherSnapshot> {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(city.latitude));
    url.searchParams.set("longitude", String(city.longitude));
    url.searchParams.set(
      "current",
      "temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day",
    );
    url.searchParams.set("temperature_unit", "celsius");
    url.searchParams.set("wind_speed_unit", "kmh");
    url.searchParams.set("timezone", city.timezone ?? "auto");

    const raw = await fetchJson(url);
    const parsed = forecastResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new WeatherProviderError("Сервис погоды вернул неполные данные.", {
        cause: parsed.error,
      });
    }
    const currentData = parsed.data.current;
    return {
      current: {
        temperature: currentData.temperature_2m,
        apparentTemperature: currentData.apparent_temperature,
        relativeHumidity: currentData.relative_humidity_2m,
        weatherCode: currentData.weather_code,
        windSpeed: currentData.wind_speed_10m,
        isDay: currentData.is_day === 1,
      },
      updatedAt: new Date(now()).toISOString(),
      stale: false,
    };
  }

  function requestWeather(city: WeatherCity): Promise<WeatherSnapshot> {
    const key = cityKey(city);
    const pending = weatherRequests.get(key);
    if (pending) return pending;

    const generation = cacheGeneration;
    const previous = weatherCache?.key === key ? weatherCache : null;
    const operation = fetchCurrentWeather(city)
      .then((value) => {
        if (generation === cacheGeneration) {
          weatherCache = {
            key,
            value,
            expiresAt: now() + weatherTtlMs,
            staleUntil: now() + maxStaleMs,
          };
        }
        return value;
      })
      .catch((error: unknown) => {
        if (previous && now() < previous.staleUntil) {
          return { ...previous.value, stale: true };
        }
        throw error;
      })
      .finally(() => weatherRequests.delete(key));
    weatherRequests.set(key, operation);
    return operation;
  }

  async function getCurrentWeather(city: WeatherCity): Promise<WeatherSnapshot> {
    if (weatherCache?.key === cityKey(city) && now() < weatherCache.expiresAt) {
      return weatherCache.value;
    }
    return requestWeather(city);
  }

  async function forceRefresh(city: WeatherCity): Promise<WeatherSnapshot> {
    const pending = weatherRequests.get(cityKey(city));
    if (pending) return pending;

    const currentTime = now();
    if (
      lastManualRefreshAt !== null &&
      currentTime - lastManualRefreshAt < refreshCooldownMs
    ) {
      throw new WeatherRefreshCooldownError(
        refreshCooldownMs - (currentTime - lastManualRefreshAt),
      );
    }
    lastManualRefreshAt = currentTime;
    return requestWeather(city);
  }

  return {
    searchCities,
    getCurrentWeather,
    forceRefresh,
    invalidateWeatherCache,
  };
}

export type WeatherService = ReturnType<typeof createWeatherService>;
