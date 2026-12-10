import { randomUUID } from "node:crypto";
import Database from "better-sqlite3";
import express from "express";
import type { Server } from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { ensureEntertainmentSchema } from "../src/db/entertainmentSchema.js";
import { createEntertainmentService } from "../src/services/entertainmentService.js";
import { registerDiceRoutes } from "../src/routes/dice.js";
import { registerTarotRoutes } from "../src/routes/tarot.js";

describe("tarot and dice API", () => {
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

  async function createApi() {
    database = new Database(":memory:");
    database.exec(`
      CREATE TABLE profile (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
      CREATE TABLE habits (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
      CREATE TABLE news_feedback (id INTEGER PRIMARY KEY, feedback TEXT NOT NULL);
      INSERT INTO profile VALUES (1, 'Оставить профиль');
      INSERT INTO habits VALUES (1, 'Оставить привычку');
      INSERT INTO news_feedback VALUES (1, 'interested');
    `);
    ensureEntertainmentSchema(database);

    const app = express();
    app.use(express.json());
    const service = createEntertainmentService(database, {
      tarotIndex: () => 17,
      diceResult: () => 4,
    });
    registerTarotRoutes(app, service);
    registerDiceRoutes(app, service);
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve, reject) => {
      server?.once("listening", resolve);
      server?.once("error", reject);
    });
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("The entertainment API test server did not bind to a TCP port.");
    }
    return `http://127.0.0.1:${address.port}`;
  }

  it("returns persisted draws and rolls and makes repeated request ids idempotent", async () => {
    const baseUrl = await createApi();
    const requestId = randomUUID();
    const drawBody = JSON.stringify({ requestId });
    const firstDrawResponse = await fetch(`${baseUrl}/api/tarot/draw`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: drawBody,
    });
    const firstDraw = await firstDrawResponse.json();
    const duplicateResponse = await fetch(`${baseUrl}/api/tarot/draw`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: drawBody,
    });
    const duplicateDraw = await duplicateResponse.json();
    const historyResponse = await fetch(`${baseUrl}/api/tarot/history?limit=1`);
    const tarotHistory = await historyResponse.json();
    const diceRequestId = randomUUID();
    const rollBody = JSON.stringify({ requestId: diceRequestId });
    const rollResponse = await fetch(`${baseUrl}/api/dice/roll`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: rollBody,
    });
    const roll = await rollResponse.json();
    const duplicateRollResponse = await fetch(`${baseUrl}/api/dice/roll`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: rollBody,
    });
    const duplicateRoll = await duplicateRollResponse.json();
    const diceHistory = await (await fetch(`${baseUrl}/api/dice/history`)).json();

    expect(firstDrawResponse.status).toBe(201);
    expect(firstDraw.draw.card.title).toBe("Звезда");
    expect(duplicateResponse.status).toBe(200);
    expect(duplicateDraw).toEqual(firstDraw);
    expect(tarotHistory).toMatchObject({
      hasMore: false,
      history: [{ id: firstDraw.draw.id, card: { id: firstDraw.draw.card.id } }],
    });
    expect(rollResponse.status).toBe(201);
    expect(roll.roll.result).toBe(4);
    expect(duplicateRollResponse.status).toBe(200);
    expect(duplicateRoll).toEqual(roll);
    expect(diceHistory.history).toHaveLength(1);
  });

  it("clears each history independently and preserves other application data", async () => {
    const baseUrl = await createApi();
    const post = (path: string) => fetch(`${baseUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId: randomUUID() }),
    });
    await post("/api/tarot/draw");
    await post("/api/dice/roll");

    const clearTarot = await fetch(`${baseUrl}/api/tarot/history`, { method: "DELETE" });
    const tarotHistory = await (await fetch(`${baseUrl}/api/tarot/history`)).json();
    const diceHistory = await (await fetch(`${baseUrl}/api/dice/history`)).json();
    const profileCount = database?.prepare("SELECT COUNT(*) AS count FROM profile").get();
    const habitCount = database?.prepare("SELECT COUNT(*) AS count FROM habits").get();
    const feedbackCount = database?.prepare("SELECT COUNT(*) AS count FROM news_feedback").get();

    expect(clearTarot.status).toBe(204);
    expect(tarotHistory.history).toHaveLength(0);
    expect(diceHistory.history).toHaveLength(1);
    expect(profileCount).toEqual({ count: 1 });
    expect(habitCount).toEqual({ count: 1 });
    expect(feedbackCount).toEqual({ count: 1 });

    const clearDice = await fetch(`${baseUrl}/api/dice/history`, { method: "DELETE" });
    expect(clearDice.status).toBe(204);
    expect((await (await fetch(`${baseUrl}/api/dice/history`)).json()).history).toHaveLength(0);
  });

  it("rejects malformed action bodies and invalid pagination values", async () => {
    const baseUrl = await createApi();
    const malformedAction = await fetch(`${baseUrl}/api/dice/roll`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId: "not-a-uuid" }),
    });
    const malformedPage = await fetch(`${baseUrl}/api/tarot/history?limit=0`);

    expect(malformedAction.status).toBe(400);
    expect(malformedPage.status).toBe(400);
  });
});
