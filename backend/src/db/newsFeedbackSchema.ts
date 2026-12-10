import Database from "better-sqlite3";

type SqliteDatabase = InstanceType<typeof Database>;

export function ensureNewsFeedbackSchema(database: SqliteDatabase): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS news_feedback (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      news_id TEXT NOT NULL UNIQUE,
      feedback TEXT NOT NULL
        CHECK (feedback IN ('interested', 'not_interested', 'neutral')),
      category TEXT NOT NULL
        CHECK (category IN ('general', 'technology', 'science', 'business', 'sports', 'culture', 'world')),
      topics_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}
