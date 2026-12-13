import { resolve } from "node:path";
import type { Database } from "bun:sqlite";
import { createDb } from "./db";
import {
  createApp,
  DEFAULT_POST_LIMIT_PER_MINUTE,
  DEFAULT_SUBMISSION_LIMIT_PER_MINUTE,
} from "./app";
import { resolveClientIp } from "./client-ip";

const apiKey = process.env.API_KEY ?? "";
if (apiKey.length < 16) {
  console.error("API_KEY is required and must be at least 16 characters.");
  process.exit(1);
}

const port = Number(process.env.PORT ?? "8787");
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error("PORT must be an integer from 1 to 65535.");
  process.exit(1);
}

const hostname = process.env.HOST ?? "127.0.0.1";

const rateLimitPerMinute = Number(
  process.env.RATE_LIMIT_POST_PER_MINUTE ?? String(DEFAULT_POST_LIMIT_PER_MINUTE),
);
if (!Number.isInteger(rateLimitPerMinute) || rateLimitPerMinute < 1) {
  console.error("RATE_LIMIT_POST_PER_MINUTE must be a positive integer.");
  process.exit(1);
}

const submissionLimitPerMinute = Number(
  process.env.SUBMISSION_LIMIT_PER_MINUTE ?? String(DEFAULT_SUBMISSION_LIMIT_PER_MINUTE),
);
if (!Number.isInteger(submissionLimitPerMinute) || submissionLimitPerMinute < 1) {
  console.error("SUBMISSION_LIMIT_PER_MINUTE must be a positive integer.");
  process.exit(1);
}

const discordWebhookUrl = process.env.DISCORD_WEBHOOK_URL?.trim() || undefined;
if (
  discordWebhookUrl &&
  !/^https:\/\/(?:discord|discordapp)\.com\/api\/webhooks\//.test(discordWebhookUrl)
) {
  console.error("DISCORD_WEBHOOK_URL must be a Discord webhook URL.");
  process.exit(1);
}

// Trust one proxy that appends the real client to x-forwarded-for.
const trustProxy = process.env.TRUST_PROXY === "1";
const databasePath =
  process.env.DATABASE_PATH ??
  resolve(import.meta.dir, "..", "data", "leaderboard.sqlite");

let db: Database;
try {
  db = createDb(databasePath);
} catch (error) {
  console.error("Could not open the database.", error);
  process.exit(1);
}

const app = createApp({
  db,
  apiKey,
  rateLimit: { limit: rateLimitPerMinute, windowMs: 60_000 },
  submissionRateLimit: {
    limit: submissionLimitPerMinute,
    windowMs: 60_000,
  },
  discordWebhookUrl,
});

const server = Bun.serve({
  port,
  hostname,
  fetch(req, srv) {
    const ip = resolveClientIp(
      req.headers.get("x-forwarded-for"),
      srv.requestIP(req)?.address,
      trustProxy,
    );
    return app(req, ip);
  },
});

console.log(`Endless 1v1 ZB leaderboard listening on http://${hostname}:${server.port}`);
console.log(`Database: ${databasePath}`);
console.log(
  `Write limit: ${rateLimitPerMinute} write requests per IP per minute${trustProxy ? " (trusting x-forwarded-for)" : ""}`,
);
console.log(`Result upload limit: ${submissionLimitPerMinute} per IP per minute`);
console.log(
  discordWebhookUrl
    ? "Discord card webhook: on (roles and slash commands still need a bot)"
    : "Discord card webhook: off",
);

let shuttingDown = false;
function shutdown(signal: string): void {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}; stopping.`);
  server.stop(true);
  db.close();
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
