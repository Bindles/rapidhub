import { dirname, resolve } from "node:path";
import type { Database } from "bun:sqlite";
import { startBackupSchedule, type BackupRunner } from "./backup";
import { createDb } from "./db";
import { botConfigFromEnv, createDiscordBot } from "./discord-bot";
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

const backupKeep = Number(process.env.BACKUP_KEEP ?? "14");
if (!Number.isInteger(backupKeep) || backupKeep < 1) {
  console.error("BACKUP_KEEP must be a positive integer.");
  process.exit(1);
}

const backupIntervalHours = Number(process.env.BACKUP_INTERVAL_HOURS ?? "24");
if (!Number.isFinite(backupIntervalHours) || backupIntervalHours <= 0) {
  console.error("BACKUP_INTERVAL_HOURS must be a positive number.");
  process.exit(1);
}

// Backups sit next to the database by default. `BACKUP_DIR=off` turns them off.
const backupSetting = process.env.BACKUP_DIR?.trim();
const backupDir =
  backupSetting === "off" || databasePath === ":memory:"
    ? null
    : backupSetting || resolve(dirname(databasePath), "backups");

let db: Database;
try {
  db = createDb(databasePath);
} catch (error) {
  console.error("Could not open the database.", error);
  process.exit(1);
}

const backups: BackupRunner | null = backupDir
  ? startBackupSchedule({
      db,
      dir: backupDir,
      keep: backupKeep,
      intervalMs: backupIntervalHours * 3_600_000,
    })
  : null;

const botEnv = botConfigFromEnv(process.env);
if (botEnv && "error" in botEnv) {
  console.error(botEnv.error);
  process.exit(1);
}
const discordBot =
  botEnv && "config" in botEnv ? createDiscordBot({ db, config: botEnv.config }) : null;
discordBot?.start();

const app = createApp({
  db,
  apiKey,
  rateLimit: { limit: rateLimitPerMinute, windowMs: 60_000 },
  submissionRateLimit: {
    limit: submissionLimitPerMinute,
    windowMs: 60_000,
  },
  discordWebhookUrl,
  backupStatus: backups ? () => backups.status() : undefined,
  onVerifiedPlayer: discordBot ? (key) => void discordBot.onVerified(key) : undefined,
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
  backups
    ? `Backups: every ${backupIntervalHours} h, keep ${backupKeep}, folder ${backupDir}`
    : "Backups: off",
);
console.log(
  discordWebhookUrl
    ? "Discord card webhook: on (one verified-card post)"
    : "Discord card webhook: off",
);
console.log(
  discordBot
    ? `Discord bot: on (${discordBot.status().commands} commands, role grant ${
        discordBot.status().roleGrant ? "on" : "off"
      })`
    : "Discord bot: off",
);

let shuttingDown = false;
function shutdown(signal: string): void {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`Received ${signal}; stopping.`);
  backups?.stop();
  discordBot?.stop();
  server.stop(true);
  db.close();
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
