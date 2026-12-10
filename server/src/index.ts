import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import express from "express";

const serverDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const databasePath =
  process.env.DATABASE_PATH ?? resolve(serverDirectory, "data", "app.sqlite");

mkdirSync(dirname(databasePath), { recursive: true });

const database = new Database(databasePath);
database.exec(`
  CREATE TABLE IF NOT EXISTS app_metadata (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )
`);
database.prepare("SELECT 1").get();

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.listen(port, "127.0.0.1", () => {
  console.log(`API server listening on http://127.0.0.1:${port}`);
});
