import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import type { Database } from "bun:sqlite";
import { createApp } from "../src/app";
import { createDb } from "../src/db";
import { normalizeIp, resolveClientIp } from "../src/client-ip";
import { createRateLimiter } from "../src/rate-limit";
import { BOARD_TITLES, boardTitle } from "../public/board-names.js";
import { resultLabel } from "../public/result-label.js";

const API_KEY = "test-api-key-1234";
const PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

let db: Database;
let server: ReturnType<typeof Bun.serve>;
let base: string;

beforeEach(() => {
  db = createDb(":memory:");
  const app = createApp({ db, apiKey: API_KEY });
  server = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    fetch: (req, srv) => app(req, srv.requestIP(req)?.address ?? "unknown"),
  });
  base = `http://127.0.0.1:${server.port}`;
});

afterEach(async () => {
  await server.stop(true);
  db.close();
});

function match(overrides: Record<string, unknown> = {}) {
  return {
    matchId: "m1",
    season: 1,
    playerA: { key: "a", handle: "Alpha", score: 5 },
    playerB: { key: "b", handle: "Beta", score: 3 },
    durationSeconds: 120,
    course: "Rapid Classic",
    endedAt: "2026-12-09T12:00:00.000Z",
    ...overrides,
  };
}

function submission(overrides: Record<string, unknown> = {}) {
  return {
    season: 1,
    playerHandle: "Web Alpha",
    opponentHandle: "Web Beta",
    playerScore: 5,
    opponentScore: 2,
    durationSeconds: 90,
    course: "Rapid Classic",
    note: "web result",
    screenshot: `data:image/png;base64,${PNG}`,
    ...overrides,
  };
}

async function post(path: string, body: unknown, key: string | null = API_KEY) {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (key !== null) headers["x-api-key"] = key;
  return fetch(`${base}${path}`, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

async function get(path: string) {
  return fetch(`${base}${path}`);
}

async function del(path: string, key: string | null = API_KEY) {
  const headers: Record<string, string> = {};
  if (key !== null) headers["x-api-key"] = key;
  return fetch(`${base}${path}`, { method: "DELETE", headers });
}

async function bodyOf(response: Response) {
  return (await response.json()) as any;
}

describe("health and auth", () => {
  test("health responds without auth", async () => {
    const response = await get("/api/health");
    expect(response.status).toBe(200);
    const body = await bodyOf(response);
    expect(body.ok).toBe(true);
    expect(body.service).toBe("endless-1v1-zb-backend");
  });

  test("health carries the backup state and fails when it is stale", async () => {
    const state = {
      ok: true,
      lastBackupAt: "2026-12-13T12:00:00.000Z" as string | null,
      lastBackupBytes: 147456 as number | null,
      lastError: null as string | null,
      keep: 14,
      intervalHours: 24,
    };
    const withBackup = createApp({
      db,
      apiKey: API_KEY,
      backupStatus: () => ({ ...state }),
    });
    const response = await withBackup(
      new Request("http://local/api/health"),
      "127.0.0.1",
    );
    expect(response.status).toBe(200);
    const body = await bodyOf(response);
    expect(body.ok).toBe(true);
    expect(body.backup.ok).toBe(true);
    expect(body.backup.lastBackupAt).toBeString();

    state.ok = false;
    state.lastBackupAt = null;
    state.lastError = "backup_failed";
    const failing = await withBackup(
      new Request("http://local/api/health"),
      "127.0.0.1",
    );
    expect(failing.status).toBe(503);
    const failedBody = await bodyOf(failing);
    expect(failedBody.ok).toBe(false);
    expect(failedBody.backup.lastError).toBe("backup_failed");
    expect(JSON.stringify(failedBody)).not.toContain("\\\\");
  });

  test("match submission requires the API key", async () => {
    const noKey = await post("/api/matches", match(), null);
    expect(noKey.status).toBe(401);
    expect((await bodyOf(noKey)).error.code).toBe("unauthorized");

    const wrongKey = await post("/api/matches", match(), "wrong-key");
    expect(wrongKey.status).toBe(401);
  });

  test("season creation requires the API key", async () => {
    const response = await fetch(`${base}/api/seasons`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Season 2", active: true }),
    });
    expect(response.status).toBe(401);
  });
});

describe("rate limiting", () => {
  function postAs(app: ReturnType<typeof createApp>, ip: string, body: unknown) {
    return app(
      new Request("http://local/api/matches", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": API_KEY },
        body: JSON.stringify(body),
      }),
      ip,
    );
  }

  test("a burst over the limit gets 429 and normal submissions pass", async () => {
    const app = createApp({
      db,
      apiKey: API_KEY,
      rateLimit: { limit: 3, windowMs: 60_000 },
    });
    const ip = "203.0.113.7";

    for (let i = 1; i <= 3; i += 1) {
      const allowed = await postAs(app, ip, match({ matchId: `burst-${i}` }));
      expect(allowed.status).toBe(201);
    }

    const blocked = await postAs(app, ip, match({ matchId: "burst-4" }));
    expect(blocked.status).toBe(429);
    const body = await bodyOf(blocked);
    expect(body.error.code).toBe("rate_limited");
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);

    const stillBlocked = await postAs(app, ip, match({ matchId: "burst-5" }));
    expect(stillBlocked.status).toBe(429);
  });

  test("the window resets after it expires", () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(limiter.take("ip", 0).allowed).toBe(true);
    expect(limiter.take("ip", 999).allowed).toBe(true);
    expect(limiter.take("ip", 999).allowed).toBe(false);
    expect(limiter.take("ip", 1000).allowed).toBe(true);
  });

  test("both write routes share the IP bucket", async () => {
    const app = createApp({
      db,
      apiKey: API_KEY,
      rateLimit: { limit: 1, windowMs: 60_000 },
    });
    const ip = "192.0.2.44";
    const header = { "content-type": "application/json", "x-api-key": API_KEY };

    const first = await app(
      new Request("http://local/api/seasons", {
        method: "POST",
        headers: header,
        body: JSON.stringify({ name: "Season X", active: false }),
      }),
      ip,
    );
    expect(first.status).toBe(201);

    const second = await app(
      new Request("http://local/api/seasons", {
        method: "POST",
        headers: header,
        body: JSON.stringify({ name: "Season Y", active: false }),
      }),
      ip,
    );
    expect(second.status).toBe(429);
  });

  test("IPv6 groups by /64 and mapped IPv4 becomes IPv4", () => {
    expect(normalizeIp("::ffff:203.0.113.9")).toBe("203.0.113.9");
    expect(normalizeIp("2001:0DB8:1234:5678:aaaa:bbbb:cccc:dddd")).toBe(
      "2001:db8:1234:5678::/64",
    );
    expect(normalizeIp("2001:db8:1234:5678::1")).toBe("2001:db8:1234:5678::/64");
    expect(normalizeIp("2001:db8:1234:5678::2")).toBe("2001:db8:1234:5678::/64");
    expect(normalizeIp("2001:db8:1234:9999::1")).not.toBe(
      normalizeIp("2001:db8:1234:5678::1"),
    );
  });

  test("proxy mode trusts the last forwarded hop only", () => {
    expect(resolveClientIp("6.6.6.6, 198.51.100.5", "10.0.0.1", true)).toBe(
      "198.51.100.5",
    );
    expect(resolveClientIp("6.6.6.6", "10.0.0.1", false)).toBe("10.0.0.1");
    expect(resolveClientIp(null, "::ffff:192.0.2.7", true)).toBe("192.0.2.7");
  });

  test("the limit is per IP and does not count reads", async () => {
    const app = createApp({
      db,
      apiKey: API_KEY,
      rateLimit: { limit: 2, windowMs: 60_000 },
    });

    expect((await postAs(app, "198.51.100.1", match({ matchId: "ip-a-1" }))).status).toBe(201);
    expect((await postAs(app, "198.51.100.1", match({ matchId: "ip-a-2" }))).status).toBe(201);
    expect((await postAs(app, "198.51.100.1", match({ matchId: "ip-a-3" }))).status).toBe(429);

    expect((await postAs(app, "198.51.100.2", match({ matchId: "ip-b-1" }))).status).toBe(201);
    expect((await postAs(app, "198.51.100.2", match({ matchId: "ip-b-2" }))).status).toBe(201);
    expect((await postAs(app, "198.51.100.2", match({ matchId: "ip-b-3" }))).status).toBe(429);

    for (let i = 0; i < 5; i += 1) {
      const read = await app(
        new Request("http://local/api/leaderboard"),
        "198.51.100.1",
      );
      expect(read.status).toBe(200);
    }
  });

  test("a bare Bun.serve fetch handler does not use the server as an IP", async () => {
    const app = createApp({
      db,
      apiKey: API_KEY,
      rateLimit: { limit: 1, windowMs: 60_000 },
    });
    const bare = Bun.serve({ port: 0, hostname: "127.0.0.1", fetch: app });

    try {
      const url = `http://127.0.0.1:${bare.port}/api/matches`;
      const send = (id: string) =>
        fetch(url, {
          method: "POST",
          headers: { "content-type": "application/json", "x-api-key": API_KEY },
          body: JSON.stringify(match({ matchId: id })),
        });

      expect((await send("bare-1")).status).toBe(201);
      expect((await send("bare-2")).status).toBe(429);
    } finally {
      await bare.stop(true);
    }
  });

  test("served requests get 429 after the limit", async () => {
    const app = createApp({
      db,
      apiKey: API_KEY,
      rateLimit: { limit: 2, windowMs: 60_000 },
    });
    const limited = Bun.serve({
      port: 0,
      hostname: "127.0.0.1",
      fetch: (req, srv) => app(req, srv.requestIP(req)?.address ?? "unknown"),
    });

    try {
      const url = `http://127.0.0.1:${limited.port}/api/matches`;
      const send = (id: string) =>
        fetch(url, {
          method: "POST",
          headers: { "content-type": "application/json", "x-api-key": API_KEY },
          body: JSON.stringify(match({ matchId: id })),
        });

      expect((await send("http-1")).status).toBe(201);
      expect((await send("http-2")).status).toBe(201);
      const blocked = await send("http-3");
      expect(blocked.status).toBe(429);
      expect((await bodyOf(blocked)).error.code).toBe("rate_limited");
    } finally {
      await limited.stop(true);
    }
  });
});

describe("score validation", () => {
  test("rejects a score above 5", async () => {
    const response = await post(
      "/api/matches",
      match({ playerA: { key: "a", score: 6 }, playerB: { key: "b", score: 0 } }),
    );
    expect(response.status).toBe(400);
  });

  test("rejects 5-5", async () => {
    const response = await post(
      "/api/matches",
      match({ playerA: { key: "a", score: 5 }, playerB: { key: "b", score: 5 } }),
    );
    expect(response.status).toBe(400);
    expect((await bodyOf(response)).error.code).toBe("invalid_score");
  });

  test("rejects a below-5 result before the cap", async () => {
    const response = await post(
      "/api/matches",
      match({
        playerA: { key: "a", score: 3 },
        playerB: { key: "b", score: 2 },
        durationSeconds: 60,
      }),
    );
    expect(response.status).toBe(400);
    expect((await bodyOf(response)).error.code).toBe("invalid_score");
  });

  test("accepts a below-5 cap result at 180 seconds", async () => {
    const response = await post(
      "/api/matches",
      match({
        playerA: { key: "a", score: 3 },
        playerB: { key: "b", score: 2 },
        durationSeconds: 180,
      }),
    );
    expect(response.status).toBe(201);
    const body = await bodyOf(response);
    expect(body.match.result).toBe("a");
    expect(body.match.winnerKey).toBe("a");
  });

  test("rejects the same player on both sides", async () => {
    const response = await post(
      "/api/matches",
      match({
        playerA: { key: "a", score: 5 },
        playerB: { key: "a", score: 3 },
      }),
    );
    expect(response.status).toBe(400);
  });
});

describe("match recording", () => {
  test("updates season and career stats", async () => {
    const response = await post("/api/matches", match());
    expect(response.status).toBe(201);
    const body = await bodyOf(response);
    expect(body.match.result).toBe("a");
    expect(body.leaderboard.rows[0].playerKey).toBe("a");
    expect(body.leaderboard.rows[0].points).toBe(3);

    const seasonA = db
      .query("SELECT * FROM season_stats WHERE season_id = 1 AND player_key = 'a'")
      .get() as any;
    expect(seasonA.points).toBe(3);
    expect(seasonA.wins).toBe(1);
    expect(seasonA.losses).toBe(0);
    expect(seasonA.matches).toBe(1);
    expect(seasonA.eliminations).toBe(5);
    expect(seasonA.deaths).toBe(3);
    expect(seasonA.best_streak).toBe(1);
    expect(seasonA.current_streak).toBe(1);
    expect(seasonA.fastest_win_seconds).toBe(120);

    const careerA = db
      .query("SELECT * FROM career_stats WHERE player_key = 'a'")
      .get() as any;
    expect(careerA.points).toBe(3);
    expect(careerA.wins).toBe(1);
    expect(careerA.eliminations).toBe(5);

    const seasonB = db
      .query("SELECT * FROM season_stats WHERE season_id = 1 AND player_key = 'b'")
      .get() as any;
    expect(seasonB.points).toBe(0);
    expect(seasonB.losses).toBe(1);
    expect(seasonB.eliminations).toBe(3);
    expect(seasonB.deaths).toBe(5);
  });

  test("rejects a duplicate match id and keeps stats unchanged", async () => {
    expect((await post("/api/matches", match())).status).toBe(201);
    const duplicate = await post("/api/matches", match());
    expect(duplicate.status).toBe(409);
    expect((await bodyOf(duplicate)).error.code).toBe("duplicate_match");

    const count = db.query("SELECT COUNT(*) AS count FROM matches").get() as any;
    expect(count.count).toBe(1);
    const stats = db
      .query("SELECT points FROM season_stats WHERE season_id = 1 AND player_key = 'a'")
      .get() as any;
    expect(stats.points).toBe(3);
  });

  test("tracks draws and resets the streak", async () => {
    const response = await post(
      "/api/matches",
      match({
        matchId: "draw-1",
        playerA: { key: "a", score: 2 },
        playerB: { key: "b", score: 2 },
        durationSeconds: 180,
      }),
    );
    expect(response.status).toBe(201);
    const body = await bodyOf(response);
    expect(body.match.result).toBe("draw");
    expect(body.match.winnerKey).toBeNull();

    const seasonA = db
      .query("SELECT * FROM season_stats WHERE season_id = 1 AND player_key = 'a'")
      .get() as any;
    expect(seasonA.points).toBe(1);
    expect(seasonA.draws).toBe(1);
    expect(seasonA.current_streak).toBe(0);
    expect(seasonA.fastest_win_seconds).toBeNull();
  });

  test("a cap win does not set a fastest win", async () => {
    const response = await post(
      "/api/matches",
      match({
        matchId: "cap-1",
        playerA: { key: "a", handle: "Alpha", score: 4 },
        playerB: { key: "b", handle: "Beta", score: 3 },
        durationSeconds: 180,
      }),
    );
    expect(response.status).toBe(201);
    expect((await bodyOf(response)).match.result).toBe("a");

    const season = db
      .query(
        "SELECT wins, fastest_win_seconds FROM season_stats WHERE season_id = 1 AND player_key = 'a'",
      )
      .get() as any;
    expect(season.wins).toBe(1);
    expect(season.fastest_win_seconds).toBeNull();

    const career = db
      .query("SELECT fastest_win_seconds FROM career_stats WHERE player_key = 'a'")
      .get() as any;
    expect(career.fastest_win_seconds).toBeNull();
  });
});

describe("leaderboard", () => {
  test("orders points, wins and fastest win correctly", async () => {
    expect(
      (
        await post(
          "/api/matches",
          match({
            matchId: "m1",
            playerA: { key: "a", handle: "Alpha", score: 5 },
            playerB: { key: "b", handle: "Beta", score: 3 },
            durationSeconds: 120,
          }),
        )
      ).status,
    ).toBe(201);

    expect(
      (
        await post(
          "/api/matches",
          match({
            matchId: "m2",
            playerA: { key: "a", handle: "Alpha", score: 5 },
            playerB: { key: "b", handle: "Beta", score: 2 },
            durationSeconds: 90,
          }),
        )
      ).status,
    ).toBe(201);

    expect(
      (
        await post(
          "/api/matches",
          match({
            matchId: "m3",
            playerA: { key: "b", handle: "Beta", score: 5 },
            playerB: { key: "a", handle: "Alpha", score: 2 },
            durationSeconds: 100,
          }),
        )
      ).status,
    ).toBe(201);

    expect(
      (
        await post(
          "/api/matches",
          match({
            matchId: "m4",
            playerA: { key: "a", handle: "Alpha", score: 5 },
            playerB: { key: "b", handle: "Beta", score: 4 },
            durationSeconds: 60,
          }),
        )
      ).status,
    ).toBe(201);

    const points = await bodyOf(await get("/api/leaderboard?season=1&board=points&limit=50"));
    expect(points.rows[0].playerKey).toBe("a");
    expect(points.rows[0].points).toBe(9);
    expect(points.rows[1].playerKey).toBe("b");
    expect(points.rows[1].points).toBe(3);

    const wins = await bodyOf(await get("/api/leaderboard?season=1&board=wins"));
    expect(wins.rows[0].playerKey).toBe("a");
    expect(wins.rows[0].wins).toBe(3);

    const fastest = await bodyOf(await get("/api/leaderboard?season=1&board=fastest_win"));
    expect(fastest.rows[0].playerKey).toBe("a");
    expect(fastest.rows[0].fastestWinSeconds).toBe(60);
    expect(fastest.rows[1].playerKey).toBe("b");

    const a = db
      .query("SELECT best_streak, current_streak FROM season_stats WHERE season_id = 1 AND player_key = 'a'")
      .get() as any;
    expect(a.best_streak).toBe(2);
    expect(a.current_streak).toBe(1);
  });

  test("supports limits and empty results", async () => {
    const empty = await bodyOf(await get("/api/leaderboard?season=1&board=points&limit=5"));
    expect(empty.rows).toEqual([]);
    expect(empty.season.id).toBe(1);

    const badBoard = await get("/api/leaderboard?board=nope");
    expect(badBoard.status).toBe(400);
    const badSeason = await get("/api/leaderboard?season=99");
    expect(badSeason.status).toBe(404);
  });
});

describe("player removal", () => {
  test("requires the API key", async () => {
    const response = await del("/api/players/a", null);
    expect(response.status).toBe(401);
    expect((await bodyOf(response)).error.code).toBe("unauthorized");

    const wrong = await del("/api/players/a", "wrong-key");
    expect(wrong.status).toBe(401);
  });

  test("returns 404 for an unknown player", async () => {
    const response = await del("/api/players/nobody");
    expect(response.status).toBe(404);
    expect((await bodyOf(response)).error.code).toBe("unknown_player");
  });

  test("rejects the reserved tombstone prefix as a real player key", async () => {
    const response = await post(
      "/api/matches",
      match({ playerA: { key: "~deleted~not-a-real-key", score: 5 } }),
    );
    expect(response.status).toBe(400);
    expect((await bodyOf(response)).error.code).toBe("invalid_player_key");
  });

  test("removes stats and tombstones the player's match side", async () => {
    expect((await post("/api/matches", match())).status).toBe(201);

    const response = await del("/api/players/a");
    expect(response.status).toBe(200);
    expect((await bodyOf(response)).removed).toEqual({
      matches: 1,
      seasonStats: 1,
      careerStats: 1,
      players: 1,
    });

    expect((await get("/api/players/a")).status).toBe(404);

    const matchRow = db.query("SELECT * FROM matches").get() as any;
    expect(matchRow.player_a_key.startsWith("~deleted~")).toBe(true);
    expect(matchRow.player_b_key).toBe("b");
    expect(matchRow.winner_key).toBe(matchRow.player_a_key);

    const tombstone = db
      .query("SELECT * FROM players WHERE player_key = ?")
      .get(matchRow.player_a_key) as any;
    expect(tombstone.handle).toBeNull();

    const oldSeason = db
      .query("SELECT 1 FROM season_stats WHERE player_key = 'a'")
      .get();
    const oldCareer = db
      .query("SELECT 1 FROM career_stats WHERE player_key = 'a'")
      .get();
    const oldPlayer = db
      .query("SELECT 1 FROM players WHERE player_key = 'a'")
      .get();
    expect(oldSeason).toBeNull();
    expect(oldCareer).toBeNull();
    expect(oldPlayer).toBeNull();
  });

  test("leaves the opponent's stats and match side unchanged", async () => {
    expect((await post("/api/matches", match())).status).toBe(201);
    expect((await del("/api/players/a")).status).toBe(200);

    const seasonB = db
      .query("SELECT * FROM season_stats WHERE season_id = 1 AND player_key = 'b'")
      .get() as any;
    expect(seasonB.points).toBe(0);
    expect(seasonB.losses).toBe(1);
    expect(seasonB.matches).toBe(1);
    expect(seasonB.eliminations).toBe(3);
    expect(seasonB.deaths).toBe(5);

    const careerB = db
      .query("SELECT * FROM career_stats WHERE player_key = 'b'")
      .get() as any;
    expect(careerB.matches).toBe(1);
    expect(careerB.losses).toBe(1);

    const profile = await bodyOf(await get("/api/players/b"));
    expect(profile.player.handle).toBe("Beta");
    expect(profile.career.matches).toBe(1);
    expect(profile.seasons[0].losses).toBe(1);

    const matchRow = db.query("SELECT * FROM matches").get() as any;
    expect(matchRow.player_b_key).toBe("b");
  });

  test("a second delete returns 404", async () => {
    expect((await post("/api/matches", match())).status).toBe(201);
    expect((await del("/api/players/a")).status).toBe(200);

    const second = await del("/api/players/a");
    expect(second.status).toBe(404);
    expect((await bodyOf(second)).error.code).toBe("unknown_player");
  });

  test("removal counts against the per-IP write limit", async () => {
    const app = createApp({
      db,
      apiKey: API_KEY,
      rateLimit: { limit: 1, windowMs: 60_000 },
    });
    const ip = "203.0.113.55";
    const send = (key: string) =>
      app(
        new Request(`http://local/api/players/${key}`, {
          method: "DELETE",
          headers: { "x-api-key": API_KEY },
        }),
        ip,
      );

    expect((await send("a")).status).toBe(404);
    const limited = await send("b");
    expect(limited.status).toBe(429);
    expect((await bodyOf(limited)).error.code).toBe("rate_limited");
  });
});

describe("seasons and players", () => {
  test("creates a new active season and keeps career totals across seasons", async () => {
    expect((await post("/api/matches", match())).status).toBe(201);

    const created = await post("/api/seasons", { name: "Season 2", active: true });
    expect(created.status).toBe(201);
    const season = (await bodyOf(created)).season;
    expect(season.id).toBe(2);
    expect(season.active).toBe(true);

    const season2Match = await post(
      "/api/matches",
      match({
        matchId: "m2",
        season: 2,
        playerA: { key: "a", handle: "Alpha", score: 5 },
        playerB: { key: "b", handle: "Beta", score: 0 },
        durationSeconds: 45,
      }),
    );
    expect(season2Match.status).toBe(201);

    const profile = await bodyOf(await get("/api/players/a"));
    expect(profile.player.handle).toBe("Alpha");
    expect(profile.career.matches).toBe(2);
    expect(profile.career.wins).toBe(2);
    expect(profile.career.points).toBe(6);
    expect(profile.seasons).toHaveLength(2);
    expect(profile.seasons[0].season).toBe(2);
    expect(profile.seasons[0].points).toBe(3);
    expect(profile.seasons[1].season).toBe(1);
    expect(profile.seasons[1].points).toBe(3);

    const seasons = await bodyOf(await get("/api/seasons"));
    expect(seasons.seasons).toHaveLength(2);
    expect(seasons.seasons[0].id).toBe(2);
    expect(seasons.seasons[0].matchCount).toBe(1);
    expect(seasons.seasons[1].matchCount).toBe(1);
  });

  test("returns 404 for an unknown player", async () => {
    const response = await get("/api/players/nobody");
    expect(response.status).toBe(404);
    expect((await bodyOf(response)).error.code).toBe("unknown_player");
  });

  test("serves the leaderboard page", async () => {
    const response = await get("/");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    expect(await response.text()).toContain("Ranked leaderboard");
  });

  test("serves the Polish switch and translations", async () => {
    const page = await (await get("/")).text();
    expect(page).toContain('data-lang="pl"');
    expect(page).toContain('data-i18n="title"');

    const script = await (await get("/app.js")).text();
    expect(script).toContain("Ranking sezonu");
    expect(script).toContain("3 punkty za wygraną");
    expect(script).toContain("endless-lang");

    // Every hook in the page must have a dictionary entry. A missing key
    // renders the key name in the page, which the browser pass caught once.
    const keys = [...page.matchAll(/data-i18n="([^"]+)"/g)].map((m) => m[1]);
    const ariaKeys = [...page.matchAll(/data-i18n-aria="([^"]+)"/g)].map(
      (m) => m[1],
    );
    expect(keys.length).toBeGreaterThan(20);
    for (const key of [...keys, ...ariaKeys]) {
      expect(script).toContain(`${key}:`);
    }
  });

  test("shows the four confirmed stat families in two scopes", async () => {
    const page = await (await get("/")).text();
    const tabs = [...page.matchAll(/data-board="([^"]+)"/g)].map((m) => m[1]);
    expect(tabs).toEqual(["points", "wins", "eliminations", "best_streak"]);
    expect(page).toContain("Season Score");
    expect(page).not.toContain('data-board="kd"');
    expect(page).not.toContain('data-board="mvp"');

    const names = await (await get("/board-names.js")).text();
    for (const name of [
      "Lifetime Win Streak",
      "Lifetime Eliminations",
      "Punkty kariery",
    ]) {
      expect(names).toContain(name);
    }

    const script = await (await get("/app.js")).text();
    expect(script).toContain("board-names.js");
    expect(script).toContain("Bullseye's score formula is not published");
  });

  test("names all eight boards in English and Polish", () => {
    expect(Object.keys(BOARD_TITLES)).toHaveLength(8);
    expect(boardTitle("season", "points", "en")).toBe("Season Score");
    expect(boardTitle("career", "points", "en")).toBe("Lifetime Score");
    expect(boardTitle("season", "wins", "en")).toBe("Season Wins");
    expect(boardTitle("career", "best_streak", "en")).toBe("Lifetime Win Streak");
    expect(boardTitle("season", "wins", "pl")).toBe("Wygrane sezonu");
    expect(boardTitle("career", "eliminations", "pl")).toBe("Eliminacje kariery");
    expect(boardTitle("season", "best_streak", "pl")).toBe(
      "Seria wygranych w sezonie",
    );
    expect(boardTitle("season", "nope", "en")).toBe("");
  });

  test("labels a cap win by the server result, not score 5", () => {
    expect(resultLabel({ result: "a", scoreA: 4, scoreB: 3 })).toBe(
      "Winner: player A · 4–3",
    );
    expect(resultLabel({ result: "b", scoreA: 3, scoreB: 4 })).toBe(
      "Winner: player B · 3–4",
    );
    expect(resultLabel({ result: "draw", scoreA: 2, scoreB: 2 })).toBe("Draw 2–2");
  });

  test("serves the staff match entry page", async () => {
    const response = await get("/admin");
    expect(response.status).toBe(200);
    const page = await response.text();
    expect(page).toContain('id="match-form"');
    expect(page).toContain('id="api-key"');
    expect(page).toContain("noindex");

    const script = await (await get("/admin.js")).text();
    expect(script).toContain("/api/matches");
    expect(script).toContain("x-api-key");
    expect(script).toContain("sessionStorage");
    expect(script).toContain("result-label.js");

    const alias = await get("/admin/");
    expect(alias.status).toBe(200);
  });
});

describe("ranked cards", () => {
  test("tracks every card stat and the placement", async () => {
    expect(
      (
        await post(
          "/api/matches",
          match({ playerB: { key: "b", handle: "Beta", score: 1 } }),
        )
      ).status,
    ).toBe(201);
    expect(
      (
        await post(
          "/api/matches",
          match({
            matchId: "m2",
            playerA: { key: "a", handle: "Alpha", score: 2 },
            playerB: { key: "b", handle: "Beta", score: 5 },
            durationSeconds: 180,
            endedAt: "2026-12-10T12:00:00.000Z",
          }),
        )
      ).status,
    ).toBe(201);

    const profile = await bodyOf(await get("/api/players/a"));
    expect(profile.player.handle).toBe("Alpha");
    expect(profile.season).toEqual({ id: 1, name: "Season 1" });
    expect(profile.placement).toBe(1);
    expect(profile.career.matches).toBe(2);
    expect(profile.career.wins).toBe(1);
    expect(profile.career.losses).toBe(1);
    expect(profile.career.winRate).toBe(50);
    expect(profile.career.mvp).toBe(1);
    expect(profile.career.winAssists).toBe(0);
    expect(profile.career.playStreak).toBe(2);
    expect(profile.career.timePlayedSeconds).toBe(300);
    expect(profile.seasons[0].placement).toBe(1);
    expect(profile.recentMatch.result).toBe("loss");
    expect(profile.recentMatch.scoreFor).toBe(2);
    expect(profile.recentMatch.scoreAgainst).toBe(5);
    expect(profile.recentMatch.opponent.handle).toBe("Beta");

    const card = await get("/api/players/a/card.svg");
    expect(card.status).toBe(200);
    expect(card.headers.get("content-type")).toContain("image/svg+xml");
    const svg = await card.text();
    expect(svg).toContain("Alpha");
    expect(svg).toContain("#1");
    expect(svg).toContain("MVP");
    expect(svg).toContain("Recent:");
  });

  test("serves the verified web pages", async () => {
    for (const path of ["/submit", "/result", "/player"]) {
      const response = await get(path);
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("text/html");
    }
  });

  test("supports lifetime boards and the new boards", async () => {
    expect((await post("/api/matches", match())).status).toBe(201);
    expect(
      (
        await post(
          "/api/matches",
          match({
            matchId: "m2",
            season: 1,
            playerA: { key: "a", handle: "Alpha", score: 5 },
            playerB: { key: "b", handle: "Beta", score: 1 },
            durationSeconds: 60,
          }),
        )
      ).status,
    ).toBe(201);

    const lifetime = await bodyOf(
      await get("/api/leaderboard?scope=career&board=points"),
    );
    expect(lifetime.scope).toBe("career");
    expect(lifetime.season).toBeNull();
    expect(lifetime.rows[0].playerKey).toBe("a");
    expect(lifetime.rows[0].points).toBe(6);

    const kd = await bodyOf(await get("/api/leaderboard?scope=career&board=kd"));
    expect(kd.rows[0].playerKey).toBe("a");

    const mvp = await bodyOf(await get("/api/leaderboard?board=mvp"));
    expect(mvp.rows[0].playerKey).toBe("a");
    expect(mvp.rows[0].mvp).toBe(1);

    const time = await bodyOf(await get("/api/leaderboard?board=time_played"));
    expect(time.rows[0].playerKey).toBe("a");
    expect(time.rows[0].timePlayedSeconds).toBe(180);
  });
});

describe("web result submissions", () => {
  test("creates a pending card, then staff verification records the match", async () => {
    const created = await post("/api/submissions", submission(), null);
    expect(created.status).toBe(201);
    const pending = (await bodyOf(created)).submission;
    expect(pending.status).toBe("pending");
    expect(pending.hasScreenshot).toBe(true);
    expect(pending.player.handle).toBe("Web Alpha");
    expect(pending.player.key.startsWith("web:")).toBe(true);

    const count = db.query("SELECT COUNT(*) AS count FROM matches").get() as any;
    expect(count.count).toBe(0);

    const denied = await post(`/api/submissions/${pending.id}/verify`, {}, null);
    expect(denied.status).toBe(401);

    const verified = await post(`/api/submissions/${pending.id}/verify`, {}, API_KEY);
    expect(verified.status).toBe(200);
    const result = await bodyOf(verified);
    expect(result.submission.status).toBe("verified");
    expect(result.match.match.matchId).toBe(`web-${pending.id}`);
    expect(result.player.career.wins).toBe(1);
    expect(result.opponent.career.losses).toBe(1);

    const again = await post(`/api/submissions/${pending.id}/verify`, {}, API_KEY);
    expect(again.status).toBe(409);
    expect((await bodyOf(again)).error.code).toBe("already_reviewed");

    const publicResult = await bodyOf(await get(`/api/submissions/${pending.id}`));
    expect(publicResult.submission.status).toBe("verified");
    expect(publicResult.player.player.handle).toBe("Web Alpha");

    const screenshot = await get(`/api/submissions/${pending.id}/screenshot`);
    expect(screenshot.status).toBe(401);
    const image = await fetch(`${base}/api/submissions/${pending.id}/screenshot`, {
      headers: { "x-api-key": API_KEY },
    });
    expect(image.status).toBe(200);
    expect(image.headers.get("content-type")).toBe("image/png");
    expect(new Uint8Array(await image.arrayBuffer()).byteLength).toBeGreaterThan(50);
  });

  test("rejects an unreadable screenshot and a bad result", async () => {
    const badImage = await post(
      "/api/submissions",
      submission({ screenshot: "data:image/png;base64,bm90IGEgcG5n" }),
      null,
    );
    expect(badImage.status).toBe(400);
    expect((await bodyOf(badImage)).error.code).toBe("invalid_screenshot");

    const badScore = await post(
      "/api/submissions",
      submission({ playerScore: 3, opponentScore: 2, durationSeconds: 60 }),
      null,
    );
    expect(badScore.status).toBe(400);
    expect((await bodyOf(badScore)).error.code).toBe("invalid_score");
  });

  test("a verified card calls the Discord hook, and a hook error is contained", async () => {
    const created = await post("/api/submissions", submission(), null);
    const pending = (await bodyOf(created)).submission;
    const keys: string[] = [];

    const withHook = createApp({
      db,
      apiKey: API_KEY,
      onVerifiedPlayer: (key) => keys.push(key),
    });
    const body = JSON.stringify({});
    const request = () =>
      new Request(`http://local/api/submissions/${pending.id}/verify`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": API_KEY },
        body,
      });
    const response = await withHook(request(), "127.0.0.1");
    expect(response.status).toBe(200);
    expect(keys).toEqual([pending.player.key]);

    const second = await post("/api/submissions", submission(), null);
    const secondId = (await bodyOf(second)).submission.id;
    const throwing = createApp({
      db,
      apiKey: API_KEY,
      onVerifiedPlayer: () => {
        throw new Error("discord down");
      },
    });
    const stillVerified = await throwing(
      new Request(`http://local/api/submissions/${secondId}/verify`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": API_KEY },
        body,
      }),
      "127.0.0.1",
    );
    expect(stillVerified.status).toBe(200);
  });

  test("rejects a card without recording any stats", async () => {
    const created = await post("/api/submissions", submission(), null);
    const pending = (await bodyOf(created)).submission;

    const rejected = await post(
      `/api/submissions/${pending.id}/reject`,
      { reviewerNote: "Screenshot does not match the score." },
      API_KEY,
    );
    expect(rejected.status).toBe(200);
    const view = (await bodyOf(rejected)).submission;
    expect(view.status).toBe("rejected");
    expect(view.reviewerNote).toContain("does not match");

    const count = db.query("SELECT COUNT(*) AS count FROM matches").get() as any;
    expect(count.count).toBe(0);

    const again = await post(`/api/submissions/${pending.id}/reject`, {}, API_KEY);
    expect(again.status).toBe(409);
  });

  test("protects the review queue", async () => {
    const created = await post("/api/submissions", submission(), null);
    const pending = (await bodyOf(created)).submission;

    expect((await get("/api/submissions")).status).toBe(401);
    const queue = await fetch(`${base}/api/submissions?status=pending`, {
      headers: { "x-api-key": API_KEY },
    });
    expect(queue.status).toBe(200);
    const body = await bodyOf(queue);
    expect(body.submissions).toHaveLength(1);
    expect(body.counts.pending).toBe(1);
    expect(body.submissions[0].id).toBe(pending.id);
  });

  test("limits public uploads separately from staff writes", async () => {
    const app = createApp({
      db,
      apiKey: API_KEY,
      submissionRateLimit: { limit: 1, windowMs: 60_000 },
      rateLimit: { limit: 60, windowMs: 60_000 },
    });
    const send = () =>
      app(
        new Request("http://local/api/submissions", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(submission()),
        }),
        "203.0.113.90",
      );

    expect((await send()).status).toBe(201);
    const blocked = await send();
    expect(blocked.status).toBe(429);
    expect((await bodyOf(blocked)).error.code).toBe("rate_limited");
  });
});
