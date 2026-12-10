import Database from "better-sqlite3";
import express from "express";
import type { Server } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { registerDailyContentRoutes } from "../src/routes/dailyContent.js";

describe("daily content API", () => {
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

  async function createApi(withProfile = true) {
    database = new Database(":memory:");
    database.exec(`
      CREATE TABLE profile (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        birth_date TEXT NOT NULL,
        interests TEXT NOT NULL
      );
    `);
    if (withProfile) {
      database.prepare("INSERT INTO profile VALUES (1, ?, ?, ?)")
        .run("Анна", "1998-06-15", "[]");
    }

    const app = express();
    registerDailyContentRoutes(app, database);
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve, reject) => {
      server?.once("listening", resolve);
      server?.once("error", reject);
    });
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("The daily content test server did not bind to a TCP port.");
    }
    return `http://127.0.0.1:${address.port}`;
  }

  it("returns date-specific horoscope and affirmation without timezone shifts", async () => {
    const baseUrl = await createApi();
    const date = "2026-12-10";
    const horoscopeResponse = await fetch(`${baseUrl}/api/horoscope?date=${date}`);
    const firstHoroscope = await horoscopeResponse.json();
    const repeatedHoroscope = await (await fetch(
      `${baseUrl}/api/horoscope?date=${date}`,
    )).json();
    const nextDayHoroscope = await (await fetch(
      `${baseUrl}/api/horoscope?date=2026-12-11`,
    )).json();
    const affirmation = await (await fetch(
      `${baseUrl}/api/daily-affirmation?date=${date}`,
    )).json();
    const nextDayAffirmation = await (await fetch(
      `${baseUrl}/api/daily-affirmation?date=2026-12-11`,
    )).json();

    expect(horoscopeResponse.status).toBe(200);
    expect(firstHoroscope.horoscope).toMatchObject({
      date,
      sign: { name: "Близнецы", symbol: "♊" },
    });
    expect(repeatedHoroscope).toEqual(firstHoroscope);
    expect(nextDayHoroscope.horoscope.date).toBe("2026-12-11");
    expect(nextDayHoroscope.horoscope.workAndStudy)
      .not.toBe(firstHoroscope.horoscope.workAndStudy);
    expect(affirmation.affirmation.date).toBe(date);
    expect(affirmation.affirmation.text).toBeTruthy();
    expect(nextDayAffirmation.affirmation.text).not.toBe(affirmation.affirmation.text);
  });

  it("validates calendar dates and reports a missing profile", async () => {
    const baseUrl = await createApi(false);
    const invalidDate = await fetch(`${baseUrl}/api/horoscope?date=2026-02-30`);
    const missingBirthDate = await fetch(`${baseUrl}/api/horoscope?date=2026-12-10`);
    const missingDate = await fetch(`${baseUrl}/api/daily-affirmation`);

    expect(invalidDate.status).toBe(400);
    expect(missingBirthDate.status).toBe(404);
    expect(missingDate.status).toBe(400);
  });
});
