import type { PlayerResponse, SubmissionView } from "./types";
import { escapeDiscordText, plainDiscordText } from "./discord-text";

/**
 * The webhook payload for one verified card. It is separate from the send so a
 * test can check the text without a live webhook.
 */
export function buildVerifiedCardPayload(
  player: PlayerResponse,
  submission: SubmissionView,
  origin: string,
) {
  const seasonRow = player.seasons.find((row) => row.season === submission.season.id);
  const handle = player.player.handle ?? submission.player.handle;
  const cardUrl = `${origin}/player?key=${encodeURIComponent(submission.player.key)}`;
  return {
    content: `Card verified — ${escapeDiscordText(handle)}`,
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: `${plainDiscordText(handle)} · ${plainDiscordText(submission.season.name)} card`,
        url: cardUrl,
        color: 0x58d6c7,
        description: `Result: ${escapeDiscordText(submission.player.handle)} ${submission.playerScore}–${submission.opponentScore} ${escapeDiscordText(submission.opponent.handle)}`,
        fields: [
          { name: "Season score", value: String(seasonRow?.points ?? 0), inline: true },
          { name: "Placement", value: seasonRow?.placement ? `#${seasonRow.placement}` : "—", inline: true },
          { name: "Lifetime score", value: String(player.career.points), inline: true },
          { name: "Wins", value: String(player.career.wins), inline: true },
          { name: "K/D", value: player.career.kd.toFixed(2), inline: true },
          { name: "Best streak", value: String(player.career.bestStreak), inline: true },
        ],
        footer: { text: "Screenshot reviewed by staff · RapidHub" },
      },
    ],
  };
}

/**
 * Optional webhook notice. It sends the verified card to a Discord channel.
 * Commands and the role grant live in discord-bot.ts and need a bot token;
 * see server/README.md.
 */
export async function notifyVerifiedCard(
  webhookUrl: string | undefined,
  player: PlayerResponse,
  submission: SubmissionView,
  origin: string,
): Promise<void> {
  if (!webhookUrl) return;

  const payload = buildVerifiedCardPayload(player, submission, origin);

  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    // A Discord outage must never roll back a verified result.
  }
}
