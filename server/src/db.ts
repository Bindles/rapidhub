import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";

export function nowIso(): string {
  return new Date().toISOString();
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS seasons (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 0 CHECK (active IN (0, 1)),
  starts_at TEXT,
  ends_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS players (
  player_key TEXT PRIMARY KEY,
  handle TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS matches (
  match_id TEXT PRIMARY KEY,
  season_id INTEGER NOT NULL REFERENCES seasons(id),
  player_a_key TEXT NOT NULL REFERENCES players(player_key),
  player_b_key TEXT NOT NULL REFERENCES players(player_key),
  player_a_score INTEGER NOT NULL CHECK (player_a_score BETWEEN 0 AND 5),
  player_b_score INTEGER NOT NULL CHECK (player_b_score BETWEEN 0 AND 5),
  winner_key TEXT REFERENCES players(player_key),
  result TEXT NOT NULL CHECK (result IN ('a', 'b', 'draw')),
  duration_seconds INTEGER NOT NULL CHECK (duration_seconds BETWEEN 0 AND 3600),
  course TEXT NOT NULL,
  ended_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  CHECK (player_a_key <> player_b_key),
  CHECK (NOT (player_a_score = 5 AND player_b_score = 5))
);

CREATE TABLE IF NOT EXISTS season_stats (
  season_id INTEGER NOT NULL REFERENCES seasons(id),
  player_key TEXT NOT NULL REFERENCES players(player_key),
  points INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  draws INTEGER NOT NULL DEFAULT 0,
  matches INTEGER NOT NULL DEFAULT 0,
  eliminations INTEGER NOT NULL DEFAULT 0,
  deaths INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  fastest_win_seconds REAL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (season_id, player_key)
);

CREATE TABLE IF NOT EXISTS career_stats (
  player_key TEXT PRIMARY KEY REFERENCES players(player_key),
  points INTEGER NOT NULL DEFAULT 0,
  wins INTEGER NOT NULL DEFAULT 0,
  losses INTEGER NOT NULL DEFAULT 0,
  draws INTEGER NOT NULL DEFAULT 0,
  matches INTEGER NOT NULL DEFAULT 0,
  eliminations INTEGER NOT NULL DEFAULT 0,
  deaths INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  fastest_win_seconds REAL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_season_stats_board
  ON season_stats (season_id, points DESC, wins DESC);

CREATE INDEX IF NOT EXISTS idx_season_stats_fastest
  ON season_stats (season_id, fastest_win_seconds ASC);

CREATE INDEX IF NOT EXISTS idx_matches_season
  ON matches (season_id, ended_at DESC);

CREATE INDEX IF NOT EXISTS idx_matches_player_a
  ON matches (player_a_key, ended_at DESC);

CREATE INDEX IF NOT EXISTS idx_matches_player_b
  ON matches (player_b_key, ended_at DESC);
`;

/**
 * Open the SQLite database, create the schema if needed, and seed Season 1.
 * Pass ":memory:" for tests.
 */
export function createDb(path: string): Database {
  if (path !== ":memory:") {
    mkdirSync(dirname(path), { recursive: true });
  }

  const db = new Database(path, { create: true });
  db.exec("PRAGMA foreign_keys = ON;");
  if (path !== ":memory:") {
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA busy_timeout = 5000;");
  }
  db.exec(SCHEMA);

  const existing = db
    .query("SELECT COUNT(*) AS count FROM seasons")
    .get() as { count: number };

  if (existing.count === 0) {
    db.query(
      "INSERT INTO seasons (id, name, active, created_at) VALUES (1, 'Season 1', 1, ?)",
    ).run(nowIso());
  }

  return db;
}
