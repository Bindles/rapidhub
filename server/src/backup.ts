import { Database } from "bun:sqlite";
import { mkdirSync, readdirSync, renameSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";

/**
 * A public-safe view of the backup state. It never includes the host path, so
 * `GET /api/health` can show it without leaking the filesystem layout.
 */
export interface BackupStatus {
  /** The newest copy is younger than two intervals. */
  ok: boolean;
  lastBackupAt: string | null;
  lastBackupBytes: number | null;
  /** A short code, never a filesystem path or a raw OS error. */
  lastError: string | null;
  keep: number;
  intervalHours: number;
}

export interface BackupResult {
  /** Final backup file. */
  path: string;
  bytes: number;
  createdAt: string;
  /** Row counts read back from the verified copy. */
  matches: number;
  players: number;
  /** Older backups removed by the retention rule. */
  removed: string[];
}

export interface BackupOptions {
  dir: string;
  /** Files to keep, newest first. Default: 14. Minimum: 1. */
  keep?: number;
  now?: Date;
}

export const DEFAULT_BACKUP_KEEP = 14;
export const DEFAULT_BACKUP_INTERVAL_HOURS = 24;

const PREFIX = "leaderboard-";
const SUFFIX = ".sqlite";

export function backupPathFor(dir: string, date: Date): string {
  const stamp = date.toISOString().replace(/[:.]/g, "-");
  return join(dir, `${PREFIX}${stamp}${SUFFIX}`);
}

/** Backups in the folder, oldest first. Missing folder reads as empty. */
export function listBackups(dir: string): string[] {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch {
    return [];
  }
  return names
    .filter((name) => name.startsWith(PREFIX) && name.endsWith(SUFFIX))
    .sort()
    .map((name) => join(dir, name));
}

/**
 * Open the copy read-only and prove it is usable: SQLite's integrity check must
 * print `ok`, and the tables must answer a count. A backup that cannot be read
 * is worse than no backup, so a failed check throws and the file is dropped.
 */
export function verifyBackup(path: string): { matches: number; players: number } {
  const copy = new Database(path, { readonly: true });
  try {
    const integrity = copy.query("PRAGMA integrity_check").get() as {
      integrity_check: string;
    };
    if (integrity.integrity_check !== "ok") {
      throw new Error(`Backup integrity check failed: ${integrity.integrity_check}`);
    }
    const matches = (
      copy.query("SELECT COUNT(*) AS count FROM matches").get() as { count: number }
    ).count;
    const players = (
      copy.query("SELECT COUNT(*) AS count FROM players").get() as { count: number }
    ).count;
    return { matches, players };
  } finally {
    copy.close();
  }
}

/** Remove all but the newest `keep` backups. Returns the removed paths. */
export function pruneBackups(dir: string, keep: number): string[] {
  const files = listBackups(dir);
  const allowed = Math.max(1, Math.trunc(keep));
  const excess = files.length - allowed;
  if (excess <= 0) return [];
  const removed = files.slice(0, excess);
  for (const file of removed) rmSync(file, { force: true });
  return removed;
}

/**
 * One consistent copy while the writer runs. `VACUUM INTO` takes the snapshot
 * inside SQLite, so a committed write in the WAL cannot be split across files,
 * and it needs no second process or a stopped server.
 */
export function createBackup(db: Database, options: BackupOptions): BackupResult {
  const keep = options.keep ?? DEFAULT_BACKUP_KEEP;
  const date = options.now ?? new Date();
  const dir = options.dir;

  mkdirSync(dir, { recursive: true });
  const path = backupPathFor(dir, date);
  const partial = `${path}.part`;
  rmSync(partial, { force: true });

  // SQLite takes a literal path here; forward slashes work on every host.
  const target = partial.replace(/\\/g, "/").replace(/'/g, "''");
  try {
    db.exec(`VACUUM INTO '${target}'`);
    const counts = verifyBackup(partial);
    renameSync(partial, path);
    const bytes = statSync(path).size;
    return {
      path,
      bytes,
      createdAt: date.toISOString(),
      matches: counts.matches,
      players: counts.players,
      removed: pruneBackups(dir, keep),
    };
  } catch (error) {
    rmSync(partial, { force: true });
    throw error;
  }
}

export interface BackupScheduleOptions {
  db: Database;
  dir: string;
  keep?: number;
  intervalMs?: number;
  now?: () => Date;
  log?: (message: string) => void;
  errorLog?: (message: string, error: unknown) => void;
}

export interface BackupRunner {
  status(): BackupStatus;
  run(): BackupResult | null;
  stop(): void;
}

/**
 * A daily copy inside the process. It makes one only when the newest copy is
 * older than the interval, so a restart loop cannot fill the disk, and the
 * retention rule caps the folder.
 */
export function startBackupSchedule(options: BackupScheduleOptions): BackupRunner {
  const keep = options.keep ?? DEFAULT_BACKUP_KEEP;
  const intervalMs = Math.max(60_000, options.intervalMs ?? DEFAULT_BACKUP_INTERVAL_HOURS * 3_600_000);
  const log = options.log ?? ((message: string) => console.log(message));
  const errorLog =
    options.errorLog ?? ((message: string, error: unknown) => console.error(message, error));

  const state: Omit<BackupStatus, "ok"> = {
    lastBackupAt: null,
    lastBackupBytes: null,
    lastError: null,
    keep,
    intervalHours: Math.round((intervalMs / 3_600_000) * 100) / 100,
  };
  let running = false;

  function run(): BackupResult | null {
    if (running) return null;
    running = true;
    try {
      const result = createBackup(options.db, {
        dir: options.dir,
        keep,
        now: options.now?.(),
      });
      state.lastBackupAt = result.createdAt;
      state.lastBackupBytes = result.bytes;
      state.lastError = null;
      log(
        `[backup] wrote ${result.path} (${result.bytes} bytes, ${result.matches} matches, ${result.players} players)` +
          (result.removed.length > 0 ? `; removed ${result.removed.length} old file(s)` : ""),
      );
      return result;
    } catch (error) {
      // The health route is public, so it gets a code and not the OS message.
      state.lastError = "backup_failed";
      errorLog(
        `[backup] failed: ${error instanceof Error ? error.message : String(error)}`,
        error,
      );
      return null;
    } finally {
      running = false;
    }
  }

  function status(): BackupStatus {
    const newest = state.lastBackupAt;
    const fresh = newest !== null && Date.now() - Date.parse(newest) < intervalMs * 2;
    return { ...state, ok: fresh };
  }

  const newest = listBackups(options.dir).at(-1);
  let newestAge = Infinity;
  if (newest) {
    // Adopt the copy that is already there, but only after it reads back.
    // A corrupt file must not hide behind a fresh timestamp.
    try {
      verifyBackup(newest);
      const info = statSync(newest);
      newestAge = Date.now() - info.mtimeMs;
      state.lastBackupAt = info.mtime.toISOString();
      state.lastBackupBytes = info.size;
    } catch (error) {
      errorLog("[backup] newest copy is not usable; writing a new one", error);
    }
  }
  if (newestAge >= intervalMs) {
    run();
  }

  const timer = setInterval(run, intervalMs);
  timer.unref?.();

  return {
    status,
    run,
    stop: () => clearInterval(timer),
  };
}

/** `bun server/src/backup.ts` writes one copy and exits; used by cron or a shell. */
if (import.meta.main) {
  const dbPath = process.env.DATABASE_PATH;
  if (!dbPath || dbPath === ":memory:") {
    console.error("DATABASE_PATH must point at the live database file.");
    process.exit(1);
  }

  const dir = process.env.BACKUP_DIR?.trim() || join(dirname(dbPath), "backups");
  const keep = Number(process.env.BACKUP_KEEP ?? String(DEFAULT_BACKUP_KEEP));
  if (!Number.isInteger(keep) || keep < 1) {
    console.error("BACKUP_KEEP must be a positive integer.");
    process.exit(1);
  }

  const db = new Database(dbPath);
  db.exec("PRAGMA busy_timeout = 5000;");
  try {
    const result = createBackup(db, { dir, keep });
    console.log(
      `[backup] wrote ${result.path} (${result.bytes} bytes, ${result.matches} matches, ${result.players} players)`,
    );
    if (result.removed.length > 0) {
      console.log(`[backup] removed ${result.removed.length} old file(s)`);
    }
  } catch (error) {
    console.error("[backup] failed:", error);
    process.exit(1);
  } finally {
    db.close();
  }
}
