import type { Database } from "bun:sqlite";
import { randomUUID } from "node:crypto";
import {
  type Board,
  type CareerRow,
  type Leaderboard,
  type LeaderboardRow,
  type MatchResponse,
  type PlayerResponse,
  type SeasonInput,
  type SeasonRow,
  type SeasonView,
  type StatsRow,
  type StatsView,
  type ValidatedMatch,
} from "./types";
import { ApiError } from "./validation";
import { nowIso } from "./db";

interface LeaderboardDbRow {
  player_key: string;
  handle: string | null;
  points: number;
  wins: number;
  losses: number;
  draws: number;
  matches: number;
  eliminations: number;
  deaths: number;
  best_streak: number;
  fastest_win_seconds: number | null;
  updated_at: string;
}

const BOARD_ORDER: Record<Board, string> = {
  points: "s.points DESC, s.wins DESC, s.player_key ASC",
  wins: "s.wins DESC, s.points DESC, s.player_key ASC",
  losses: "s.losses DESC, s.matches DESC, s.player_key ASC",
  draws: "s.draws DESC, s.matches DESC, s.player_key ASC",
  eliminations: "s.eliminations DESC, s.points DESC, s.player_key ASC",
  best_streak: "s.best_streak DESC, s.wins DESC, s.player_key ASC",
  fastest_win: "s.fastest_win_seconds ASC, s.points DESC, s.player_key ASC",
  matches: "s.matches DESC, s.points DESC, s.player_key ASC",
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function kd(eliminations: number, deaths: number): number {
  return deaths === 0 ? eliminations : round2(eliminations / deaths);
}

function statsView(row: StatsRow | CareerRow): StatsView {
  return {
    points: row.points,
    wins: row.wins,
    losses: row.losses,
    draws: row.draws,
    matches: row.matches,
    eliminations: row.eliminations,
    deaths: row.deaths,
    kd: kd(row.eliminations, row.deaths),
    bestStreak: row.best_streak,
    fastestWinSeconds: row.fastest_win_seconds,
  };
}

function seasonView(row: SeasonRow): SeasonView {
  return {
    id: row.id,
    name: row.name,
    active: row.active === 1,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    createdAt: row.created_at,
    matchCount: row.match_count ?? 0,
  };
}

export function getSeason(db: Database, id: number): SeasonRow {
  const row = db
    .query(
      `SELECT id, name, active, starts_at, ends_at, created_at
       FROM seasons WHERE id = ?`,
    )
    .get(id) as SeasonRow | undefined;

  if (!row) {
    throw new ApiError(404, "unknown_season", `Season ${id} does not exist.`);
  }
  return row;
}

export function activeSeasonId(db: Database): number {
  const active = db
    .query("SELECT id FROM seasons WHERE active = 1 ORDER BY id DESC LIMIT 1")
    .get() as { id: number } | undefined;
  if (active) return active.id;

  const newest = db
    .query("SELECT id FROM seasons ORDER BY id DESC LIMIT 1")
    .get() as { id: number } | undefined;
  return newest?.id ?? 1;
}

export function listSeasons(db: Database): SeasonView[] {
  const rows = db
    .query(
      `SELECT s.id, s.name, s.active, s.starts_at, s.ends_at, s.created_at,
              (SELECT COUNT(*) FROM matches m WHERE m.season_id = s.id) AS match_count
       FROM seasons s
       ORDER BY s.active DESC, s.id DESC`,
    )
    .all() as SeasonRow[];
  return rows.map(seasonView);
}

export function createSeason(db: Database, input: SeasonInput): SeasonView {
  const create = db.transaction(() => {
    if (input.id !== undefined) {
      const existing = db
        .query("SELECT 1 FROM seasons WHERE id = ?")
        .get(input.id);
      if (existing) {
        throw new ApiError(409, "duplicate_season", `Season ${input.id} already exists.`);
      }
    }

    let id = input.id;
    if (id === undefined) {
      const next = db
        .query("SELECT COALESCE(MAX(id), 0) + 1 AS id FROM seasons")
        .get() as { id: number };
      id = next.id;
    }

    if (input.active) {
      db.query("UPDATE seasons SET active = 0").run();
    }

    db.query(
      `INSERT INTO seasons (id, name, active, starts_at, ends_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(id, input.name, input.active ? 1 : 0, input.startsAt ?? null, input.endsAt ?? null, nowIso());

    const row = db
      .query(
        `SELECT id, name, active, starts_at, ends_at, created_at, 0 AS match_count
         FROM seasons WHERE id = ?`,
      )
      .get(id) as SeasonRow;
    return seasonView(row);
  });

  return create();
}

function upsertPlayer(
  db: Database,
  key: string,
  handle: string | undefined,
  now: string,
): void {
  db.query(
    `INSERT INTO players (player_key, handle, created_at, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(player_key) DO UPDATE SET
       handle = COALESCE(excluded.handle, players.handle),
       updated_at = excluded.updated_at`,
  ).run(key, handle ?? null, now, now);
}

function ensureSeasonStats(db: Database, seasonId: number, key: string, now: string): void {
  db.query(
    `INSERT INTO season_stats (season_id, player_key, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(season_id, player_key) DO NOTHING`,
  ).run(seasonId, key, now);
}

function ensureCareerStats(db: Database, key: string, now: string): void {
  db.query(
    `INSERT INTO career_stats (player_key, updated_at)
     VALUES (?, ?)
     ON CONFLICT(player_key) DO NOTHING`,
  ).run(key, now);
}

function addResultToSeason(
  db: Database,
  seasonId: number,
  key: string,
  input: ValidatedMatch,
  score: number,
  opponentScore: number,
  now: string,
): void {
  ensureSeasonStats(db, seasonId, key, now);
  const row = db
    .query("SELECT * FROM season_stats WHERE season_id = ? AND player_key = ?")
    .get(seasonId, key) as StatsRow;

  const isWin = input.result !== "draw" && input.winnerKey === key;
  const isDraw = input.result === "draw";
  const nextStreak = isWin ? row.current_streak + 1 : 0;
  const nextBest = Math.max(row.best_streak, nextStreak);
  // Only a real first-to-5 win sets a fastest win. A cap win (for example
  // 4-3 at 180 s) is a win, but its duration says nothing about speed.
  const isFirstToFive = isWin && score === 5;
  const nextFastest = isFirstToFive
    ? row.fastest_win_seconds === null
      ? input.durationSeconds
      : Math.min(row.fastest_win_seconds, input.durationSeconds)
    : row.fastest_win_seconds;

  db.query(
    `UPDATE season_stats SET
       points = ?, wins = ?, losses = ?, draws = ?, matches = ?,
       eliminations = ?, deaths = ?, current_streak = ?, best_streak = ?,
       fastest_win_seconds = ?, updated_at = ?
     WHERE season_id = ? AND player_key = ?`,
  ).run(
    row.points + (isWin ? 3 : isDraw ? 1 : 0),
    row.wins + (isWin ? 1 : 0),
    row.losses + (!isWin && !isDraw ? 1 : 0),
    row.draws + (isDraw ? 1 : 0),
    row.matches + 1,
    row.eliminations + score,
    row.deaths + opponentScore,
    nextStreak,
    nextBest,
    nextFastest,
    now,
    seasonId,
    key,
  );
}

function addResultToCareer(
  db: Database,
  key: string,
  input: ValidatedMatch,
  score: number,
  opponentScore: number,
  now: string,
): void {
  ensureCareerStats(db, key, now);
  const row = db
    .query("SELECT * FROM career_stats WHERE player_key = ?")
    .get(key) as CareerRow;

  const isWin = input.result !== "draw" && input.winnerKey === key;
  const isDraw = input.result === "draw";
  const nextStreak = isWin ? row.current_streak + 1 : 0;
  const nextBest = Math.max(row.best_streak, nextStreak);
  // Only a real first-to-5 win sets a fastest win. A cap win (for example
  // 4-3 at 180 s) is a win, but its duration says nothing about speed.
  const isFirstToFive = isWin && score === 5;
  const nextFastest = isFirstToFive
    ? row.fastest_win_seconds === null
      ? input.durationSeconds
      : Math.min(row.fastest_win_seconds, input.durationSeconds)
    : row.fastest_win_seconds;

  db.query(
    `UPDATE career_stats SET
       points = ?, wins = ?, losses = ?, draws = ?, matches = ?,
       eliminations = ?, deaths = ?, current_streak = ?, best_streak = ?,
       fastest_win_seconds = ?, updated_at = ?
     WHERE player_key = ?`,
  ).run(
    row.points + (isWin ? 3 : isDraw ? 1 : 0),
    row.wins + (isWin ? 1 : 0),
    row.losses + (!isWin && !isDraw ? 1 : 0),
    row.draws + (isDraw ? 1 : 0),
    row.matches + 1,
    row.eliminations + score,
    row.deaths + opponentScore,
    nextStreak,
    nextBest,
    nextFastest,
    now,
    key,
  );
}

export function recordMatch(db: Database, input: ValidatedMatch): MatchResponse {
  const now = nowIso();

  const record = db.transaction(() => {
    getSeason(db, input.season);

    const duplicate = db
      .query("SELECT 1 FROM matches WHERE match_id = ?")
      .get(input.matchId);
    if (duplicate) {
      throw new ApiError(409, "duplicate_match", `Match ${input.matchId} already exists.`);
    }

    upsertPlayer(db, input.playerA.key, input.playerA.handle, now);
    upsertPlayer(db, input.playerB.key, input.playerB.handle, now);

    db.query(
      `INSERT INTO matches (
         match_id, season_id, player_a_key, player_b_key,
         player_a_score, player_b_score, winner_key, result,
         duration_seconds, course, ended_at, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      input.matchId,
      input.season,
      input.playerA.key,
      input.playerB.key,
      input.playerA.score,
      input.playerB.score,
      input.winnerKey,
      input.result,
      input.durationSeconds,
      input.course,
      input.endedAt,
      now,
    );

    addResultToSeason(
      db,
      input.season,
      input.playerA.key,
      input,
      input.playerA.score,
      input.playerB.score,
      now,
    );
    addResultToSeason(
      db,
      input.season,
      input.playerB.key,
      input,
      input.playerB.score,
      input.playerA.score,
      now,
    );
    addResultToCareer(db, input.playerA.key, input, input.playerA.score, input.playerB.score, now);
    addResultToCareer(db, input.playerB.key, input, input.playerB.score, input.playerA.score, now);
  });

  record();

  return {
    match: {
      matchId: input.matchId,
      season: input.season,
      result: input.result,
      winnerKey: input.winnerKey,
      scoreA: input.playerA.score,
      scoreB: input.playerB.score,
      course: input.course,
      durationSeconds: input.durationSeconds,
      endedAt: input.endedAt,
    },
    leaderboard: getLeaderboard(db, input.season, "points", 100),
  };
}

export function getLeaderboard(
  db: Database,
  seasonId: number,
  board: Board,
  limit: number,
): Leaderboard {
  const season = getSeason(db, seasonId);
  const where = board === "fastest_win" ? "AND s.fastest_win_seconds IS NOT NULL" : "";
  const rows = db
    .query(
      `SELECT s.player_key, p.handle, s.points, s.wins, s.losses, s.draws,
              s.matches, s.eliminations, s.deaths, s.best_streak,
              s.fastest_win_seconds, s.updated_at
       FROM season_stats s
       JOIN players p ON p.player_key = s.player_key
       WHERE s.season_id = ? ${where}
       ORDER BY ${BOARD_ORDER[board]}
       LIMIT ?`,
    )
    .all(seasonId, limit) as LeaderboardDbRow[];

  const mapped: LeaderboardRow[] = rows.map((row, index) => ({
    rank: index + 1,
    playerKey: row.player_key,
    handle: row.handle,
    points: row.points,
    wins: row.wins,
    losses: row.losses,
    draws: row.draws,
    matches: row.matches,
    eliminations: row.eliminations,
    deaths: row.deaths,
    kd: kd(row.eliminations, row.deaths),
    bestStreak: row.best_streak,
    fastestWinSeconds: row.fastest_win_seconds,
  }));

  const updatedAt = rows.reduce(
    (latest, row) => (row.updated_at > latest ? row.updated_at : latest),
    "",
  );

  return {
    season: { id: season.id, name: season.name },
    board,
    limit,
    updatedAt: updatedAt || nowIso(),
    rows: mapped,
  };
}

export interface PlayerRemoval {
  /** Match rows that referenced the player. They stay as an audit trail. */
  matches: number;
  seasonStats: number;
  careerStats: number;
  players: number;
}

/**
 * Remove a player on request. The profile and both stat rows are deleted. Match
 * rows stay as an audit trail, but every reference to the player becomes an
 * opaque tombstone. The tombstone prefix uses `~`, which the public player-key
 * validation rejects, so a real submission can never collide with one.
 */
export function removePlayer(db: Database, key: string): PlayerRemoval {
  const remove = db.transaction(() => {
    const player = db
      .query("SELECT player_key FROM players WHERE player_key = ?")
      .get(key) as { player_key: string } | undefined;

    if (!player) {
      throw new ApiError(404, "unknown_player", `Player ${key} does not exist.`);
    }

    const referenced = db
      .query(
        `SELECT COUNT(*) AS count FROM matches
         WHERE player_a_key = ? OR player_b_key = ? OR winner_key = ?`,
      )
      .get(key, key, key) as { count: number };

    if (referenced.count > 0) {
      let tombstone = "";
      do {
        tombstone = `~deleted~${randomUUID()}`;
      } while (db.query("SELECT 1 FROM players WHERE player_key = ?").get(tombstone));

      const now = nowIso();
      db.query(
        `INSERT INTO players (player_key, handle, created_at, updated_at)
         VALUES (?, NULL, ?, ?)`,
      ).run(tombstone, now, now);

      db.query("UPDATE matches SET player_a_key = ? WHERE player_a_key = ?").run(
        tombstone,
        key,
      );
      db.query("UPDATE matches SET player_b_key = ? WHERE player_b_key = ?").run(
        tombstone,
        key,
      );
      db.query("UPDATE matches SET winner_key = ? WHERE winner_key = ?").run(
        tombstone,
        key,
      );
    }

    const seasonStats = db
      .query("DELETE FROM season_stats WHERE player_key = ?")
      .run(key);
    const careerStats = db
      .query("DELETE FROM career_stats WHERE player_key = ?")
      .run(key);
    const players = db.query("DELETE FROM players WHERE player_key = ?").run(key);

    return {
      matches: referenced.count,
      seasonStats: seasonStats.changes,
      careerStats: careerStats.changes,
      players: players.changes,
    };
  });

  return remove();
}

export function getPlayer(db: Database, key: string): PlayerResponse {
  const player = db
    .query("SELECT * FROM players WHERE player_key = ?")
    .get(key) as
    | { player_key: string; handle: string | null; created_at: string; updated_at: string }
    | undefined;

  if (!player) {
    throw new ApiError(404, "unknown_player", `Player ${key} does not exist.`);
  }

  const career = db
    .query("SELECT * FROM career_stats WHERE player_key = ?")
    .get(key) as CareerRow | undefined;

  const seasons = db
    .query(
      `SELECT ss.*, s.name AS season_name
       FROM season_stats ss
       JOIN seasons s ON s.id = ss.season_id
       WHERE ss.player_key = ?
       ORDER BY ss.season_id DESC`,
    )
    .all(key) as Array<StatsRow & { season_name: string }>;

  return {
    player: {
      playerKey: player.player_key,
      handle: player.handle,
      createdAt: player.created_at,
      updatedAt: player.updated_at,
    },
    career: career
      ? statsView(career)
      : {
          points: 0,
          wins: 0,
          losses: 0,
          draws: 0,
          matches: 0,
          eliminations: 0,
          deaths: 0,
          kd: 0,
          bestStreak: 0,
          fastestWinSeconds: null,
        },
    seasons: seasons.map((row) => ({
      ...statsView(row),
      season: row.season_id,
      seasonName: row.season_name,
    })),
  };
}
