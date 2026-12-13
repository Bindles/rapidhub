import type { Database } from "bun:sqlite";
import { createHash, randomBytes } from "node:crypto";
import { nowIso } from "./db";
import { getSeason, recordMatch } from "./stats";
import {
  type MatchResponse,
  type SubmissionInput,
  type SubmissionList,
  type SubmissionRow,
  type SubmissionStatus,
  type SubmissionView,
} from "./types";
import { ApiError, parseMatchInput } from "./validation";

/**
 * A web submission has no account system. The handle maps to a stable,
 * opaque key so the same player keeps one card across submissions and
 * seasons. Staff still check the screenshot before the result counts.
 */
export function handleKey(handle: string): string {
  const normalized = handle.normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase();
  const digest = createHash("sha256").update(normalized).digest("hex").slice(0, 16);
  return `web:${digest}`;
}

function rowToView(row: SubmissionRow, hasScreenshot: boolean): SubmissionView {
  return {
    id: row.id,
    status: row.status,
    season: { id: row.season_id, name: row.season_name },
    player: { key: row.player_key, handle: row.player_handle },
    opponent: { key: row.opponent_key, handle: row.opponent_handle },
    playerScore: row.player_score,
    opponentScore: row.opponent_score,
    durationSeconds: row.duration_seconds,
    course: row.course,
    note: row.note,
    submittedAt: row.submitted_at,
    reviewedAt: row.reviewed_at,
    reviewerNote: row.reviewer_note,
    matchId: row.match_id,
    hasScreenshot,
  };
}

const SELECT_SUBMISSION = `
  SELECT s.*, seasons.name AS season_name
  FROM submissions s
  JOIN seasons ON seasons.id = s.season_id
`;

export function getSubmission(db: Database, id: string): SubmissionView {
  const row = db
    .query(`${SELECT_SUBMISSION} WHERE s.id = ?`)
    .get(id) as SubmissionRow | undefined;
  if (!row) {
    throw new ApiError(404, "unknown_submission", `Submission ${id} does not exist.`);
  }
  const image = db
    .query("SELECT 1 FROM submission_images WHERE submission_id = ?")
    .get(id);
  return rowToView(row, Boolean(image));
}

export function createSubmission(db: Database, input: SubmissionInput): SubmissionView {
  getSeason(db, input.season);
  const playerKey = handleKey(input.playerHandle);
  const opponentKey = handleKey(input.opponentHandle);
  if (playerKey === opponentKey) {
    throw new ApiError(400, "invalid_body", "The two handles must be different.");
  }

  let id = "";
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = randomBytes(6).toString("hex");
    const existing = db
      .query("SELECT 1 FROM submissions WHERE id = ?")
      .get(candidate);
    if (!existing) {
      id = candidate;
      break;
    }
  }
  if (!id) {
    throw new ApiError(500, "submission_id_failed", "Could not create a submission id.");
  }

  const submittedAt = nowIso();
  const insert = db.transaction(() => {
    db.query(
      `INSERT INTO submissions (
         id, season_id, player_key, player_handle, opponent_key, opponent_handle,
         player_score, opponent_score, duration_seconds, course, note,
         status, submitted_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)`,
    ).run(
      id,
      input.season,
      playerKey,
      input.playerHandle,
      opponentKey,
      input.opponentHandle,
      input.playerScore,
      input.opponentScore,
      input.durationSeconds,
      input.course,
      input.note ?? null,
      submittedAt,
    );

    db.query(
      "INSERT INTO submission_images (submission_id, mime, bytes) VALUES (?, ?, ?)",
    ).run(id, input.screenshot.mime, input.screenshot.data);
  });
  insert();

  return getSubmission(db, id);
}

export function listSubmissions(
  db: Database,
  status?: SubmissionStatus,
): SubmissionList {
  const rows = db
    .query(
      `${SELECT_SUBMISSION}
       ${status ? "WHERE s.status = ?" : ""}
       ORDER BY CASE s.status WHEN 'pending' THEN 0 WHEN 'rejected' THEN 1 ELSE 2 END,
                s.submitted_at ASC
       LIMIT 100`,
    )
    .all(...(status ? [status] : [])) as SubmissionRow[];

  const counts = {
    pending: 0,
    verified: 0,
    rejected: 0,
  } satisfies Record<SubmissionStatus, number>;
  const countRows = db
    .query("SELECT status, COUNT(*) AS count FROM submissions GROUP BY status")
    .all() as Array<{ status: SubmissionStatus; count: number }>;
  for (const row of countRows) counts[row.status] = row.count;

  // Do not select image bytes for a list request. This set is enough to tell
  // the moderator which rows have evidence.
  const images = new Set(
    (
      db
        .query("SELECT submission_id FROM submission_images")
        .all() as Array<{ submission_id: string }>
    ).map((row) => row.submission_id),
  );

  return {
    submissions: rows.map((row) => rowToView(row, images.has(row.id))),
    counts,
  };
}

export function getSubmissionImage(
  db: Database,
  id: string,
): { mime: string; bytes: Uint8Array } {
  const row = db
    .query("SELECT mime, bytes FROM submission_images WHERE submission_id = ?")
    .get(id) as { mime: string; bytes: Uint8Array } | undefined;
  if (!row) {
    throw new ApiError(404, "unknown_screenshot", "This submission has no screenshot.");
  }
  return row;
}

export interface VerifyResult {
  submission: SubmissionView;
  match: MatchResponse;
}

export function verifySubmission(
  db: Database,
  id: string,
  reviewerNote?: string,
): VerifyResult {
  const row = db
    .query("SELECT * FROM submissions WHERE id = ?")
    .get(id) as
    | (SubmissionRow & { season_name?: string })
    | undefined;
  if (!row) {
    throw new ApiError(404, "unknown_submission", `Submission ${id} does not exist.`);
  }
  if (row.status !== "pending") {
    throw new ApiError(409, "already_reviewed", `Submission ${id} is already ${row.status}.`);
  }

  const matchId = `web-${row.id}`;
  const match = parseMatchInput({
    matchId,
    season: row.season_id,
    playerA: {
      key: row.player_key,
      handle: row.player_handle,
      score: row.player_score,
    },
    playerB: {
      key: row.opponent_key,
      handle: row.opponent_handle,
      score: row.opponent_score,
    },
    durationSeconds: row.duration_seconds,
    course: row.course,
    endedAt: row.submitted_at,
  });

  const recorded = recordMatch(db, match);
  const reviewedAt = nowIso();
  const cleanNote = reviewerNote?.trim().slice(0, 200) || null;
  const updated = db
    .query(
      `UPDATE submissions
       SET status = 'verified', match_id = ?, reviewed_at = ?, reviewer_note = ?
       WHERE id = ? AND status = 'pending'`,
    )
    .run(matchId, reviewedAt, cleanNote, id);

  if (updated.changes !== 1) {
    throw new ApiError(409, "already_reviewed", `Submission ${id} is already reviewed.`);
  }

  return { submission: getSubmission(db, id), match: recorded };
}

export function rejectSubmission(
  db: Database,
  id: string,
  reviewerNote?: string,
): SubmissionView {
  const row = db
    .query("SELECT status FROM submissions WHERE id = ?")
    .get(id) as { status: SubmissionStatus } | undefined;
  if (!row) {
    throw new ApiError(404, "unknown_submission", `Submission ${id} does not exist.`);
  }
  if (row.status !== "pending") {
    throw new ApiError(409, "already_reviewed", `Submission ${id} is already ${row.status}.`);
  }

  const reviewedAt = nowIso();
  const cleanNote = reviewerNote?.trim().slice(0, 200) || null;
  db.query(
    `UPDATE submissions
     SET status = 'rejected', reviewed_at = ?, reviewer_note = ?
     WHERE id = ? AND status = 'pending'`,
  ).run(reviewedAt, cleanNote, id);

  return getSubmission(db, id);
}
