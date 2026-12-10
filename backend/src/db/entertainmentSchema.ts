import Database from "better-sqlite3";

type SqliteDatabase = InstanceType<typeof Database>;

export function ensureEntertainmentSchema(database: SqliteDatabase): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS tarot_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id TEXT NOT NULL UNIQUE,
      card_id TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE INDEX IF NOT EXISTS idx_tarot_history_created
    ON tarot_history (created_at DESC, id DESC);

    CREATE TABLE IF NOT EXISTS dice_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      request_id TEXT NOT NULL UNIQUE,
      result INTEGER NOT NULL CHECK (result BETWEEN 1 AND 6),
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE INDEX IF NOT EXISTS idx_dice_history_created
    ON dice_history (created_at DESC, id DESC);
  `);
}
