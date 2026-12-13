import type { Database } from "bun:sqlite";
import { join, resolve } from "node:path";
import type { BackupStatus } from "./backup";
import { renderPlayerCard } from "./card";
import { nowIso } from "./db";
import { notifyVerifiedCard } from "./discord";
import { createRateLimiter } from "./rate-limit";
import {
  activeSeasonId,
  createSeason,
  getLeaderboard,
  getPlayer,
  listSeasons,
  recordMatch,
  removePlayer,
} from "./stats";
import {
  createSubmission,
  getSubmission,
  getSubmissionImage,
  listSubmissions,
  rejectSubmission,
  verifySubmission,
} from "./submissions";
import {
  ApiError,
  MAX_SUBMISSION_BODY_BYTES,
  parseLeaderboardQuery,
  parseMatchInput,
  parseSeasonInput,
  parseSubmissionInput,
  readJson,
} from "./validation";

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export const DEFAULT_POST_LIMIT_PER_MINUTE = 60;
export const DEFAULT_SUBMISSION_LIMIT_PER_MINUTE = 5;

const STATIC_FILES = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/styles.css", "styles.css"],
  ["/app.js", "app.js"],
  ["/admin", "admin.html"],
  ["/admin/", "admin.html"],
  ["/admin.js", "admin.js"],
  ["/board-names.js", "board-names.js"],
  ["/result-label.js", "result-label.js"],
  ["/submit", "submit.html"],
  ["/submit.html", "submit.html"],
  ["/submit.js", "submit.js"],
  ["/result", "result.html"],
  ["/result.html", "result.html"],
  ["/result.js", "result.js"],
  ["/player", "player.html"],
  ["/player.html", "player.html"],
  ["/player.js", "player.js"],
]);

function json(
  data: unknown,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...headers },
  });
}

function keyMatches(provided: string, expected: string): boolean {
  const a = new TextEncoder().encode(provided);
  const b = new TextEncoder().encode(expected);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function requireAuth(req: Request, apiKey: string): void {
  const provided = req.headers.get("x-api-key") ?? "";
  if (!keyMatches(provided, apiKey)) {
    throw new ApiError(401, "unauthorized", "A valid x-api-key header is required.");
  }
}

function playerKeyFromPath(path: string): string {
  const encoded = path.slice("/api/players/".length);
  if (encoded.length === 0) {
    throw new ApiError(404, "not_found", "Player key is required.");
  }

  let key: string;
  try {
    key = decodeURIComponent(encoded);
  } catch {
    throw new ApiError(400, "invalid_player_key", "Player key is not valid URL encoding.");
  }

  if (!/^[A-Za-z0-9._:-]{1,128}$/.test(key)) {
    throw new ApiError(
      400,
      "invalid_player_key",
      "Player key may use letters, numbers, dot, colon, underscore and hyphen.",
    );
  }
  return key;
}

function submissionRoute(path: string): { id: string; action?: string } | null {
  const match = /^\/api\/submissions\/([A-Za-z0-9_-]{6,32})(?:\/(screenshot|verify|reject))?$/.exec(
    path,
  );
  if (!match) return null;
  return { id: match[1], action: match[2] };
}

function reviewerNote(body: unknown): string | undefined {
  if (body === null || body === undefined) return undefined;
  if (typeof body !== "object" || Array.isArray(body)) {
    throw new ApiError(400, "invalid_body", "Body must be a JSON object.");
  }
  const value = (body as Record<string, unknown>).reviewerNote;
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") {
    throw new ApiError(400, "invalid_body", "reviewerNote must be a string.");
  }
  const note = value.trim();
  if (note.length > 200) {
    throw new ApiError(400, "invalid_body", "reviewerNote must be 200 characters or less.");
  }
  return note || undefined;
}

export interface RateLimitConfig {
  limit: number;
  windowMs: number;
}

export interface AppOptions {
  db: Database;
  apiKey: string;
  publicDir?: string;
  /** Write requests allowed per IP per window. Default: 60 per minute. */
  rateLimit?: RateLimitConfig;
  /** Public screenshot submissions allowed per IP per window. Default: 5. */
  submissionRateLimit?: RateLimitConfig;
  /** Optional Discord webhook for a verified card. Roles still need a bot. */
  discordWebhookUrl?: string;
  /** Backup state for GET /api/health. A stale copy makes the check fail. */
  backupStatus?: () => BackupStatus;
  /** Optional Discord bot hook: a verified card may grant a role. */
  onVerifiedPlayer?: (playerKey: string) => void;
}

/**
 * The second argument is the rate-limit key. It is `unknown` on purpose:
 * `Bun.serve({ fetch: app })` passes the Server object there, so the handler
 * only trusts a string.
 */
export type AppHandler = (req: Request, clientIp?: unknown) => Promise<Response>;

export function createApp(options: AppOptions): AppHandler {
  const { db, apiKey } = options;
  const publicDir = options.publicDir ?? resolve(import.meta.dir, "..", "public");
  const rateLimit = options.rateLimit ?? {
    limit: DEFAULT_POST_LIMIT_PER_MINUTE,
    windowMs: 60_000,
  };
  const limiter = createRateLimiter(rateLimit);
  const submissionRateLimit = options.submissionRateLimit ?? {
    limit: DEFAULT_SUBMISSION_LIMIT_PER_MINUTE,
    windowMs: 60_000,
  };
  const submissionLimiter = createRateLimiter(submissionRateLimit);

  async function serveStatic(pathname: string): Promise<Response> {
    const name = STATIC_FILES.get(pathname);
    if (!name) {
      return json({ error: { code: "not_found", message: "Not found." } }, 404);
    }

    const file = Bun.file(join(publicDir, name));
    if (!(await file.exists())) {
      return json(
        { error: { code: "missing_asset", message: `${name} is not built.` } },
        500,
      );
    }

    return new Response(file, {
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        "Cache-Control": "no-cache",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return async function handle(
    req: Request,
    clientIp?: unknown,
  ): Promise<Response> {
    try {
      const url = new URL(req.url);
      const path = url.pathname;
      const ipKey =
        typeof clientIp === "string" && clientIp.length > 0
          ? clientIp
          : "unknown";

      const isWrite =
        (req.method === "POST" && path.startsWith("/api/")) ||
        (req.method === "DELETE" && path.startsWith("/api/players/"));

      if (isWrite) {
        const decision = limiter.take(ipKey);
        if (!decision.allowed) {
          return json(
            {
              error: {
                code: "rate_limited",
                message: `Too many write requests from this address. Try again in ${decision.retryAfterSeconds} seconds.`,
              },
            },
            429,
            {
              "Retry-After": String(decision.retryAfterSeconds),
              "X-RateLimit-Limit": String(rateLimit.limit),
            },
          );
        }
      }

      if (req.method === "POST" && path === "/api/submissions") {
        const decision = submissionLimiter.take(ipKey);
        if (!decision.allowed) {
          return json(
            {
              error: {
                code: "rate_limited",
                message: `Too many result uploads from this address. Try again in ${decision.retryAfterSeconds} seconds.`,
              },
            },
            429,
            {
              "Retry-After": String(decision.retryAfterSeconds),
              "X-RateLimit-Limit": String(submissionRateLimit.limit),
            },
          );
        }

        const input = parseSubmissionInput(
          await readJson(req, MAX_SUBMISSION_BODY_BYTES),
        );
        return json({ submission: createSubmission(db, input) }, 201);
      }

      const submission = submissionRoute(path);
      if (submission) {
        if (req.method === "GET" && submission.action === "screenshot") {
          requireAuth(req, apiKey);
          const image = getSubmissionImage(db, submission.id);
          return new Response(image.bytes, {
            headers: {
              "Content-Type": image.mime,
              "Cache-Control": "private, no-store",
              "X-Content-Type-Options": "nosniff",
              "Content-Disposition": "inline",
            },
          });
        }

        if (req.method === "POST" && submission.action === "verify") {
          requireAuth(req, apiKey);
          const body = await readJson(req);
          const result = verifySubmission(db, submission.id, reviewerNote(body));
          try {
            options.onVerifiedPlayer?.(result.submission.player.key);
          } catch (error) {
            // A Discord problem must never roll back a verified result.
            console.error("Verified-player hook failed", error);
          }
          const player = getPlayer(db, result.submission.player.key);
          const opponent = getPlayer(db, result.submission.opponent.key);
          void notifyVerifiedCard(
            options.discordWebhookUrl,
            player,
            result.submission,
            url.origin,
          );
          return json({ ...result, player, opponent });
        }

        if (req.method === "POST" && submission.action === "reject") {
          requireAuth(req, apiKey);
          const body = await readJson(req);
          return json({
            submission: rejectSubmission(db, submission.id, reviewerNote(body)),
          });
        }

        if (req.method === "GET" && submission.action === undefined) {
          const view = getSubmission(db, submission.id);
          const player =
            view.status === "verified" ? getPlayer(db, view.player.key) : null;
          return json({ submission: view, player });
        }

        throw new ApiError(404, "not_found", "Submission route not found.");
      }

      if (req.method === "GET" && path === "/api/submissions") {
        requireAuth(req, apiKey);
        const status = url.searchParams.get("status") ?? undefined;
        if (
          status !== undefined &&
          status !== "pending" &&
          status !== "verified" &&
          status !== "rejected"
        ) {
          throw new ApiError(
            400,
            "invalid_status",
            "status must be pending, verified or rejected.",
          );
        }
        return json(listSubmissions(db, status));
      }

      if (req.method === "GET" && path === "/api/health") {
        // Read a real table, not `SELECT 1`, so a closed handle fails the check.
        db.query("SELECT COUNT(*) AS count FROM seasons").get();
        const backup = options.backupStatus?.();
        const healthy = backup ? backup.ok : true;
        return json(
          {
            ok: healthy,
            service: "endless-1v1-zb-backend",
            version: "1.2.0",
            time: nowIso(),
            ...(backup ? { backup } : {}),
          },
          healthy ? 200 : 503,
        );
      }

      if (req.method === "GET" && path === "/api/seasons") {
        return json({ seasons: listSeasons(db) });
      }

      if (req.method === "POST" && path === "/api/seasons") {
        requireAuth(req, apiKey);
        const input = parseSeasonInput(await readJson(req));
        return json({ season: createSeason(db, input) }, 201);
      }

      if (req.method === "GET" && path === "/api/leaderboard") {
        const query = parseLeaderboardQuery(url);
        return json(
          getLeaderboard(db, {
            board: query.board,
            scope: query.scope,
            season: query.season,
            limit: query.limit,
          }),
        );
      }

      if (
        req.method === "GET" &&
        path.startsWith("/api/players/") &&
        path.endsWith("/card.svg")
      ) {
        const key = playerKeyFromPath(
          path.slice(0, path.length - "/card.svg".length),
        );
        return new Response(renderPlayerCard(getPlayer(db, key)), {
          headers: {
            "Content-Type": "image/svg+xml; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }

      if (req.method === "GET" && path.startsWith("/api/players/")) {
        return json(getPlayer(db, playerKeyFromPath(path)));
      }

      if (req.method === "DELETE" && path.startsWith("/api/players/")) {
        requireAuth(req, apiKey);
        return json({ removed: removePlayer(db, playerKeyFromPath(path)) });
      }

      if (req.method === "POST" && path === "/api/matches") {
        requireAuth(req, apiKey);
        const input = parseMatchInput(await readJson(req));
        return json(recordMatch(db, input), 201);
      }

      if (req.method === "GET" && path === "/favicon.ico") {
        return new Response(null, { status: 204 });
      }

      if (req.method === "GET" && STATIC_FILES.has(path)) {
        return await serveStatic(path);
      }

      if (path.startsWith("/api/")) {
        throw new ApiError(404, "not_found", "API route not found.");
      }

      return json({ error: { code: "not_found", message: "Not found." } }, 404);
    } catch (error) {
      if (error instanceof ApiError) {
        return json(
          { error: { code: error.code, message: error.message } },
          error.status,
        );
      }

      console.error("Unhandled request error", error);
      return json(
        { error: { code: "internal_error", message: "Internal server error." } },
        500,
      );
    }
  };
}
