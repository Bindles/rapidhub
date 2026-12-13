import type { PlayerResponse, SubmissionView } from "./types";

/**
 * Optional webhook notice. It sends the verified card to a Discord channel,
 * but it cannot grant roles or answer slash commands. Those need a bot token
 * and a guild; see docs/ranking.md.
 */
export async function notifyVerifiedCard(
  webhookUrl: string | undefined,
  player: PlayerResponse,
  submission: SubmissionView,
  origin: string,
): Promise<boolean> {
  if (!webhookUrl) return false;

  const seasonRow = player.seasons.find((row) => row.season === submission.season.id);
  const handle = player.player.handle ?? submission.player.handle;
  const cardUrl = `${origin}/player?key=${encodeURIComponent(submission.player.key)}`;
  const payload = {
    content: `Card verified — ${handle}`,
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title: `${handle} · ${submission.season.name} card`,
        url: cardUrl,
        color: 0x58d6c7,
        description: `Result: ${submission.player.handle} ${submission.playerScore}–${submission.opponentScore} ${submission.opponent.handle}`,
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

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch {
    // A Discord outage must never roll back a verified result.
    return false;
  }
}
