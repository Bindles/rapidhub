import { describe, expect, test } from "bun:test";
import { buildVerifiedCardPayload } from "../src/discord";
import type { PlayerResponse, SubmissionView } from "../src/types";

const HANDLE = "A\n[bad](https://evil)";

function player(): PlayerResponse {
  return {
    player: { playerKey: "a", handle: HANDLE },
    seasons: [],
    career: { points: 3, wins: 1, kd: 1, bestStreak: 1 },
  } as unknown as PlayerResponse;
}

function submission(): SubmissionView {
  return {
    season: { id: 1, name: "Season 1" },
    player: { key: "a", handle: HANDLE },
    opponent: { key: "b", handle: "B\n**bold**" },
    playerScore: 5,
    opponentScore: 2,
  } as unknown as SubmissionView;
}

describe("verified card webhook", () => {
  test("escapes handles and keeps the card link", () => {
    const payload = buildVerifiedCardPayload(player(), submission(), "https://example.test");
    expect(payload.content).not.toContain("\n");
    expect(payload.content).toContain("\\[bad\\]");
    // A title is plain text, so it keeps the handle as written.
    expect(payload.embeds[0].title).toBe("A [bad](https://evil) · Season 1 card");
    expect(payload.embeds[0].description).toContain("\\*\\*bold\\*\\*");
    expect(payload.embeds[0].url).toBe("https://example.test/player?key=a");
  });
});
