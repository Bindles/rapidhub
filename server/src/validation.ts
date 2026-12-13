import {
  BOARDS,
  SCOPES,
  type Board,
  type MatchInput,
  type Scope,
  type SeasonInput,
  type SubmissionInput,
  type ValidatedMatch,
} from "./types";

export const MAX_BODY_BYTES = 64 * 1024;
export const MAX_SUBMISSION_BODY_BYTES = 4 * 1024 * 1024;
export const MAX_SCREENSHOT_BYTES = 2 * 1024 * 1024;
export const CAP_SECONDS = 180;

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(
  value: unknown,
  field: string,
  maxLength: number,
): string {
  if (typeof value !== "string") {
    throw new ApiError(400, "invalid_body", `${field} must be a string.`);
  }
  const text = value.trim();
  if (text.length === 0 || text.length > maxLength) {
    throw new ApiError(
      400,
      "invalid_body",
      `${field} must be 1-${maxLength} characters.`,
    );
  }
  if (/[\u0000-\u001f\u007f]/.test(text)) {
    throw new ApiError(400, "invalid_body", `${field} contains control characters.`);
  }
  return text;
}

function optionalString(
  value: unknown,
  field: string,
  maxLength: number,
): string | undefined {
  if (value === undefined || value === null) return undefined;
  return requiredString(value, field, maxLength);
}

function optionalDate(value: unknown, field: string): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ApiError(400, "invalid_body", `${field} must be an ISO date string.`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, "invalid_body", `${field} must be a valid date.`);
  }
  return date.toISOString();
}

function integerInRange(
  value: unknown,
  field: string,
  min: number,
  max: number,
): number {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new ApiError(400, "invalid_body", `${field} must be an integer.`);
  }
  if (value < min || value > max) {
    throw new ApiError(
      400,
      "invalid_body",
      `${field} must be between ${min} and ${max}.`,
    );
  }
  return value;
}

function parsePlayer(value: unknown, field: string) {
  if (!isRecord(value)) {
    throw new ApiError(400, "invalid_body", `${field} must be an object.`);
  }

  const key = requiredString(value.key, `${field}.key`, 128);
  if (!/^[A-Za-z0-9._:-]+$/.test(key)) {
    throw new ApiError(
      400,
      "invalid_player_key",
      `${field}.key may use letters, numbers, dot, colon, underscore and hyphen.`,
    );
  }

  const handle = optionalString(value.handle, `${field}.handle`, 32);
  const score = integerInRange(value.score, `${field}.score`, 0, 5);

  return { key, handle, score };
}

function decideResult(
  scoreA: number,
  scoreB: number,
  durationSeconds: number,
): Pick<ValidatedMatch, "result" | "winnerKey"> {
  if (scoreA === 5 && scoreB === 5) {
    throw new ApiError(
      400,
      "invalid_score",
      "Both players cannot reach 5. Reject this match.",
    );
  }

  if (scoreA === 5) return { result: "a", winnerKey: null };
  if (scoreB === 5) return { result: "b", winnerKey: null };

  if (durationSeconds < CAP_SECONDS) {
    throw new ApiError(
      400,
      "invalid_score",
      `A match that does not reach 5 must reach the ${CAP_SECONDS}-second cap.`,
    );
  }

  if (scoreA === scoreB) return { result: "draw", winnerKey: null };
  return scoreA > scoreB
    ? { result: "a", winnerKey: null }
    : { result: "b", winnerKey: null };
}

export function parseMatchInput(raw: unknown): ValidatedMatch {
  if (!isRecord(raw)) {
    throw new ApiError(400, "invalid_body", "Body must be a JSON object.");
  }

  const matchId = requiredString(raw.matchId, "matchId", 128);
  if (!/^[A-Za-z0-9._:-]+$/.test(matchId)) {
    throw new ApiError(
      400,
      "invalid_match_id",
      "matchId may use letters, numbers, dot, colon, underscore and hyphen.",
    );
  }

  const season = integerInRange(raw.season, "season", 1, 1_000_000);
  const playerA = parsePlayer(raw.playerA, "playerA");
  const playerB = parsePlayer(raw.playerB, "playerB");

  if (playerA.key === playerB.key) {
    throw new ApiError(400, "invalid_body", "The two players must be different.");
  }

  const durationSeconds = integerInRange(
    raw.durationSeconds,
    "durationSeconds",
    0,
    3600,
  );
  const course =
    optionalString(raw.course, "course", 80) ?? "Unknown course";
  const endedAt = optionalDate(raw.endedAt, "endedAt") ?? new Date().toISOString();

  const decision = decideResult(playerA.score, playerB.score, durationSeconds);
  const winnerKey =
    decision.result === "a"
      ? playerA.key
      : decision.result === "b"
        ? playerB.key
        : null;

  return {
    matchId,
    season,
    playerA,
    playerB,
    durationSeconds,
    course,
    endedAt,
    result: decision.result,
    winnerKey,
  };
}

export function parseSeasonInput(raw: unknown): SeasonInput {
  if (!isRecord(raw)) {
    throw new ApiError(400, "invalid_body", "Body must be a JSON object.");
  }

  const name = requiredString(raw.name, "name", 64);
  const id =
    raw.id === undefined
      ? undefined
      : integerInRange(raw.id, "id", 1, 1_000_000_000);

  if (raw.active !== undefined && typeof raw.active !== "boolean") {
    throw new ApiError(400, "invalid_body", "active must be a boolean.");
  }

  return {
    id,
    name,
    active: raw.active === true,
    startsAt: optionalDate(raw.startsAt, "startsAt"),
    endsAt: optionalDate(raw.endsAt, "endsAt"),
  };
}

export interface LeaderboardQuery {
  board: Board;
  scope: Scope;
  season?: number;
  limit: number;
}

export function parseLeaderboardQuery(url: URL): LeaderboardQuery {
  const scopeValue = url.searchParams.get("scope") ?? "season";
  if (!SCOPES.includes(scopeValue as Scope)) {
    throw new ApiError(
      400,
      "invalid_scope",
      `scope must be one of: ${SCOPES.join(", ")}.`,
    );
  }

  const boardValue = url.searchParams.get("board") ?? "points";
  if (!BOARDS.includes(boardValue as Board)) {
    throw new ApiError(
      400,
      "invalid_board",
      `board must be one of: ${BOARDS.join(", ")}.`,
    );
  }

  const seasonValue = url.searchParams.get("season");
  let season: number | undefined;
  if (seasonValue !== null && seasonValue !== "") {
    if (!/^\d+$/.test(seasonValue)) {
      throw new ApiError(400, "invalid_season", "season must be a positive integer.");
    }
    season = Number(seasonValue);
    if (!Number.isSafeInteger(season) || season < 1) {
      throw new ApiError(400, "invalid_season", "season must be a positive integer.");
    }
  }

  const limitValue = url.searchParams.get("limit");
  let limit = 50;
  if (limitValue !== null && limitValue !== "") {
    if (!/^\d+$/.test(limitValue)) {
      throw new ApiError(400, "invalid_limit", "limit must be an integer from 1 to 100.");
    }
    limit = Number(limitValue);
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      throw new ApiError(400, "invalid_limit", "limit must be an integer from 1 to 100.");
    }
  }

  return {
    board: boardValue as Board,
    scope: scopeValue as Scope,
    season,
    limit,
  };
}

function screenshotMime(value: unknown): { mime: SubmissionInput["screenshot"]["mime"]; data: Uint8Array } {
  if (typeof value !== "string") {
    throw new ApiError(400, "invalid_screenshot", "screenshot must be a data URL.");
  }
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!match) {
    throw new ApiError(
      400,
      "invalid_screenshot",
      "screenshot must be a PNG, JPEG or WebP data URL.",
    );
  }

  const mime = match[1] as SubmissionInput["screenshot"]["mime"];
  let data: Uint8Array;
  try {
    data = Uint8Array.from(Buffer.from(match[2], "base64"));
  } catch {
    throw new ApiError(400, "invalid_screenshot", "screenshot is not valid base64.");
  }
  if (data.byteLength === 0 || data.byteLength > MAX_SCREENSHOT_BYTES) {
    throw new ApiError(
      413,
      "screenshot_too_large",
      `screenshot must be 1 byte to ${MAX_SCREENSHOT_BYTES / 1024 / 1024} MB.`,
    );
  }

  const isPng =
    data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47;
  const isJpeg = data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
  const isWebp =
    data[0] === 0x52 &&
    data[1] === 0x49 &&
    data[2] === 0x46 &&
    data[3] === 0x46 &&
    data[8] === 0x57 &&
    data[9] === 0x45 &&
    data[10] === 0x42 &&
    data[11] === 0x50;
  if (
    (mime === "image/png" && !isPng) ||
    (mime === "image/jpeg" && !isJpeg) ||
    (mime === "image/webp" && !isWebp)
  ) {
    throw new ApiError(400, "invalid_screenshot", "screenshot data does not match its type.");
  }

  return { mime, data };
}

function normalizeHandle(handle: string): string {
  return handle.normalize("NFKC").replace(/\s+/g, " ").trim();
}

export function parseSubmissionInput(raw: unknown): SubmissionInput {
  if (!isRecord(raw)) {
    throw new ApiError(400, "invalid_body", "Body must be a JSON object.");
  }

  const season = integerInRange(raw.season, "season", 1, 1_000_000);
  const playerHandle = normalizeHandle(requiredString(raw.playerHandle, "playerHandle", 32));
  const opponentHandle = normalizeHandle(requiredString(raw.opponentHandle, "opponentHandle", 32));
  if (playerHandle.length < 2) {
    throw new ApiError(400, "invalid_body", "playerHandle must be 2-32 characters.");
  }
  if (opponentHandle.length < 2) {
    throw new ApiError(400, "invalid_body", "opponentHandle must be 2-32 characters.");
  }
  if (playerHandle.toLowerCase() === opponentHandle.toLowerCase()) {
    throw new ApiError(400, "invalid_body", "The two handles must be different.");
  }

  const playerScore = integerInRange(raw.playerScore, "playerScore", 0, 5);
  const opponentScore = integerInRange(raw.opponentScore, "opponentScore", 0, 5);
  const durationSeconds = integerInRange(
    raw.durationSeconds,
    "durationSeconds",
    0,
    3600,
  );
  // This reuses the match rule: both 5 is impossible, and a below-5 result
  // must have reached the 180-second cap.
  decideResult(playerScore, opponentScore, durationSeconds);

  const course = optionalString(raw.course, "course", 80) ?? "Unknown course";
  const note = optionalString(raw.note, "note", 200);
  const screenshot = screenshotMime(raw.screenshot);

  return {
    season,
    playerHandle,
    opponentHandle,
    playerScore,
    opponentScore,
    durationSeconds,
    course,
    note,
    screenshot,
  };
}

export async function readJson(
  req: Request,
  maxBytes = MAX_BODY_BYTES,
): Promise<unknown> {
  const contentType = req.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new ApiError(415, "unsupported_media_type", "Use Content-Type: application/json.");
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (contentLength > maxBytes) {
    throw new ApiError(
      413,
      "body_too_large",
      `Body is larger than ${Math.round(maxBytes / 1024)} KB.`,
    );
  }

  const text = await req.text();
  if (text.length > maxBytes) {
    throw new ApiError(
      413,
      "body_too_large",
      `Body is larger than ${Math.round(maxBytes / 1024)} KB.`,
    );
  }
  if (text.trim().length === 0) {
    throw new ApiError(400, "invalid_json", "Body must be JSON.");
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError(400, "invalid_json", "Body must be valid JSON.");
  }
}

export function assertRecord(value: unknown): asserts value is Record<string, unknown> {
  if (!isRecord(value)) {
    throw new ApiError(400, "invalid_body", "Body must be a JSON object.");
  }
}
