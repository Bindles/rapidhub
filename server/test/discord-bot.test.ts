import { afterEach, describe, expect, test } from "bun:test";
import type { Database } from "bun:sqlite";
import {
  BOT_BOARDS,
  COMMANDS,
  botConfigFromEnv,
  createDiscordBot,
  createDiscordRest,
  discordUserForPlayer,
  getDiscordLink,
  handleInteraction,
  leaderboardEmbed,
  linkDiscordUser,
  statsEmbed,
  type DiscordInteraction,
} from "../src/discord-bot";
import { createDb } from "../src/db";
import { createSeason, recordMatch } from "../src/stats";
import { createSubmission, verifySubmission } from "../src/submissions";

const PNG = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  ),
);

const dbHandles: Database[] = [];

function db(): Database {
  const handle = createDb(":memory:");
  dbHandles.push(handle);
  return handle;
}

function play(handle: Database, matchId: string, scores = [5, 2]) {
  recordMatch(handle, {
    matchId,
    season: 1,
    playerA: { key: "a", handle: "Rapid Rook", score: scores[0] },
    playerB: { key: "b", handle: "Night Owl", score: scores[1] },
    durationSeconds: 96,
    course: "Rapid Classic",
    endedAt: "2026-12-13T12:00:00.000Z",
    result: "a",
    winnerKey: "a",
  });
}

function interaction(
  name: string,
  options: Array<{ name: string; value: string }> = [],
  userId = "user-1",
): DiscordInteraction {
  return {
    id: "interaction-1",
    token: "interaction-token",
    type: 2,
    guild_id: "guild-1",
    member: { user: { id: userId } },
    data: { name, options },
  };
}

function fakeFetch(calls: Array<{ url: string; init: RequestInit }>) {
  return (async (url: string, init: RequestInit) => {
    calls.push({ url: String(url), init });
    return new Response(null, { status: 204 });
  }) as unknown as typeof fetch;
}

class FakeSocket {
  readyState = 1;
  sent: string[] = [];
  private listeners = new Map<string, Array<(event: any) => void>>();

  addEventListener(type: string, listener: (event: any) => void): void {
    const list = this.listeners.get(type) ?? [];
    list.push(listener);
    this.listeners.set(type, list);
  }

  send(data: string): void {
    this.sent.push(String(data));
  }

  close(code = 1000): void {
    this.readyState = 3;
    this.emit("close", { code, reason: "" });
  }

  emit(type: string, event: unknown): void {
    for (const listener of this.listeners.get(type) ?? []) listener(event);
  }

  serverSend(payload: unknown): void {
    this.emit("message", { data: JSON.stringify(payload) });
  }
}

afterEach(() => {
  for (const handle of dbHandles.splice(0)) handle.close();
});

describe("bot configuration", () => {
  test("is off without a token and rejects half a setup", () => {
    expect(botConfigFromEnv({})).toBeNull();
    expect(botConfigFromEnv({ UNRELATED: "1" })).toBeNull();

    const tokenOnly = botConfigFromEnv({ DISCORD_BOT_TOKEN: "abc" });
    expect(tokenOnly).toHaveProperty("error");
    const appOnly = botConfigFromEnv({ DISCORD_APPLICATION_ID: "123" });
    expect(appOnly).toHaveProperty("error");
    const roleNoGuild = botConfigFromEnv({
      DISCORD_BOT_TOKEN: "abc",
      DISCORD_APPLICATION_ID: "123",
      DISCORD_ROLE_ID: "999",
    });
    expect(roleNoGuild).toHaveProperty("error");

    const full = botConfigFromEnv({
      DISCORD_BOT_TOKEN: "abc",
      DISCORD_APPLICATION_ID: "123",
      DISCORD_GUILD_ID: "456",
      DISCORD_ROLE_ID: "999",
    });
    expect(full).toEqual({
      config: {
        token: "abc",
        applicationId: "123",
        guildId: "456",
        roleId: "999",
      },
    });
  });

  test("declares the three commands inside Discord limits", () => {
    expect(COMMANDS.map((command) => command.name)).toEqual([
      "stats",
      "leaderboard",
      "claim",
    ]);
    for (const command of COMMANDS) {
      expect(command.description.length).toBeLessThanOrEqual(100);
      expect(command.name.length).toBeLessThanOrEqual(32);
      for (const option of command.options) {
        expect(option.name).toMatch(/^[a-z-]{1,32}$/);
        expect(option.description.length).toBeLessThanOrEqual(100);
      }
    }

    const boards = COMMANDS[1].options[0].choices.map((choice) => choice.value);
    expect(boards).toEqual(BOT_BOARDS.map((board) => board.id));
  });
});

describe("REST payloads", () => {
  test("registers commands, answers interactions and grants a role", async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const rest = createDiscordRest({ token: "bot-token", fetchImpl: fakeFetch(calls) });

    await rest.registerCommands("app-1", "guild-1", [...COMMANDS]);
    await rest.interactionCallback(
      { id: "i-1", token: "interaction-token" },
      { type: 4, data: { content: "hi" } },
    );
    await rest.grantRole("guild-1", "user-1", "role-1");

    expect(calls.map((call) => `${call.init.method} ${call.url}`)).toEqual([
      "PUT https://discord.com/api/v10/applications/app-1/guilds/guild-1/commands",
      "POST https://discord.com/api/v10/interactions/i-1/interaction-token/callback",
      "PUT https://discord.com/api/v10/guilds/guild-1/members/user-1/roles/role-1",
    ]);
    for (const call of calls) {
      const headers = call.init.headers as Record<string, string>;
      expect(headers.Authorization).toBe("Bot bot-token");
      expect(headers["User-Agent"]).toContain("DiscordBot");
    }
    expect(JSON.parse(String(calls[0].init.body))).toHaveLength(3);
    expect(calls[2].init.body).toBeUndefined();
  });

  test("registers globally when there is no guild", async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const rest = createDiscordRest({ token: "bot-token", fetchImpl: fakeFetch(calls) });
    await rest.registerCommands("app-1", undefined, []);
    expect(calls[0].url).toBe("https://discord.com/api/v10/applications/app-1/commands");
  });

  test("a failed request carries the status, not the token", async () => {
    const failing = (async () =>
      new Response("Missing Access", { status: 403 })) as unknown as typeof fetch;
    const rest = createDiscordRest({ token: "bot-token", fetchImpl: failing });
    let message = "";
    try {
      await rest.grantRole("guild-1", "user-1", "role-1");
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).toContain("403");
    expect(message).toContain("Missing Access");
    expect(message).not.toContain("bot-token");
  });
});

describe("/stats", () => {
  test("answers with the card fields", async () => {
    const handle = db();
    play(handle);

    const response = await handleInteraction(
      { db: handle },
      interaction("stats", [{ name: "player", value: "rapid rook" }]),
    );

    expect(response.type).toBe(4);
    const embed = response.data.embeds?.[0];
    expect(embed?.title).toBe("Rapid Rook");
    expect(embed?.description).toBe("Season 1 · #1");
    expect(embed?.fields?.map((field) => field.name)).toContain("Season score");
    expect(embed?.fields?.find((field) => field.name === "Time played")?.value).toBe("1m 36s");
    expect(response.data.allowed_mentions).toEqual({ parse: [] });
  });

  test("escapes markdown in a handle and reports an unknown player", async () => {
    const handle = db();
    recordMatch(handle, {
      matchId: "m1",
      season: 1,
      playerA: { key: "a", handle: "**Rook**", score: 5 },
      playerB: { key: "b", handle: "Owl", score: 1 },
      durationSeconds: 60,
      course: "Rapid Classic",
      endedAt: "2026-12-13T12:00:00.000Z",
      result: "a",
      winnerKey: "a",
    });

    const found = await handleInteraction(
      { db: handle },
      interaction("stats", [{ name: "player", value: "**Rook**" }]),
    );
    // A title is plain text, so the handle stays as written.
    expect(found.data.embeds?.[0].title).toBe("**Rook**");

    const missing = await handleInteraction(
      { db: handle },
      interaction("stats", [{ name: "player", value: "no\nbody" }]),
    );
    expect(missing.data.flags).toBe(64);
    expect(missing.data.content).toContain("No card");
    expect(missing.data.content).not.toContain("\n");
    expect(missing.data.embeds).toBeUndefined();
  });

  test("folds a newline in a handle into one line", async () => {
    const handle = db();
    recordMatch(handle, {
      matchId: "m1",
      season: 1,
      playerA: { key: "a", handle: "Line\nBreak", score: 5 },
      playerB: { key: "b", handle: "Owl", score: 1 },
      durationSeconds: 60,
      course: "Rapid Classic",
      endedAt: "2026-12-13T12:00:00.000Z",
      result: "a",
      winnerKey: "a",
    });

    const response = await handleInteraction(
      { db: handle },
      interaction("stats", [{ name: "player", value: "Line\nBreak" }]),
    );
    expect(response.data.embeds?.[0].title).toBe("Line Break");
  });
});

describe("/leaderboard", () => {
  test("renders the season score board by default", async () => {
    const handle = db();
    play(handle, "m1", [5, 2]);

    const response = await handleInteraction({ db: handle }, interaction("leaderboard"));
    const embed = response.data.embeds?.[0];
    expect(embed?.title).toBe("Season Score");
    expect(embed?.description).toBe("**1.** Rapid Rook · 3\n**2.** Night Owl · 0");
    expect(embed?.footer?.text).toBe("Top 2 · verified results only");
  });

  test("accepts every board and scope combination", async () => {
    const handle = db();
    play(handle, "m1", [5, 1]);

    for (const board of BOT_BOARDS) {
      for (const scope of ["season", "career"] as const) {
        const response = await handleInteraction(
          { db: handle },
          interaction("leaderboard", [
            { name: "board", value: board.id },
            { name: "scope", value: scope },
          ]),
        );
        const embed = response.data.embeds?.[0];
        expect(embed?.title).toBe(`${scope === "career" ? "Lifetime" : "Season"} ${board.label}`);
        expect(embed?.description).toContain("Rapid Rook");
      }
    }
  });

  test("a new empty season shows 0 season score, not lifetime points", async () => {
    const handle = db();
    play(handle);
    createSeason(handle, { name: "Season 2", active: true });

    const response = await handleInteraction(
      { db: handle },
      interaction("stats", [{ name: "player", value: "Rapid Rook" }]),
    );
    const embed = response.data.embeds?.[0];
    expect(embed?.description).toBe("Season 2 · unranked");
    expect(embed?.fields?.find((field) => field.name === "Season score")?.value).toBe("0");
    expect(embed?.fields?.find((field) => field.name === "Lifetime score")?.value).toBe("3");
  });

  test("escapes brackets in a leaderboard handle", async () => {
    const handle = db();
    recordMatch(handle, {
      matchId: "m1",
      season: 1,
      playerA: { key: "a", handle: "[Nitro](https://x.gg)", score: 5 },
      playerB: { key: "b", handle: "Owl", score: 1 },
      durationSeconds: 60,
      course: "Rapid Classic",
      endedAt: "2026-12-13T12:00:00.000Z",
      result: "a",
      winnerKey: "a",
    });

    const response = await handleInteraction({ db: handle }, interaction("leaderboard"));
    const description = response.data.embeds?.[0].description ?? "";
    expect(description).toContain("\\[Nitro\\](https://x.gg)");
  });

  test("an unknown board falls back to score", async () => {
    const handle = db();
    play(handle, "m1");
    const response = await handleInteraction(
      { db: handle },
      interaction("leaderboard", [{ name: "board", value: "kd" }]),
    );
    expect(response.data.embeds?.[0].title).toBe("Season Score");
  });

  test("the embed builder handles an empty board", () => {
    const embed = leaderboardEmbed(
      {
        scope: "season",
        season: { id: 1, name: "Season 1" },
        board: "points",
        limit: 10,
        updatedAt: "2026-12-13T12:00:00.000Z",
        rows: [],
      },
      "points",
    );
    expect(embed.description).toBe("No verified results yet.");
    expect(embed.title).toBe("Season Score");
  });
});

describe("/claim and the role grant", () => {
  function submission(handle: Database) {
    return createSubmission(handle, {
      season: 1,
      playerHandle: "Web Rook",
      opponentHandle: "Web Owl",
      playerScore: 5,
      opponentScore: 2,
      durationSeconds: 90,
      course: "Rapid Classic",
      screenshot: { mime: "image/png", data: PNG },
    });
  }

  test("links a Discord user to the card behind a submission", async () => {
    const handle = db();
    const card = submission(handle);

    const response = await handleInteraction(
      { db: handle },
      interaction("claim", [{ name: "submission", value: card.id }]),
    );
    expect(response.data.flags).toBe(64);
    expect(response.data.content).toContain("Linked");
    expect(response.data.content).toContain("when staff verify");

    const link = getDiscordLink(handle, "user-1");
    expect(link?.player_key).toBe(card.player.key);
    expect(discordUserForPlayer(handle, card.player.key)).toBe("user-1");
  });

  test("rejects an unknown submission and a double link", async () => {
    const handle = db();
    const card = submission(handle);

    const unknown = await handleInteraction(
      { db: handle },
      interaction("claim", [{ name: "submission", value: "does-not-exist" }]),
    );
    expect(unknown.data.content).toContain("No submission");

    await handleInteraction(
      { db: handle },
      interaction("claim", [{ name: "submission", value: card.id }]),
    );
    const secondUser = await handleInteraction(
      { db: handle },
      interaction("claim", [{ name: "submission", value: card.id }], "user-2"),
    );
    expect(secondUser.data.content).toContain("already linked to another Discord account");
  });

  test("rejects a claim from another guild or a DM before linking", async () => {
    const handle = db();
    const card = submission(handle);

    const otherGuild = await handleInteraction(
      { db: handle, guildId: "guild-1" },
      {
        ...interaction("claim", [{ name: "submission", value: card.id }]),
        guild_id: "guild-2",
      },
    );
    expect(otherGuild.data.content).toContain("Use /claim in the RapidHub server");
    expect(getDiscordLink(handle, "user-1")).toBeUndefined();

    const dm = await handleInteraction(
      { db: handle, guildId: "guild-1" },
      {
        id: "interaction-1",
        token: "interaction-token",
        type: 2,
        user: { id: "user-1" },
        data: { name: "claim", options: [{ name: "submission", value: card.id }] },
      },
    );
    expect(dm.data.content).toContain("Use /claim in the RapidHub server");
    expect(getDiscordLink(handle, "user-1")).toBeUndefined();
  });

  test("a verified card grants the role through the bot", async () => {
    const handle = db();
    const card = submission(handle);
    linkDiscordUser(handle, "user-1", card.player.key);
    verifySubmission(handle, card.id);

    const calls: Array<{ url: string; init: RequestInit }> = [];
    const bot = createDiscordBot({
      db: handle,
      config: {
        token: "bot-token",
        applicationId: "app-1",
        guildId: "guild-1",
        roleId: "role-1",
      },
      rest: createDiscordRest({ token: "bot-token", fetchImpl: fakeFetch(calls) }),
      log: () => {},
    });

    await bot.onVerified(card.player.key);
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(
      "https://discord.com/api/v10/guilds/guild-1/members/user-1/roles/role-1",
    );
    expect(bot.status()).toEqual({ connected: false, roleGrant: true, commands: 3 });

    await bot.onVerified("no-such-player");
    expect(calls).toHaveLength(1);
  });

  test("a claim on an already verified card grants at once", async () => {
    const handle = db();
    const card = submission(handle);
    verifySubmission(handle, card.id);

    const granted: string[] = [];
    const response = await handleInteraction(
      {
        db: handle,
        guildId: "guild-1",
        roleId: "role-1",
        grantRole: async (userId) => {
          granted.push(userId);
          return true;
        },
      },
      interaction("claim", [{ name: "submission", value: card.id }]),
    );

    expect(granted).toEqual(["user-1"]);
    expect(response.data.content).toContain("role is granted");
  });

  test("a failed grant says so, not that the role is granted", async () => {
    const handle = db();
    const card = submission(handle);
    verifySubmission(handle, card.id);

    const response = await handleInteraction(
      {
        db: handle,
        guildId: "guild-1",
        roleId: "role-1",
        grantRole: async () => false,
      },
      interaction("claim", [{ name: "submission", value: card.id }]),
    );

    expect(response.data.content).toContain("could not be granted");
    expect(response.data.content).not.toContain("role is granted");
  });

  test("the role grant is skipped without a role and never throws", async () => {
    const handle = db();
    const card = submission(handle);
    linkDiscordUser(handle, "user-1", card.player.key);
    verifySubmission(handle, card.id);

    const calls: Array<{ url: string; init: RequestInit }> = [];
    const noRole = createDiscordBot({
      db: handle,
      config: { token: "bot-token", applicationId: "app-1" },
      rest: createDiscordRest({ token: "bot-token", fetchImpl: fakeFetch(calls) }),
      log: () => {},
    });
    await noRole.onVerified(card.player.key);
    expect(calls).toHaveLength(0);

    const failingRest = {
      registerCommands: async () => new Response(null, { status: 204 }),
      interactionCallback: async () => new Response(null, { status: 204 }),
      grantRole: async () => {
        throw new Error("403 Missing Access");
      },
    };
    const logs: string[] = [];
    const failing = createDiscordBot({
      db: handle,
      config: {
        token: "bot-token",
        applicationId: "app-1",
        guildId: "guild-1",
        roleId: "role-1",
      },
      rest: failingRest,
      log: (message) => logs.push(message),
    });

    await failing.onVerified(card.player.key);
    expect(logs.some((line) => line.includes("role grant failed"))).toBe(true);
  });
});

describe("gateway loop", () => {
  test("identifies, registers commands and answers an interaction", async () => {
    const socket = new FakeSocket();
    const calls: string[] = [];

    // Resolve on the REST call itself, so the test waits for real work and not
    // for a guessed delay.
    let markRegistered!: () => void;
    const registered = new Promise<void>((resolve) => (markRegistered = resolve));
    let markAnswered!: () => void;
    const answered = new Promise<void>((resolve) => (markAnswered = resolve));

    const bot = createDiscordBot({
      db: db(),
      config: { token: "bot-token", applicationId: "app-1" },
      rest: {
        registerCommands: async () => {
          calls.push("register");
          markRegistered();
          return new Response(null, { status: 204 });
        },
        interactionCallback: async (interaction) => {
          calls.push(`callback:${interaction.id}`);
          markAnswered();
          return new Response(null, { status: 204 });
        },
        grantRole: async () => new Response(null, { status: 204 }),
      },
      webSocketFactory: () => socket as unknown as WebSocket,
      log: () => {},
    });

    try {
      bot.start();
      socket.serverSend({ op: 10, d: { heartbeat_interval: 60_000 } });
      const identify = socket.sent
        .map(
          (raw) =>
            JSON.parse(raw) as { op?: number; d?: { token?: string; intents?: number } },
        )
        .find((payload) => payload.op === 2);
      expect(identify?.d?.token).toBe("bot-token");
      expect(identify?.d?.intents).toBe(0);

      socket.serverSend({ op: 0, t: "READY", s: 1, d: {} });
      await registered;
      expect(calls).toContain("register");

      socket.serverSend({
        op: 0,
        t: "INTERACTION_CREATE",
        s: 2,
        d: {
          id: "i-1",
          token: "tok",
          type: 2,
          guild_id: "g-1",
          member: { user: { id: "u-1" } },
          data: { name: "stats", options: [{ name: "player", value: "nobody" }] },
        },
      });
      await answered;
      expect(calls).toContain("callback:i-1");
      expect(bot.status()).toEqual({ connected: true, roleGrant: false, commands: 3 });
    } finally {
      bot.stop();
    }
  });
});
