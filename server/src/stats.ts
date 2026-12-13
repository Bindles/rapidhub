import type { Database } from "bun:sqlite";
import { randomUUID } from "node:crypto";
import {
  type Board,
  type CareerRow,
  type Leaderboard,
  type LeaderboardQuery,
  type LeaderboardRow,
  type MatchResponse,
  type PlayerResponse,
  type RecentMatch,
  type SeasonInput,
  type SeasonRow,
  type SeasonView,
  type StatsRow,
  type StatsView,
  type ValidatedMatch,
} from "./types";
import { ApiError } from "./validation";
import { nowIso } from "./db";

interface RecentMatchRow {
  match_id: string;
  season_id: number;
  season_name: string;
  player_a_key: string;
  player_b_key: string;
  player_a_score: number;
  player_b_score: number;
  winner_key: string | null;
  result: "a" | "b" | "draw";
  course: string;
  duration_seconds: number;
  ended_at: string;
  a_handle: string | null;
  b_handle: string | null;
}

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
  mvp: number;
  time_played_seconds: number;
  play_streak: number;
  current_streak: number;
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
  kd: `CASE WHEN s.deaths = 0 THEN s.eliminations
         ELSE CAST(s.eliminations AS REAL) / s.deaths END DESC,
       s.points DESC, s.player_key ASC`,
  best_streak: "s.best_streak DESC, s.wins DESC, s.player_key ASC",
  mvp: "s.mvp DESC, s.wins DESC, s.player_key ASC",
  time_played: "s.time_played_seconds DESC, s.matches DESC, s.player_key ASC",
  fastest_win: "s.fastest_win_seconds ASC, s.points DESC, s.player_key ASC",
  matches: "s.matches DESC, s.points DESC, s.player_key ASC",
};

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function kd(eliminations: number, deaths: number): number {
  return deaths === 0 ? eliminations : round2(eliminations / deaths);
}

function winRate(wins: number, matches: number): number {
  return matches === 0 ? 0 : round2((wins / matches) * 100);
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
    winRate: winRate(row.wins, row.matches),
    bestStreak: row.best_streak,
    currentStreak: row.current_streak,
    mvp: row.mvp,
    // A 1v1 match has no team, so there is no assist to credit. The field is
    // kept on the card because Bullseye's shared card shows it.
    winAssists: 0,
    playStreak: row.play_streak,
    timePlayedSeconds: row.time_played_seconds,
    fastestWinSeconds: row.fastest_win_seconds,
  };
}

function emptyStats(): StatsView {
  return {
    points: 0,
    wins: 0,
    losses: 0,
    draws: 0,
    matches: 0,
    eliminations: 0,
    deaths: 0,
    kd: 0,
    winRate: 0,
    bestStreak: 0,
    currentStreak: 0,
    mvp: 0,
    winAssists: 0,
    playStreak: 0,
    timePlayedSeconds: 0,
    fastestWinSeconds: null,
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

function dayOf(iso: string): string {
  return iso.slice(0, 10);
}

function previousDay(day: string): string {
  const date = new Date(`${day}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

/**
 * A playstreak counts consecutive UTC days with at least one match. Several
 * matches on one day keep the same streak.
 */
function nextPlayStreak(
  row: { play_streak: number; last_played_date: string | null },
  endedAt: string,
): { playStreak: number; lastPlayedDate: string } {
  const day = dayOf(endedAt);
  // A backfilled match must not move the last-played date backwards and cut a
  // live playstreak. ISO date strings compare safely.
  if (row.last_played_date && day < row.last_played_date) {
    return { playStreak: row.play_streak, lastPlayedDate: row.last_played_date };
  }
  if (row.last_played_date === day) {
    return { playStreak: row.play_streak, lastPlayedDate: day };
  }
  if (row.last_played_date === previousDay(day)) {
    return { playStreak: row.play_streak + 1, lastPlayedDate: day };
  }
  return { playStreak: 1, lastPlayedDate: day };
}

/**
 * MVP is a dominant win: the winner allowed 0 or 1 points. In 1v1 there is no
 * separate vote, so this is the only repeatable definition.
 */
function isMvp(isWin: boolean, opponentScore: number): boolean {
  return isWin && opponentScore <= 1;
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
  const streak = nextPlayStreak(row, input.endedAt);

  db.query(
    `UPDATE season_stats SET
       points = ?, wins = ?, losses = ?, draws = ?, matches = ?,
       eliminations = ?, deaths = ?, current_streak = ?, best_streak = ?,
       mvp = ?, time_played_seconds = ?, play_streak = ?, last_played_date = ?,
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
    row.mvp + (isMvp(isWin, opponentScore) ? 1 : 0),
    row.time_played_seconds + input.durationSeconds,
    streak.playStreak,
    streak.lastPlayedDate,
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
  const streak = nextPlayStreak(row, input.endedAt);

  db.query(
    `UPDATE career_stats SET
       points = ?, wins = ?, losses = ?, draws = ?, matches = ?,
       eliminations = ?, deaths = ?, current_streak = ?, best_streak = ?,
       mvp = ?, time_played_seconds = ?, play_streak = ?, last_played_date = ?,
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
    row.mvp + (isMvp(isWin, opponentScore) ? 1 : 0),
    row.time_played_seconds + input.durationSeconds,
    streak.playStreak,
    streak.lastPlayedDate,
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
    leaderboard: getLeaderboard(db, {
      season: input.season,
      board: "points",
      scope: "season",
      limit: 100,
    }),
  };
}

export function getLeaderboard(db: Database, query: LeaderboardQuery): Leaderboard {
  const isCareer = query.scope === "career";
  const seasonId = isCareer ? null : (query.season ?? activeSeasonId(db));
  const season = seasonId === null ? null : getSeason(db, seasonId);
  const conditions: string[] = [];
  if (!isCareer) conditions.push("s.season_id = ?");
  if (query.board === "fastest_win") conditions.push("s.fastest_win_seconds IS NOT NULL");
  const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
  const table = isCareer ? "career_stats" : "season_stats";
  const rows = db
    .query(
      `SELECT s.player_key, p.handle, s.points, s.wins, s.losses, s.draws,
              s.matches, s.eliminations, s.deaths, s.mvp, s.time_played_seconds,
              s.play_streak, s.current_streak, s.best_streak,
              s.fastest_win_seconds, s.updated_at
       FROM ${table} s
       JOIN players p ON p.player_key = s.player_key
       ${where}
       ORDER BY ${BOARD_ORDER[query.board]}
       LIMIT ?`,
    )
    .all(...(isCareer ? [query.limit] : [seasonId, query.limit])) as LeaderboardDbRow[];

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
    winRate: winRate(row.wins, row.matches),
    bestStreak: row.best_streak,
    currentStreak: row.current_streak,
    mvp: row.mvp,
    winAssists: 0,
    playStreak: row.play_streak,
    timePlayedSeconds: row.time_played_seconds,
    fastestWinSeconds: row.fastest_win_seconds,
  }));

  const updatedAt = rows.reduce(
    (latest, row) => (row.updated_at > latest ? row.updated_at : latest),
    "",
  );

  return {
    scope: query.scope,
    season: season ? { id: season.id, name: season.name } : null,
    board: query.board,
    limit: query.limit,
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

    // The Discord link is personal data too, and it must not outlive the card.
    db.query("DELETE FROM discord_links WHERE player_key = ?").run(key);

    // The submitted screenshot is evidence, but the handle is personal data.
    db.query("UPDATE submissions SET player_handle = 'Removed player' WHERE player_key = ?").run(
      key,
    );
    db.query("UPDATE submissions SET opponent_handle = 'Removed player' WHERE opponent_key = ?").run(
      key,
    );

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

function seasonPlacement(db: Database, seasonId: number, row: StatsRow): number {
  const result = db
    .query(
      `SELECT COUNT(*) + 1 AS placement
       FROM season_stats
       WHERE season_id = ?
         AND (
           points > ?
           OR (points = ? AND (
             wins > ?
             OR (wins = ? AND player_key < ?)
           ))
         )`,
    )
    .get(
      seasonId,
      row.points,
      row.points,
      row.wins,
      row.wins,
      row.player_key,
    ) as { placement: number };
  return result.placement;
}

/**
 * Look a player up by key or by handle. Handles are not unique in old data, so
 * the newest profile wins. Returns null when nothing matches; the HTTP routes
 * keep using getPlayer and its 404.
 */
export function findPlayer(db: Database, query: string): PlayerResponse | null {
  const value = query.trim();
  if (value.length === 0) return null;

  const byKey = db
    .query("SELECT player_key FROM players WHERE player_key = ?")
    .get(value) as { player_key: string } | undefined;
  if (byKey) return getPlayer(db, byKey.player_key);

  const byHandle = db
    .query(
      `SELECT player_key FROM players
       WHERE handle IS NOT NULL AND lower(handle) = lower(?)
       ORDER BY updated_at DESC LIMIT 1`,
    )
    .get(value) as { player_key: string } | undefined;
  return byHandle ? getPlayer(db, byHandle.player_key) : null;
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

  const activeId = activeSeasonId(db);
  const active = getSeason(db, activeId);
  const activeRow = seasons.find((row) => row.season_id === activeId);
  const seasonsWithPlacement = seasons.map((row) => ({
    ...statsView(row),
    season: row.season_id,
    seasonName: row.season_name,
    placement: seasonPlacement(db, row.season_id, row),
  }));

  const recentRow = db
    .query(
      `SELECT m.match_id, m.season_id, s.name AS season_name,
              m.player_a_key, m.player_b_key, m.player_a_score, m.player_b_score,
              m.winner_key, m.result, m.course, m.duration_seconds, m.ended_at,
              pa.handle AS a_handle, pb.handle AS b_handle
       FROM matches m
       JOIN seasons s ON s.id = m.season_id
       LEFT JOIN players pa ON pa.player_key = m.player_a_key
       LEFT JOIN players pb ON pb.player_key = m.player_b_key
       WHERE m.player_a_key = ? OR m.player_b_key = ?
       ORDER BY m.ended_at DESC, m.created_at DESC
       LIMIT 1`,
    )
    .get(key, key) as RecentMatchRow | undefined;

  let recentMatch: RecentMatch | null = null;
  if (recentRow) {
    const isA = recentRow.player_a_key === key;
    recentMatch = {
      matchId: recentRow.match_id,
      season: { id: recentRow.season_id, name: recentRow.season_name },
      course: recentRow.course,
      durationSeconds: recentRow.duration_seconds,
      endedAt: recentRow.ended_at,
      scoreFor: isA ? recentRow.player_a_score : recentRow.player_b_score,
      scoreAgainst: isA ? recentRow.player_b_score : recentRow.player_a_score,
      result:
        recentRow.winner_key === key
          ? "win"
          : recentRow.result === "draw"
            ? "draw"
            : "loss",
      opponent: {
        key: isA ? recentRow.player_b_key : recentRow.player_a_key,
        handle: isA ? recentRow.b_handle : recentRow.a_handle,
      },
    };
  }

  return {
    player: {
      playerKey: player.player_key,
      handle: player.handle,
      createdAt: player.created_at,
      updatedAt: player.updated_at,
    },
    season: { id: active.id, name: active.name },
    placement: activeRow
      ? (seasonsWithPlacement.find((row) => row.season === activeId)?.placement ?? null)
      : null,
    career: career ? statsView(career) : emptyStats(),
    seasons: seasonsWithPlacement,
    recentMatch,
  };
}
