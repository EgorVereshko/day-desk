import Database from "better-sqlite3";
import express from "express";
import type { Server } from "node:http";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ensureNewsFeedbackSchema } from "../src/db/newsFeedbackSchema";
import { registerNewsRoutes } from "../src/routes/news";
import type { NewsCategory, NewsPayload } from "../src/types/news";
import { createNewsId } from "../src/utils/newsIdentity";

describe("personalized news API", () => {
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

  async function createApi(category: NewsCategory = "technology") {
    database = new Database(":memory:");
    database.exec(`
      CREATE TABLE profile (id INTEGER PRIMARY KEY, interests TEXT NOT NULL);
      CREATE TABLE habits (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
      INSERT INTO profile VALUES (1, '["Технологии"]');
      INSERT INTO habits VALUES (1, 'Оставить при сбросе');
    `);
    ensureNewsFeedbackSchema(database);

    const url = "https://example.com/technology-story";
    const newsId = createNewsId(url);
    const payload: NewsPayload = {
      news: [{
        id: newsId,
        title: "Новая технология для смартфона",
        description: "Компания представила технологическую новинку.",
        source: "Источник",
        url,
        publishedAt: new Date().toISOString(),
        category,
        imageUrl: null,
      }],
      sources: [],
      updatedAt: null,
      checkedAt: null,
      stale: false,
    };
    const provider = {
      getNews: vi.fn(async () => payload),
      forceRefresh: vi.fn(async () => payload),
      getSourceStatuses: vi.fn(() => []),
    };
    const app = express();
    app.use(express.json());
    registerNewsRoutes(app, database, provider);
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolve, reject) => {
      server?.once("listening", resolve);
      server?.once("error", reject);
    });
    const address = server.address();
    if (!address || typeof address === "string") {
      throw new Error("The news API test server did not bind to a TCP port.");
    }
    return { baseUrl: `http://127.0.0.1:${address.port}`, newsId, url };
  }

  it("persists, toggles and resets feedback without deleting profile or habits", async () => {
    const { baseUrl, newsId, url } = await createApi();
    const newsResponse = await fetch(`${baseUrl}/api/news`);
    const initial = await newsResponse.json();
    expect(initial.news[0]).toMatchObject({
      id: newsId,
      feedback: "neutral",
      topics: expect.arrayContaining(["Технологии"]),
      recommendationReasons: expect.arrayContaining([
        "Совпадает с интересом «Технологии».",
      ]),
    });

    const requestBody = {
      category: "technology",
      url,
      title: "Новая технология для смартфона",
      description: "Компания представила технологическую новинку.",
    };
    const feedbackUrl = `${baseUrl}/api/news/${newsId}/feedback`;
    const interestedResponse = await fetch(feedbackUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...requestBody, feedback: "interested" }),
    });
    expect(await interestedResponse.json()).toMatchObject({
      feedback: "interested",
      preferences: { positiveFeedbackCount: 1, negativeFeedbackCount: 0 },
    });

    const persistedResponse = await fetch(`${baseUrl}/api/news/feedback`);
    expect(await persistedResponse.json()).toMatchObject({
      feedback: [{ newsId, feedback: "interested" }],
    });

    const toggleResponse = await fetch(feedbackUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...requestBody, feedback: "interested" }),
    });
    expect(await toggleResponse.json()).toMatchObject({ feedback: "neutral" });

    const ratingResponse = await fetch(feedbackUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...requestBody, feedback: "not_interested" }),
    });
    expect(await ratingResponse.json()).toMatchObject({
      feedback: "not_interested",
      preferences: { positiveFeedbackCount: 0, negativeFeedbackCount: 1 },
    });

    const resetResponse = await fetch(`${baseUrl}/api/news/reset-personalization`, {
      method: "POST",
    });
    expect(await resetResponse.json()).toMatchObject({
      preferences: {
        interests: ["Технологии"],
        positiveFeedbackCount: 0,
        negativeFeedbackCount: 0,
      },
    });
    expect(database?.prepare("SELECT interests FROM profile WHERE id = 1").get())
      .toEqual({ interests: '["Технологии"]' });
    expect(database?.prepare("SELECT title FROM habits WHERE id = 1").get())
      .toEqual({ title: "Оставить при сбросе" });
  });

  it("rejects malformed feedback requests", async () => {
    const { baseUrl, newsId } = await createApi();
    const response = await fetch(`${baseUrl}/api/news/${newsId}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ feedback: "maybe" }),
    });
    expect(response.status).toBe(400);
  });

  it.each([
    "games",
    "health",
    "education",
    "cinema",
    "music",
    "travel",
  ] as const)("returns and accepts the %s news category", async (category) => {
    const { baseUrl, newsId, url } = await createApi(category);
    const newsResponse = await fetch(`${baseUrl}/api/news`);
    const newsPayload = await newsResponse.json();
    expect(newsResponse.status).toBe(200);
    expect(newsPayload.news[0].category).toBe(category);

    const feedbackResponse = await fetch(`${baseUrl}/api/news/${newsId}/feedback`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        feedback: "interested",
        category,
        url,
        title: "Новая технология для смартфона",
        description: "Компания представила технологическую новинку.",
      }),
    });
    expect(feedbackResponse.status).toBe(200);
  });
});
