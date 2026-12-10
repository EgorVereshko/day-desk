import Database from "better-sqlite3";

type SqliteDatabase = InstanceType<typeof Database>;

const tableDefinition = `(
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  news_id TEXT NOT NULL UNIQUE,
  feedback TEXT NOT NULL
    CHECK (feedback IN ('interested', 'not_interested', 'neutral')),
  category TEXT NOT NULL
    CHECK (category IN (
      'general', 'technology', 'science', 'business', 'sports', 'culture', 'world',
      'games', 'health', 'education', 'cinema', 'music', 'travel'
    )),
  topics_json TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
)`;

export function ensureNewsFeedbackSchema(database: SqliteDatabase): void {
  const existing = database.prepare(`
    SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'news_feedback'
  `).get() as { sql: string } | undefined;

  if (!existing) {
    database.exec(`CREATE TABLE news_feedback ${tableDefinition}`);
    return;
  }

  const newCategories = ["games", "health", "education", "cinema", "music", "travel"];
  if (newCategories.every((category) => existing.sql.includes(`'${category}'`))) {
    return;
  }

  const previousSequence = database.prepare(
    "SELECT seq FROM sqlite_sequence WHERE name = 'news_feedback'",
  ).get() as { seq: number } | undefined;

  const migrate = database.transaction(() => {
    database.exec(`CREATE TABLE news_feedback_migration ${tableDefinition}`);
    database.exec(`
      INSERT INTO news_feedback_migration
        (id, news_id, feedback, category, topics_json, created_at, updated_at)
      SELECT id, news_id, feedback, category, topics_json, created_at, updated_at
      FROM news_feedback
    `);
    database.exec("DROP TABLE news_feedback");
    database.exec("ALTER TABLE news_feedback_migration RENAME TO news_feedback");

    if (previousSequence) {
      const currentSequence = database.prepare(
        "SELECT seq FROM sqlite_sequence WHERE name = 'news_feedback'",
      ).get() as { seq: number } | undefined;
      if (currentSequence) {
        if (currentSequence.seq < previousSequence.seq) {
          database.prepare(
            "UPDATE sqlite_sequence SET seq = ? WHERE name = 'news_feedback'",
          ).run(previousSequence.seq);
        }
      } else {
        database.prepare(
          "INSERT INTO sqlite_sequence (name, seq) VALUES ('news_feedback', ?)",
        ).run(previousSequence.seq);
      }
    }
  });
  migrate.immediate();
}
