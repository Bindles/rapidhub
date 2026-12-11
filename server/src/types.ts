export const BOARDS = [
  "points",
  "wins",
  "losses",
  "draws",
  "eliminations",
  "best_streak",
  "fastest_win",
  "matches",
] as const;

export type Board = (typeof BOARDS)[number];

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
  bestStreak: number;
  fastestWinSeconds: number | null;
}

export interface Leaderboard {
  season: { id: number; name: string };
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

export interface PlayerResponse {
  player: {
    playerKey: string;
    handle: string | null;
    createdAt: string;
    updatedAt: string;
  };
  career: StatsView;
  seasons: Array<StatsView & { season: number; seasonName: string }>;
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
  bestStreak: number;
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
