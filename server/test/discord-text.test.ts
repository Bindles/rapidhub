import { describe, expect, test } from "bun:test";
import { escapeDiscordText, plainDiscordText } from "../src/discord-text";

describe("Discord text", () => {
  test("folds every line break and keeps markdown for a plain title", () => {
    expect(plainDiscordText("A\nB\tC")).toBe("A B C");
    expect(plainDiscordText("A\u2028B\u2029C\u0085D")).toBe("A B C D");
    expect(plainDiscordText("\u202Eevil\u2066")).toBe("evil");
    expect(plainDiscordText("**Rook** _x_")).toBe("**Rook** _x_");
    expect(plainDiscordText(" padded ")).toBe("padded");
  });

  test("folds line breaks and escapes markdown for content", () => {
    expect(escapeDiscordText("A\r\nB")).toBe("A B");
    expect(escapeDiscordText("[click](https://x)")).toBe("\\[click\\](https://x)");
    expect(escapeDiscordText("\u202E*x*")).toBe("\\*x\\*");
  });
});
