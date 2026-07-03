import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'data', 'jobhunter.db');

let dbPromise;

export function getDb() {
  if (!dbPromise) {
    dbPromise = open({
      filename: DB_PATH,
      driver: sqlite3.Database
    }).then(async (db) => {
      await db.exec('PRAGMA journal_mode = WAL;');
      await initSchema(db);
      return db;
    });
  }
  return dbPromise;
}

async function initSchema(db) {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS jobs (
      id TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      location TEXT,
      modality TEXT,
      salary TEXT,
      description TEXT,
      url TEXT,
      stack TEXT,
      match_score INTEGER DEFAULT 0,
      match_reason TEXT,
      fetched_at TEXT DEFAULT (datetime('now')),
      is_saved INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      job_id TEXT,
      job_title TEXT NOT NULL,
      company TEXT NOT NULL,
      job_url TEXT,
      status TEXT DEFAULT 'applied',
      applied_at TEXT DEFAULT (datetime('now')),
      notes TEXT,
      cover_letter TEXT
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);

  // Seed default settings — personal data should be configured via the UI, not hardcoded here
  await db.run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', ['gemini_api_key', '']);
  await db.run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', ['cv_text', '']);
  await db.run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', ['search_keywords', 'NestJS,Vue,TypeScript,Full-Stack']);
  await db.run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', ['search_modality', 'remote']);
  await db.run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', ['search_location', 'Quito, Ecuador']);
  await db.run('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)', ['auto_apply_threshold', '70']);
}
