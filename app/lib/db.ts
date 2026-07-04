import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

declare global {
  // eslint-disable-next-line no-var
  var __runningCoachDb: Database.Database | undefined;
}

function createDb() {
  const dataDir = path.join(process.cwd(), "data");
  fs.mkdirSync(dataDir, { recursive: true });

  const db = new Database(path.join(dataDir, "running-coach.db"));
  db.pragma("journal_mode = WAL");

  db.exec(`
    CREATE TABLE IF NOT EXISTS runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      distance_km REAL NOT NULL,
      duration_sec INTEGER NOT NULL,
      avg_heart_rate INTEGER,
      cadence_spm INTEGER,
      ground_contact_time_ms INTEGER,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )
  `);

  return db;
}

// Reuse the connection across Turbopack/dev hot-reloads instead of opening a new file handle each time.
const db = global.__runningCoachDb ?? createDb();
if (process.env.NODE_ENV !== "production") {
  global.__runningCoachDb = db;
}

export default db;
