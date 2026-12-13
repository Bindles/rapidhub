import { afterEach, describe, expect, test } from "bun:test";
import type { Database } from "bun:sqlite";
import { Database as SqliteDatabase } from "bun:sqlite";
import { mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createBackup,
  listBackups,
  pruneBackups,
  startBackupSchedule,
  verifyBackup,
} from "../src/backup";
import { createDb } from "../src/db";

const dirs: string[] = [];
const handles: Database[] = [];

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "zb-backup-"));
  dirs.push(dir);
  return dir;
}

function seededDb(): { db: Database; path: string; dir: string } {
  const dir = tempDir();
  const path = join(dir, "leaderboard.sqlite");
  const db = createDb(path);
  handles.push(db);
  const at = "2026-12-13T12:00:00.000Z";
  db.query(
    "INSERT INTO players (player_key, handle, created_at, updated_at) VALUES ('a', 'Alpha', ?, ?), ('b', 'Beta', ?, ?)",
  ).run(at, at, at, at);
  db.query(
    `INSERT INTO matches (match_id, season_id, player_a_key, player_b_key, player_a_score,
       player_b_score, winner_key, result, duration_seconds, course, ended_at, created_at)
     VALUES ('m1', 1, 'a', 'b', 5, 2, 'a', 'a', 120, 'Rapid Classic', ?, ?)`,
  ).run(at, at);
  return { db, path, dir };
}

afterEach(() => {
  for (const db of handles.splice(0)) db.close();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("database backups", () => {
  test("writes a verified copy of the live data", () => {
    const { db, dir } = seededDb();
    const backupDir = join(dir, "backups");
    const result = createBackup(db, {
      dir: backupDir,
      keep: 3,
      now: new Date("2026-12-13T12:00:00.000Z"),
    });

    expect(result.path.endsWith("leaderboard-2026-12-13T12-00-00-000Z.sqlite")).toBe(true);
    expect(result.bytes).toBeGreaterThan(0);
    expect(result.matches).toBe(1);
    expect(result.players).toBe(2);
    expect(result.removed).toEqual([]);

    const counts = verifyBackup(result.path);
    expect(counts).toEqual({ matches: 1, players: 2 });

    const copy = new SqliteDatabase(result.path, { readonly: true });
    try {
      const row = copy
        .query("SELECT player_a_score, player_b_score FROM matches WHERE match_id = 'm1'")
        .get() as { player_a_score: number; player_b_score: number };
      expect(row.player_a_score).toBe(5);
      expect(row.player_b_score).toBe(2);
    } finally {
      copy.close();
    }
  });

  test("keeps the newest copies and deletes the rest", () => {
    const { db, dir } = seededDb();
    const backupDir = join(dir, "backups");

    for (const minute of ["00", "01", "02", "03"]) {
      createBackup(db, {
        dir: backupDir,
        keep: 2,
        now: new Date(`2026-12-13T12:${minute}:00.000Z`),
      });
    }

    const files = listBackups(backupDir);
    expect(files).toHaveLength(2);
    expect(files[0]).toContain("12-02-00");
    expect(files[1]).toContain("12-03-00");

    expect(pruneBackups(backupDir, 1)).toHaveLength(1);
    expect(listBackups(backupDir)).toHaveLength(1);
  });

  test("the schedule takes one copy at start and reports a safe status", () => {
    const { db, dir } = seededDb();
    const backupDir = join(dir, "backups");

    const runner = startBackupSchedule({
      db,
      dir: backupDir,
      keep: 2,
      intervalMs: 60_000,
      log: () => {},
      errorLog: () => {},
    });

    try {
      const status = runner.status();
      expect(status.ok).toBe(true);
      expect(status.lastBackupAt).toBeString();
      expect(status.lastBackupBytes).toBeGreaterThan(0);
      expect(status.lastError).toBeNull();
      expect(status).not.toHaveProperty("dir");
      expect(JSON.stringify(status)).not.toContain(backupDir);

      const files = listBackups(backupDir);
      expect(files).toHaveLength(1);
      expect(statSync(files[0]).size).toBe(status.lastBackupBytes as number);

      const second = runner.run();
      expect(second?.matches).toBe(1);
      expect(listBackups(backupDir)).toHaveLength(2);
    } finally {
      runner.stop();
    }
  });

  test("a restart adopts a fresh copy instead of reporting it stale", () => {
    const { db, dir } = seededDb();
    const backupDir = join(dir, "backups");
    const made = createBackup(db, { dir: backupDir, keep: 2 });

    const runner = startBackupSchedule({
      db,
      dir: backupDir,
      keep: 2,
      intervalMs: 60_000,
      log: () => {},
      errorLog: () => {},
    });

    try {
      const status = runner.status();
      expect(status.ok).toBe(true);
      expect(status.lastBackupAt).toBeString();
      expect(status.lastBackupBytes).toBe(made.bytes);
      expect(listBackups(backupDir)).toHaveLength(1);
    } finally {
      runner.stop();
    }
  });

  test("a corrupt newest copy is not adopted and is replaced", () => {
    const { db, dir } = seededDb();
    const backupDir = join(dir, "backups");
    const started = Date.now();
    const old = createBackup(db, {
      dir: backupDir,
      keep: 3,
      now: new Date(started - 10_000),
    });
    writeFileSync(old.path, "not a database");

    const errors: string[] = [];
    const runner = startBackupSchedule({
      db,
      dir: backupDir,
      keep: 3,
      intervalMs: 60_000,
      now: () => new Date(started + 1000),
      log: () => {},
      errorLog: (message) => errors.push(message),
    });

    try {
      const status = runner.status();
      expect(errors.some((line) => line.includes("not usable"))).toBe(true);
      expect(status.ok).toBe(true);
      expect(status.lastBackupAt).toBe(new Date(started + 1000).toISOString());
      expect(listBackups(backupDir)).toHaveLength(2);
      const newest = listBackups(backupDir).at(-1) as string;
      expect(verifyBackup(newest)).toEqual({ matches: 1, players: 2 });
    } finally {
      runner.stop();
    }
  });

  test("a failed backup reports a code and keeps no copy", () => {
    const { db, dir } = seededDb();
    const blocker = join(dir, "not-a-folder");
    writeFileSync(blocker, "x");

    const runner = startBackupSchedule({
      db,
      dir: join(blocker, "backups"),
      keep: 2,
      intervalMs: 60_000,
      log: () => {},
      errorLog: () => {},
    });

    try {
      const status = runner.status();
      expect(status.ok).toBe(false);
      expect(status.lastError).toBe("backup_failed");
      expect(status.lastBackupAt).toBeNull();
      expect(JSON.stringify(status)).not.toContain(dir);
      expect(runner.run()).toBeNull();
    } finally {
      runner.stop();
    }
  });
});
