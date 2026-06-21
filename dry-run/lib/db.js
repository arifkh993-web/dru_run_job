import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

let db;

export function getDb() {
  if (db) return db;

  const dataDir = path.join(process.cwd(), 'data');
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

  db = new Database(path.join(dataDir, 'app.db'));
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS gap_reports (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      job_title TEXT,
      resume_text TEXT,
      jd_text TEXT,
      match_score INTEGER,
      report_json TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS learning_plan_items (
      id TEXT PRIMARY KEY,
      report_id TEXT NOT NULL,
      skill TEXT,
      priority TEXT,
      resource TEXT,
      status TEXT DEFAULT 'todo',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS interview_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      report_id TEXT,
      role TEXT,
      interview_type TEXT,
      difficulty TEXT,
      questions_json TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS interview_answers (
      id TEXT PRIMARY KEY,
      session_id TEXT NOT NULL,
      question_index INTEGER,
      question TEXT,
      transcript TEXT,
      feedback_json TEXT,
      score INTEGER,
      created_at TEXT DEFAULT (datetime('now'))
    );
  `);

  return db;
}
