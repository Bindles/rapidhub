export const BOARDS = [
  "points",
  "wins",
  "eliminations",
  "kd",
  "best_streak",
  "mvp",
  "time_played",
  "fastest_win",
  "losses",
  "draws",
  "matches",
] as const;

export type Board = (typeof BOARDS)[number];

/**
 * The four Bullseye stat families. Each one runs as a season board and a
 * lifetime board, which makes the eight in-game boards. The extra ids in
 * BOARDS (kd, mvp, time_played, fastest_win) stay in the API for the card and
 * for older clients, but they are not one of the eight.
 */
export const MAIN_BOARDS = [
  "points",
  "wins",
  "eliminations",
  "best_streak",
] as const satisfies readonly Board[];

export const SCOPES = ["season", "career"] as const;
export type Scope = (typeof SCOPES)[number];

export type MatchResult = "a" | "b" | "draw";

export interface PlayerSubmission {
  key: string;
  handle?: string;
  score: number;
}

export interface MatchInput {
  matchId: string;
  season: number;
  playerA: PlayerSubmission;
  playerB: PlayerSubmission;
  durationSeconds: number;
  course: string;
  endedAt: string;
}

export interface ValidatedMatch extends MatchInput {
  result: MatchResult;
  winnerKey: string | null;
}

export interface SeasonInput {
  id?: number;
  name: string;
  active?: boolean;
  startsAt?: string | null;
  endsAt?: string | null;
}

export interface SeasonRow {
  id: number;
  name: string;
  active: number;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  match_count?: number;
}

export interface PlayerRow {
  player_key: string;
  handle: string | null;
  created_at: string;
  updated_at: string;
}

export interface StatsRow {
  season_id: number;
  player_key: string;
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
  last_played_date: string | null;
  best_streak: number;
  current_streak: number;
  fastest_win_seconds: number | null;
  updated_at: string;
}

export interface CareerRow {
  player_key: string;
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
  last_played_date: string | null;
  best_streak: number;
  current_streak: number;
  fastest_win_seconds: number | null;
  updated_at: string;
}

export interface LeaderboardRow {
  rank: number;
  playerKey: string;
  handle: string | null;
  points: number;
  wins: number;
  losses: number;
  draws: number;
  matches: number;
  eliminations: number;
  deaths: number;
  kd: number;
  winRate: number;
  bestStreak: number;
  currentStreak: number;
  mvp: number;
  winAssists: number;
  playStreak: number;
  timePlayedSeconds: number;
  fastestWinSeconds: number | null;
}

export interface Leaderboard {
  scope: Scope;
  season: { id: number; name: string } | null;
  board: Board;
  limit: number;
  updatedAt: string;
  rows: LeaderboardRow[];
}

export interface MatchResponse {
  match: {
    matchId: string;
    season: number;
    result: MatchResult;
    winnerKey: string | null;
    scoreA: number;
    scoreB: number;
    course: string;
    durationSeconds: number;
    endedAt: string;
  };
  leaderboard: Leaderboard;
}

export interface RecentMatch {
  matchId: string;
  season: { id: number; name: string };
  course: string;
  durationSeconds: number;
  endedAt: string;
  scoreFor: number;
  scoreAgainst: number;
  result: "win" | "loss" | "draw";
  opponent: { key: string; handle: string | null };
}

export interface PlayerResponse {
  player: {
    playerKey: string;
    handle: string | null;
    createdAt: string;
    updatedAt: string;
  };
  season: { id: number; name: string } | null;
  placement: number | null;
  career: StatsView;
  seasons: Array<StatsView & { season: number; seasonName: string; placement: number }>;
  recentMatch: RecentMatch | null;
}

export interface StatsView {
  points: number;
  wins: number;
  losses: number;
  draws: number;
  matches: number;
  eliminations: number;
  deaths: number;
  kd: number;
  winRate: number;
  bestStreak: number;
  currentStreak: number;
  mvp: number;
  winAssists: number;
  playStreak: number;
  timePlayedSeconds: number;
  fastestWinSeconds: number | null;
}

export interface SeasonView {
  id: number;
  name: string;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
  createdAt: string;
  matchCount: number;
}

export type SubmissionStatus = "pending" | "verified" | "rejected";

export interface SubmissionInput {
  season: number;
  playerHandle: string;
  opponentHandle: string;
  playerScore: number;
  opponentScore: number;
  durationSeconds: number;
  course: string;
  note?: string;
  screenshot: {
    mime: "image/png" | "image/jpeg" | "image/webp";
    data: Uint8Array;
  };
}

export interface SubmissionRow {
  id: string;
  season_id: number;
  season_name: string;
  player_key: string;
  player_handle: string;
  opponent_key: string;
  opponent_handle: string;
  player_score: number;
  opponent_score: number;
  duration_seconds: number;
  course: string;
  note: string | null;
  status: SubmissionStatus;
  match_id: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  reviewer_note: string | null;
}

export interface SubmissionView {
  id: string;
  status: SubmissionStatus;
  season: { id: number; name: string };
  player: { key: string; handle: string };
  opponent: { key: string; handle: string };
  playerScore: number;
  opponentScore: number;
  durationSeconds: number;
  course: string;
  note: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  reviewerNote: string | null;
  matchId: string | null;
  hasScreenshot: boolean;
}

export interface SubmissionList {
  submissions: SubmissionView[];
  counts: Record<SubmissionStatus, number>;
}

export interface LeaderboardQuery {
  board: Board;
  scope: Scope;
  season?: number;
  limit: number;
}
