import type { Database } from "bun:sqlite";
import { join, resolve } from "node:path";
import { nowIso } from "./db";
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
  ApiError,
  parseLeaderboardQuery,
  parseMatchInput,
  parseSeasonInput,
  readJson,
} from "./validation";

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

export const DEFAULT_POST_LIMIT_PER_MINUTE = 60;

const STATIC_FILES = new Map([
  ["/", "index.html"],
  ["/index.html", "index.html"],
  ["/styles.css", "styles.css"],
  ["/app.js", "app.js"],
  ["/admin", "admin.html"],
  ["/admin/", "admin.html"],
  ["/admin.js", "admin.js"],
  ["/result-label.js", "result-label.js"],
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
        (req.method === "POST" &&
          (path === "/api/seasons" || path === "/api/matches")) ||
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

      if (req.method === "GET" && path === "/api/health") {
        db.query("SELECT 1").get();
        return json({
          ok: true,
          service: "endless-1v1-zb-backend",
          version: "1.0.0",
          time: nowIso(),
        });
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
        const seasonId = query.season ?? activeSeasonId(db);
        return json(getLeaderboard(db, seasonId, query.board, query.limit));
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
