import Database from "better-sqlite3";
import express from "express";
import type { Server } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { ensureWeatherSchema } from "../src/db/weatherSchema.js";
import { registerWeatherRoutes } from "../src/routes/weather.js";
import { createWeatherService } from "../src/services/weatherService.js";

describe("weather settings and Open-Meteo service", () => {
  let database: InstanceType<typeof Database> | undefined;
  let server: Server | undefined;

  afterEach(async () => {
    if (server?.listening) {
      await new Promise<void>((resolve, reject) => {
        server?.close((error) => error ? reject(error) : resolve());
      });
    }
    database?.close();
    server = undefined;
    database = undefined;
  });

  it("searches, persists, restores and fetches weather for the selected city", async () => {
    database = new Database(":memory:");
    database.exec(`
      CREATE TABLE profile (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
      CREATE TABLE habits (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
      INSERT INTO profile VALUES (1, 'Сохранённый профиль');
      INSERT INTO habits VALUES (1, 'Сохранённая привычка');
    `);
    ensureWeatherSchema(database);

    let providerRequests = 0;
    const fetcher: typeof fetch = async (input) => {
      providerRequests += 1;
      const url = new URL(input.toString());
      const body = url.hostname === "geocoding-api.open-meteo.com"
        ? {
            results: [{
              id: 551487,
              name: "Казань",
              latitude: 55.7887,
              longitude: 49.1221,
              country: "Россия",
              country_code: "RU",
              admin1: "Татарстан",
              timezone: "Europe/Moscow",
            }],
          }
        : {
            current: {
              temperature_2m: -3.2,
              apparent_temperature: -7.1,
              relative_humidity_2m: 81,
              weather_code: 3,
              wind_speed_10m: 12.5,
              is_day: 0,
            },
          };
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };
    const app = express();
    app.use(express.json());
    registerWeatherRoutes(app, database, createWeatherService({ fetcher }));
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve, reject) => {
      server?.once("listening", resolve);
      server?.once("error", reject);
    });
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("The weather API test server did not bind to a TCP port.");
    }
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const searchResponse = await fetch(`${baseUrl}/api/weather/cities?q=Каз`);
    const search = await searchResponse.json();
    const repeatedSearch = await fetch(`${baseUrl}/api/weather/cities?q=Каз`);
    const selectedCity = search.cities[0];
    const saveResponse = await fetch(`${baseUrl}/api/weather/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(selectedCity),
    });
    const repeatedSaveResponse = await fetch(`${baseUrl}/api/weather/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(selectedCity),
    });
    const saved = await saveResponse.json();
    const restored = await (await fetch(`${baseUrl}/api/weather/settings`)).json();
    const forecastResponse = await fetch(`${baseUrl}/api/weather`);
    const forecast = await forecastResponse.json();
    const cachedForecastResponse = await fetch(`${baseUrl}/api/weather`);
    const manualRefreshResponse = await fetch(`${baseUrl}/api/weather/refresh`, { method: "POST" });
    const throttledRefreshResponse = await fetch(`${baseUrl}/api/weather/refresh`, { method: "POST" });
    const profile = database.prepare("SELECT name FROM profile WHERE id = 1").get();
    const habit = database.prepare("SELECT title FROM habits WHERE id = 1").get();

    expect(searchResponse.status).toBe(200);
    expect(repeatedSearch.status).toBe(200);
    expect(selectedCity).toMatchObject({ name: "Казань", country: "Россия" });
    expect(saveResponse.status).toBe(200);
    expect(repeatedSaveResponse.status).toBe(200);
    expect(saved.city).toEqual(selectedCity);
    expect(restored.city).toEqual(selectedCity);
    expect(forecastResponse.status).toBe(200);
    expect(forecast.weather.current).toMatchObject({
      temperature: -3.2,
      weatherCode: 3,
      isDay: false,
    });
    expect(cachedForecastResponse.status).toBe(200);
    expect(manualRefreshResponse.status).toBe(200);
    expect(throttledRefreshResponse.status).toBe(429);
    expect(providerRequests).toBe(3);
    expect(profile).toEqual({ name: "Сохранённый профиль" });
    expect(habit).toEqual({ title: "Сохранённая привычка" });
  });

  it("rejects malformed city searches and validates weather responses", async () => {
    database = new Database(":memory:");
    ensureWeatherSchema(database);
    const app = express();
    app.use(express.json());
    registerWeatherRoutes(app, database, createWeatherService({
      fetcher: async () => new Response(JSON.stringify({ current: {} }), { status: 200 }),
    }));
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve, reject) => {
      server?.once("listening", resolve);
      server?.once("error", reject);
    });
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("The weather API test server did not bind to a TCP port.");
    }
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const badSearch = await fetch(`${baseUrl}/api/weather/cities?q=a`);
    expect(badSearch.status).toBe(400);

    const cityResponse = await fetch(`${baseUrl}/api/weather/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: 1,
        name: "Город",
        admin1: null,
        country: "Россия",
        countryCode: "RU",
        latitude: 55,
        longitude: 37,
        timezone: "Europe/Moscow",
      }),
    });
    expect(cityResponse.status).toBe(200);
    const badWeather = await fetch(`${baseUrl}/api/weather`);
    expect(badWeather.status).toBe(502);
  });
});
