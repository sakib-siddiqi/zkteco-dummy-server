import { Database } from "bun:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

let db: Database;

const DEFAULT_SETTINGS: Record<string, string> = {
  device_sn: "ZKMOCK001",
  device_name: "ZKTeco Mock Device",
  timezone: "UTC",
  firmware: "Ver 6.60 Mock",
  pull_password: "",
  http_port: process.env.HTTP_PORT || "8080",
  pull_port: process.env.PULL_PORT || "4370",
  AttLogStamp: "0",
  OpLogStamp: "0",
  AttPhotoStamp: "0",
  ErrorDelay: "60",
  Delay: "30",
  TransTimes: "00:00;14:00",
  TransInterval: "1",
  TransFlag: "TransData AttLog\tOpLog\tAttPhoto\tEnrollUser\tChgUser\tEnrollFP\tChgFP\tUserPic",
  Realtime: "1",
  Encrypt: "0",
};

export function dataDir(): string {
  return process.env.DATA_DIR || join(process.cwd(), "data");
}

export function getDb(): Database {
  if (!db) throw new Error("Database not initialized");
  return db;
}

export function initDb(): Database {
  const dir = dataDir();
  mkdirSync(dir, { recursive: true });
  const path = join(dir, "app.db");
  db = new Database(path, { create: true });
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  const schema = readFileSync(join(import.meta.dir, "schema.sql"), "utf8");
  db.exec(schema);

  const insert = db.prepare(
    "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)"
  );
  const tx = db.transaction(() => {
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      insert.run(key, value);
    }
  });
  tx();

  return db;
}

export function getSetting(key: string, fallback = ""): string {
  const row = getDb()
    .query("SELECT value FROM settings WHERE key = ?")
    .get(key) as { value: string } | null;
  return row?.value ?? fallback;
}

export function setSetting(key: string, value: string): void {
  getDb()
    .query(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    )
    .run(key, value);
}

export function getAllSettings(): Record<string, string> {
  const rows = getDb()
    .query("SELECT key, value FROM settings")
    .all() as { key: string; value: string }[];
  const out: Record<string, string> = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}
