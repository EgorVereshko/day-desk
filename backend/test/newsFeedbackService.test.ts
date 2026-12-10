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
});
