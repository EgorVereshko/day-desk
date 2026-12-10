import Database from "better-sqlite3";
import { afterEach, describe, expect, it } from "vitest";
import { ensureNewsFeedbackSchema } from "../src/db/newsFeedbackSchema";
import { createNewsFeedbackService } from "../src/services/newsFeedbackService";

describe("news feedback persistence", () => {
  let database: InstanceType<typeof Database>;

  afterEach(() => {
    database?.close();
  });

  function createStore() {
    database = new Database(":memory:");
    database.exec(`
      CREATE TABLE profile (id INTEGER PRIMARY KEY, interests TEXT NOT NULL);
      CREATE TABLE habits (id INTEGER PRIMARY KEY, title TEXT NOT NULL);
      INSERT INTO profile VALUES (1, '["Технологии"]');
      INSERT INTO habits VALUES (1, 'Не удалять');
    `);
    ensureNewsFeedbackSchema(database);
    return createNewsFeedbackService(database);
  }

  it("replaces a rating, toggles it back to neutral, and keeps one unique row", () => {
    const store = createStore();
    const input = {
      newsId: "stable-news-id",
      category: "technology" as const,
      topics: ["Технологии"] as const,
    };

    expect(store.setFeedback({ ...input, feedback: "interested" }).feedback).toBe("interested");
    expect(store.setFeedback({ ...input, feedback: "not_interested" }).feedback)
      .toBe("not_interested");
    expect(database.prepare("SELECT COUNT(*) AS count FROM news_feedback").get())
      .toEqual({ count: 1 });
    expect(store.getState().preferences).toMatchObject({
      positiveFeedbackCount: 0,
      negativeFeedbackCount: 1,
    });
    expect(store.setFeedback({ ...input, feedback: "not_interested" }).feedback).toBe("neutral");
    expect(database.prepare("SELECT COUNT(*) AS count FROM news_feedback").get())
      .toEqual({ count: 0 });
  });

  it("resets only feedback and preserves the profile and habits", () => {
    const store = createStore();
    store.setFeedback({
      newsId: "stable-news-id",
      feedback: "interested",
      category: "technology",
      topics: ["Технологии"],
    });

    expect(store.reset()).toEqual({
      interests: ["Технологии"],
      positiveFeedbackCount: 0,
      negativeFeedbackCount: 0,
    });
    expect(database.prepare("SELECT interests FROM profile WHERE id = 1").get())
      .toEqual({ interests: '["Технологии"]' });
    expect(database.prepare("SELECT title FROM habits WHERE id = 1").get())
      .toEqual({ title: "Не удалять" });
    expect(database.prepare("SELECT COUNT(*) AS count FROM news_feedback").get())
      .toEqual({ count: 0 });
  });

  it("adds the new categories without losing existing feedback or its id sequence", () => {
    database = new Database(":memory:");
    database.exec(`
      CREATE TABLE profile (id INTEGER PRIMARY KEY, interests TEXT NOT NULL);
      INSERT INTO profile VALUES (1, '["Игры"]');
      CREATE TABLE news_feedback (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        news_id TEXT NOT NULL UNIQUE,
        feedback TEXT NOT NULL
          CHECK (feedback IN ('interested', 'not_interested', 'neutral')),
        category TEXT NOT NULL
          CHECK (category IN ('general', 'technology', 'science', 'business', 'sports', 'culture', 'world')),
        topics_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      INSERT INTO news_feedback (id, news_id, feedback, category, topics_json)
      VALUES (25, 'existing-news', 'interested', 'technology', '["Технологии"]');
      UPDATE sqlite_sequence SET seq = 50 WHERE name = 'news_feedback';
    `);

    ensureNewsFeedbackSchema(database);
    expect(database.prepare(`
      SELECT id, news_id, feedback, category, topics_json
      FROM news_feedback WHERE news_id = 'existing-news'
    `).get()).toEqual({
      id: 25,
      news_id: "existing-news",
      feedback: "interested",
      category: "technology",
      topics_json: '["Технологии"]',
    });

    const store = createNewsFeedbackService(database);
    store.setFeedback({
      newsId: "new-game-news",
      feedback: "interested",
      category: "games",
      topics: ["Игры"],
    });
    expect(database.prepare(
      "SELECT id, category FROM news_feedback WHERE news_id = 'new-game-news'",
    ).get()).toEqual({ id: 51, category: "games" });
  });
});
