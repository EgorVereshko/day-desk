import Database from "better-sqlite3";

type SqliteDatabase = InstanceType<typeof Database>;

export function ensureWeatherSchema(database: SqliteDatabase): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS weather_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      city_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      admin1 TEXT,
      country TEXT NOT NULL,
      country_code TEXT,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      timezone TEXT,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);
}
