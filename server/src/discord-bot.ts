import type { Database } from "bun:sqlite";
import { boardTitle } from "../public/board-names.js";
import { nowIso } from "./db";
import { escapeDiscordText, plainDiscordText } from "./discord-text";
import { findPlayer, getLeaderboard } from "./stats";
import type { Board, Leaderboard, LeaderboardRow, PlayerResponse, Scope } from "./types";
import { ApiError } from "./validation";

/**
 * The optional Discord bot.
 *
 * It is off unless DISCORD_BOT_TOKEN and DISCORD_APPLICATION_ID are set. The
 * web upload stays the main path: a player uploads a card, staff verify it, and
 * only then can a linked Discord user receive the role.
 *
 * Commands:
 *   /stats player:<handle or key>
 *   /leaderboard [board] [scope]
 *   /claim submission:<id from the result page>
 *
 * `/claim` is the link step. Discord gives the user id; the submission id is the
 * token the uploader already holds on /result. One card, one Discord user.
 */

export const BOT_BOARDS = [
  { id: "points", label: "Score" },
  { id: "wins", label: "Wins" },
  { id: "eliminations", label: "Eliminations" },
  { id: "best_streak", label: "Win Streak" },
] as const satisfies ReadonlyArray<{ id: Board; label: string }>;

export const BOT_SCOPES = [
  { id: "season", label: "Season" },
  { id: "career", label: "Lifetime" },
] as const satisfies ReadonlyArray<{ id: Scope; label: string }>;

export const STATS_COMMAND = {
  name: "stats",
  description: "Show a player's season and lifetime card.",
  type: 1,
  options: [
    {
      type: 3,
      name: "player",
      description: "Player handle, or the web: key from their card.",
      required: true,
      min_length: 2,
      max_length: 64,
    },
  ],
} as const;

export const LEADERBOARD_COMMAND = {
  name: "leaderboard",
  description: "Show the top 10 for one board.",
  type: 1,
  options: [
    {
      type: 3,
      name: "board",
      description: "Stat to rank.",
      required: false,
      choices: BOT_BOARDS.map((board) => ({ name: board.label, value: board.id })),
    },
    {
      type: 3,
      name: "scope",
      description: "Season or lifetime.",
      required: false,
      choices: BOT_SCOPES.map((scope) => ({ name: scope.label, value: scope.id })),
    },
  ],
} as const;

export const CLAIM_COMMAND = {
  name: "claim",
  description: "Link your card to this Discord account for the verified role.",
  type: 1,
  options: [
    {
      type: 3,
      name: "submission",
      description: "The id on your /result page.",
      required: true,
      min_length: 6,
      max_length: 32,
    },
  ],
} as const;

export const COMMANDS = [STATS_COMMAND, LEADERBOARD_COMMAND, CLAIM_COMMAND];

export interface BotConfig {
  token: string;
  applicationId: string;
  /** Needed for an instant command list and for the role grant. */
  guildId?: string;
  /** The role to grant on a verified card. Off when unset. */
  roleId?: string;
  apiBase?: string;
  gatewayUrl?: string;
}

export type BotEnv =
  | { config: BotConfig }
  | { error: string }
  | null;

/**
 * Read the bot settings. Null means "off". A half-configured bot is an error,
 * so a typo cannot leave a silent no-op.
 */
export function botConfigFromEnv(env: Record<string, string | undefined>): BotEnv {
  const token = env.DISCORD_BOT_TOKEN?.trim();
  const applicationId = env.DISCORD_APPLICATION_ID?.trim();
  if (!token && !applicationId) return null;
  if (!token) {
    return { error: "DISCORD_BOT_TOKEN is required when DISCORD_APPLICATION_ID is set." };
  }
  if (!applicationId) {
    return { error: "DISCORD_APPLICATION_ID is required when DISCORD_BOT_TOKEN is set." };
  }

  const guildId = env.DISCORD_GUILD_ID?.trim() || undefined;
  const roleId = env.DISCORD_ROLE_ID?.trim() || undefined;
  if (roleId && !guildId) {
    return { error: "DISCORD_ROLE_ID needs DISCORD_GUILD_ID for the role grant." };
  }

  return { config: { token, applicationId, guildId, roleId } };
}

export interface DiscordRest {
  registerCommands(
    applicationId: string,
    guildId: string | undefined,
    commands: unknown[],
  ): Promise<Response>;
  interactionCallback(
    interaction: { id: string; token: string },
    body: unknown,
  ): Promise<Response>;
  grantRole(guildId: string, userId: string, roleId: string): Promise<Response>;
}

export interface DiscordRestOptions {
  token: string;
  apiBase?: string;
  fetchImpl?: typeof fetch;
}

/** A thin REST client. It builds the request, so tests can inspect every call. */
export function createDiscordRest(options: DiscordRestOptions): DiscordRest {
  const base = options.apiBase ?? "https://discord.com/api/v10";
  const doFetch = options.fetchImpl ?? fetch;

  async function request(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<Response> {
    const response = await doFetch(`${base}${path}`, {
      method,
      headers: {
        Authorization: `Bot ${options.token}`,
        "Content-Type": "application/json",
        "User-Agent": "DiscordBot (https://github.com/Bindles/rapidhub, 1.2.0)",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      const text = await response.text().catch(() => "");
      throw new Error(
        `Discord ${method} ${path} failed: ${response.status} ${text.slice(0, 200)}`,
      );
    }
    return response;
  }

  return {
    registerCommands: (applicationId, guildId, commands) =>
      request(
        "PUT",
        guildId
          ? `/applications/${applicationId}/guilds/${guildId}/commands`
          : `/applications/${applicationId}/commands`,
        commands,
      ),
    interactionCallback: (interaction, body) =>
      request("POST", `/interactions/${interaction.id}/${interaction.token}/callback`, body),
    grantRole: (guildId, userId, roleId) =>
      request("PUT", `/guilds/${guildId}/members/${userId}/roles/${roleId}`),
  };
}

export interface DiscordOption {
  name: string;
  value: string | number | boolean;
}

export interface DiscordInteraction {
  id: string;
  token: string;
  type: number;
  guild_id?: string;
  member?: { user?: { id: string } };
  user?: { id: string };
  data?: { name?: string; options?: DiscordOption[] };
}

export interface DiscordEmbed {
  title?: string;
  description?: string;
  color?: number;
  fields?: Array<{ name: string; value: string; inline?: boolean }>;
  footer?: { text: string };
}

export interface InteractionResponse {
  type: 4;
  data: {
    content?: string;
    embeds?: DiscordEmbed[];
    flags?: number;
    allowed_mentions: { parse: [] };
  };
}

export interface InteractionContext {
  db: Database;
  guildId?: string;
  roleId?: string;
  /** Resolves true only when Discord accepted the role. */
  grantRole?: (userId: string) => Promise<boolean>;
}

export interface DiscordLinkRow {
  discord_user_id: string;
  player_key: string;
  created_at: string;
}

export function getDiscordLink(db: Database, userId: string): DiscordLinkRow | undefined {
  const row = db
    .query("SELECT * FROM discord_links WHERE discord_user_id = ?")
    .get(userId) as DiscordLinkRow | null;
  return row ?? undefined;
}

export function discordUserForPlayer(db: Database, playerKey: string): string | null {
  const row = db
    .query("SELECT discord_user_id FROM discord_links WHERE player_key = ?")
    .get(playerKey) as { discord_user_id: string } | undefined;
  return row?.discord_user_id ?? null;
}

/** Link one Discord user to one card. Both directions stay unique. */
export function linkDiscordUser(db: Database, userId: string, playerKey: string): void {
  const byUser = getDiscordLink(db, userId);
  if (byUser && byUser.player_key !== playerKey) {
    throw new ApiError(
      409,
      "discord_already_linked",
      "This Discord account is already linked to another card.",
    );
  }

  const byPlayer = discordUserForPlayer(db, playerKey);
  if (byPlayer && byPlayer !== userId) {
    throw new ApiError(
      409,
      "card_already_linked",
      "This card is already linked to another Discord account.",
    );
  }

  db.query(
    `INSERT INTO discord_links (discord_user_id, player_key, created_at)
     VALUES (?, ?, ?)
     ON CONFLICT(discord_user_id) DO UPDATE SET player_key = excluded.player_key`,
  ).run(userId, playerKey, nowIso());
}

function formatDuration(seconds: number): string {
  const value = Math.max(0, Math.round(seconds));
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const rest = value % 60;
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  if (minutes > 0) return rest > 0 ? `${minutes}m ${rest}s` : `${minutes}m`;
  return `${rest}s`;
}

function ephemeral(content: string): InteractionResponse {
  return {
    type: 4,
    data: {
      content: content.slice(0, 2000),
      flags: 64,
      allowed_mentions: { parse: [] },
    },
  };
}

export function statsEmbed(player: PlayerResponse): DiscordEmbed {
  const handle = player.player.handle ?? player.player.playerKey;
  const seasonRow = player.seasons.find((row) => row.season === player.season?.id);
  const seasonPoints = seasonRow?.points ?? 0;

  return {
    title: plainDiscordText(handle).slice(0, 256),
    description: `${escapeDiscordText(player.season?.name ?? "No active season")} · ${
      player.placement ? `#${player.placement}` : "unranked"
    }`,
    color: 0x58d6c7,
    fields: [
      { name: "Season score", value: String(seasonPoints), inline: true },
      { name: "Lifetime score", value: String(player.career.points), inline: true },
      { name: "Wins", value: String(player.career.wins), inline: true },
      { name: "Losses", value: String(player.career.losses), inline: true },
      { name: "Win rate", value: `${player.career.winRate}%`, inline: true },
      { name: "K/D", value: player.career.kd.toFixed(2), inline: true },
      { name: "Eliminations", value: String(player.career.eliminations), inline: true },
      { name: "Best streak", value: String(player.career.bestStreak), inline: true },
      { name: "MVP", value: String(player.career.mvp), inline: true },
      { name: "Time played", value: formatDuration(player.career.timePlayedSeconds), inline: true },
    ],
    footer: { text: "Verified web cards · not live island data" },
  };
}

function boardValue(row: LeaderboardRow, board: Board): number {
  switch (board) {
    case "wins":
      return row.wins;
    case "eliminations":
      return row.eliminations;
    case "best_streak":
      return row.bestStreak;
    case "points":
    default:
      return row.points;
  }
}

export function leaderboardEmbed(data: Leaderboard, board: Board): DiscordEmbed {
  const boardLabel = BOT_BOARDS.find((entry) => entry.id === board)?.label ?? "Score";
  const scopeLabel = data.scope === "career" ? "Lifetime" : "Season";
  const lines = data.rows.map((row, index) => {
    const name = escapeDiscordText(row.handle ?? row.playerKey);
    return `**${index + 1}.** ${name} · ${boardValue(row, board)}`;
  });

  const fallbackTitle = `${scopeLabel} ${boardLabel}`;
  return {
    title: (boardTitle(data.scope, board, "en") || fallbackTitle).slice(0, 256),
    description: (lines.length > 0 ? lines.join("\n") : "No verified results yet.").slice(
      0,
      4096,
    ),
    color: 0xf4b942,
    footer: { text: `Top ${data.rows.length} · verified results only` },
  };
}

function optionValue(
  interaction: DiscordInteraction,
  name: string,
): string | undefined {
  const option = interaction.data?.options?.find((entry) => entry.name === name);
  return option === undefined ? undefined : String(option.value);
}

function userIdOf(interaction: DiscordInteraction): string | null {
  return interaction.member?.user?.id ?? interaction.user?.id ?? null;
}

/**
 * The whole command behaviour, without a socket. Every branch returns a Discord
 * interaction response object, so the payload can be tested with no token.
 */
export async function handleInteraction(
  context: InteractionContext,
  interaction: DiscordInteraction,
): Promise<InteractionResponse> {
  try {
    const name = interaction.data?.name;

    if (name === "stats") {
      const query = optionValue(interaction, "player") ?? "";
      const player = findPlayer(context.db, query);
      if (!player) {
        return ephemeral(`No card for "${escapeDiscordText(query)}". Check the handle.`);
      }
      return {
        type: 4,
        data: { embeds: [statsEmbed(player)], allowed_mentions: { parse: [] } },
      };
    }

    if (name === "leaderboard") {
      const boardValueId = optionValue(interaction, "board") ?? "points";
      const board = BOT_BOARDS.find((entry) => entry.id === boardValueId)?.id ?? "points";
      const scopeValue = optionValue(interaction, "scope") ?? "season";
      const scope: Scope = scopeValue === "career" ? "career" : "season";
      const data = getLeaderboard(context.db, { board, scope, limit: 10 });
      return {
        type: 4,
        data: {
          embeds: [leaderboardEmbed(data, board)],
          allowed_mentions: { parse: [] },
        },
      };
    }

    if (name === "claim") {
      return await claim(context, interaction);
    }

    return ephemeral("Unknown command.");
  } catch (error) {
    if (error instanceof ApiError) return ephemeral(error.message);
    console.error("[discord] command failed", error);
    return ephemeral("The leaderboard could not answer. Try again later.");
  }
}

async function claim(
  context: InteractionContext,
  interaction: DiscordInteraction,
): Promise<InteractionResponse> {
  const userId = userIdOf(interaction);
  if (!userId) return ephemeral("Use /claim inside the server, not in a DM.");

  // A global command can arrive from any guild. Only the configured guild may
  // link a card or receive its role.
  if (context.guildId && interaction.guild_id !== context.guildId) {
    return ephemeral("Use /claim in the RapidHub server.");
  }

  const submissionId = (optionValue(interaction, "submission") ?? "").trim();
  const row = context.db
    .query("SELECT id, player_key, player_handle, status FROM submissions WHERE id = ?")
    .get(submissionId) as
    | { id: string; player_key: string; player_handle: string; status: string }
    | undefined;

  if (!row) return ephemeral("No submission has that id. Open your /result page and copy it.");

  linkDiscordUser(context.db, userId, row.player_key);

  if (row.status !== "verified") {
    return ephemeral(
      "Linked. The role arrives when staff verify this card. The web upload is still the main path.",
    );
  }

  if (!context.roleId || !context.guildId || !context.grantRole) {
    return ephemeral("Linked. This server has no verified-card role configured.");
  }

  // Discord gives an interaction 3 seconds. A slow grant must not eat the reply.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<"timeout">((resolve) => {
    timer = setTimeout(() => resolve("timeout"), 2000);
  });
  const outcome = await Promise.race([context.grantRole(userId), timeout]);
  if (timer) clearTimeout(timer);

  if (outcome === "timeout") {
    return ephemeral(
      "Linked. The role grant is still running; if the role does not arrive, ask a moderator.",
    );
  }
  if (outcome === true) {
    return ephemeral("Linked. Staff already verified this card, and the role is granted.");
  }
  return ephemeral("Linked, but the role could not be granted. Ask a moderator.");
}

export interface DiscordBotOptions {
  db: Database;
  config: BotConfig;
  rest?: DiscordRest;
  log?: (message: string) => void;
  webSocketFactory?: (url: string) => WebSocket;
}

export interface DiscordBot {
  start(): void;
  stop(): void;
  onVerified(playerKey: string): Promise<void>;
  status(): { connected: boolean; roleGrant: boolean; commands: number };
}

/** Outbound gateway bot. It never blocks or crashes the web server. */
export function createDiscordBot(options: DiscordBotOptions): DiscordBot {
  const { db, config } = options;
  const log = options.log ?? ((message: string) => console.log(message));
  const rest =
    options.rest ??
    createDiscordRest({ token: config.token, apiBase: config.apiBase });
  const connectWebSocket =
    options.webSocketFactory ?? ((url: string) => new WebSocket(url));

  let socket: WebSocket | null = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;
  let awaitingAck = false;
  let sequence: number | null = null;
  let stopped = false;
  let connected = false;
  let retryMs = 1000;

  async function grant(userId: string): Promise<boolean> {
    if (!config.roleId || !config.guildId) {
      log("[discord] role grant skipped: DISCORD_ROLE_ID or DISCORD_GUILD_ID is not set");
      return false;
    }
    try {
      await rest.grantRole(config.guildId, userId, config.roleId);
      log(`[discord] role granted to ${userId}`);
      return true;
    } catch (error) {
      // A missed role is cosmetic. The verified result stays.
      log(
        `[discord] role grant failed for ${userId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return false;
    }
  }

  async function onVerified(playerKey: string): Promise<void> {
    const userId = discordUserForPlayer(db, playerKey);
    if (!userId) return;
    await grant(userId);
  }

  function send(payload: unknown): void {
    if (socket && socket.readyState === 1) socket.send(JSON.stringify(payload));
  }

  function stopHeartbeat(): void {
    if (heartbeat) clearInterval(heartbeat);
    heartbeat = null;
  }

  async function onDispatch(type: string, data: unknown): Promise<void> {
    if (type === "READY") {
      connected = true;
      retryMs = 1000;
      log("[discord] gateway ready");
      try {
        await rest.registerCommands(config.applicationId, config.guildId, [
          ...COMMANDS,
        ]);
        log(
          `[discord] ${COMMANDS.length} commands registered ${
            config.guildId ? `in guild ${config.guildId}` : "globally"
          }`,
        );
      } catch (error) {
        log(
          `[discord] command registration failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
      return;
    }

    if (type === "INTERACTION_CREATE") {
      const interaction = data as DiscordInteraction;
      if (interaction.type !== 2) return;
      const response = await handleInteraction(
        {
          db,
          guildId: config.guildId,
          roleId: config.roleId,
          grantRole: grant,
        },
        interaction,
      );
      try {
        await rest.interactionCallback(interaction, response);
      } catch (error) {
        log(
          `[discord] callback failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
  }

  async function onMessage(raw: string): Promise<void> {
    let payload: { op?: number; t?: string; s?: number; d?: unknown };
    try {
      payload = JSON.parse(raw);
    } catch {
      return;
    }

    if (typeof payload.s === "number") sequence = payload.s;

    switch (payload.op) {
      case 10: {
        const hello = payload.d as { heartbeat_interval?: number };
        const interval = Math.max(1000, hello.heartbeat_interval ?? 41_250);
        send({
          op: 2,
          d: {
            token: config.token,
            // Interactions arrive without any guild event intent.
            intents: 0,
            properties: { os: "linux", browser: "rapidhub", device: "rapidhub" },
          },
        });
        stopHeartbeat();
        awaitingAck = false;
        heartbeat = setInterval(() => {
          if (awaitingAck) {
            log("[discord] heartbeat not acknowledged; reconnecting");
            socket?.close();
            return;
          }
          awaitingAck = true;
          send({ op: 1, d: sequence });
        }, interval);
        heartbeat.unref?.();
        break;
      }
      case 1:
        send({ op: 1, d: sequence });
        break;
      case 11:
        awaitingAck = false;
        break;
      case 7:
        log("[discord] gateway asked for a reconnect");
        socket?.close();
        break;
      case 9:
        log("[discord] invalid session; reconnecting");
        socket?.close();
        break;
      case 0:
        if (payload.t) await onDispatch(payload.t, payload.d);
        break;
      default:
        break;
    }
  }

  function connect(): void {
    if (stopped) return;
    const base = config.gatewayUrl ?? "wss://gateway.discord.gg";
    const url = `${base}/?v=10&encoding=json`;
    try {
      socket = connectWebSocket(url);
    } catch (error) {
      log(
        `[discord] socket failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      scheduleReconnect();
      return;
    }

    socket.addEventListener("message", (event) => {
      void onMessage(String(event.data)).catch((error) => {
        log(
          `[discord] message failed: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      });
    });
    socket.addEventListener("close", (event) => {
      connected = false;
      stopHeartbeat();
      awaitingAck = false;
      socket = null;
      if (event.code === 4004 || event.code === 4014) {
        // Bad token or disallowed intents: a retry loop cannot fix either.
        stopped = true;
        log(
          `[discord] gateway closed (${event.code}: ${event.reason || "no reason"}). Check the token and intents; bot stopped.`,
        );
        return;
      }
      if (event.code !== 1000) {
        log(`[discord] gateway closed (${event.code})`);
      }
      scheduleReconnect();
    });
    socket.addEventListener("error", () => {
      // A close event follows. Keep the log short.
      log("[discord] socket error");
    });
  }

  function scheduleReconnect(): void {
    if (stopped) return;
    const wait = retryMs;
    retryMs = Math.min(retryMs * 2, 60_000);
    log(`[discord] reconnecting in ${Math.round(wait / 1000)}s`);
    const timer = setTimeout(connect, wait);
    timer.unref?.();
  }

  return {
    start() {
      if (stopped) return;
      connect();
    },
    stop() {
      stopped = true;
      connected = false;
      stopHeartbeat();
      socket?.close();
      socket = null;
    },
    onVerified,
    status: () => ({
      connected,
      roleGrant: Boolean(config.roleId && config.guildId),
      commands: COMMANDS.length,
    }),
  };
}
