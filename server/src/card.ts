import type { PlayerResponse, StatsView } from "./types";

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function number(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

function time(seconds: number): string {
  if (seconds <= 0) return "0m";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  return `${rest}s`;
}

function stat(
  label: string,
  value: string,
  x: number,
  y: number,
): string {
  return `<g transform="translate(${x} ${y})">
    <text x="0" y="0" fill="#8fa3bb" font-size="15" font-weight="700" letter-spacing="1.6">${escapeXml(label.toUpperCase())}</text>
    <text x="0" y="38" fill="#e9f1fb" font-size="30" font-weight="700">${escapeXml(value)}</text>
  </g>`;
}

/**
 * A shareable 1200x630 SVG card. It uses the same numbers as the player page,
 * no external fonts, and no screenshot. Staff verification is shown by the
 * badge, not by a claim the card cannot prove.
 */
export function renderPlayerCard(player: PlayerResponse): string {
  const handle = player.player.handle ?? "Unnamed player";
  const activeSeason = player.season;
  const seasonRow = activeSeason
    ? player.seasons.find((row) => row.season === activeSeason.id)
    : undefined;
  const career: StatsView = player.career;
  const verified = career.matches > 0;
  const placement = seasonRow?.placement ?? player.placement;
  const seasonName = activeSeason?.name ?? "No active season";
  const seasonScore = seasonRow?.points ?? 0;
  const seasonGames = seasonRow?.matches ?? 0;
  const recorded = verified
    ? `Recorded as ${handle} · kept from your earlier card`
    : "No verified games yet";
  const recent = player.recentMatch;
  const recentText = recent
    ? `Recent: ${recent.result === "win" ? "W" : recent.result === "loss" ? "L" : "D"} ${recent.scoreFor}–${recent.scoreAgainst} vs ${recent.opponent.handle ?? "Removed player"} · ${recent.course}`
    : "Recent match: none";
  const recentLine = recentText.length > 92 ? `${recentText.slice(0, 91)}…` : recentText;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-label="${escapeXml(handle)} ranked card">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0b1422"/>
      <stop offset="0.55" stop-color="#080d16"/>
      <stop offset="1" stop-color="#101c2c"/>
    </linearGradient>
    <radialGradient id="teal" cx="0.08" cy="0.05" r="0.8">
      <stop offset="0" stop-color="#58d6c7" stop-opacity="0.22"/>
      <stop offset="1" stop-color="#58d6c7" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="gold" cx="1" cy="0" r="0.65">
      <stop offset="0" stop-color="#f4b942" stop-opacity="0.16"/>
      <stop offset="1" stop-color="#f4b942" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse">
      <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#1f3047" stroke-width="0.6" stroke-opacity="0.35"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#teal)"/>
  <rect width="1200" height="630" fill="url(#gold)"/>
  <rect x="24" y="24" width="1152" height="582" rx="28" fill="none" stroke="#1f3047"/>
  <rect x="24" y="24" width="1152" height="6" rx="3" fill="#58d6c7"/>

  <text x="64" y="82" fill="#58d6c7" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="15" font-weight="800" letter-spacing="4">ENDLESS 1v1 ZB · RANKED CARD</text>
  <g transform="translate(1000 62)">
    <rect x="0" y="0" width="${verified ? 136 : 156}" height="34" rx="17" fill="${verified ? "#123a34" : "#1c2431"}" stroke="${verified ? "#58d6c7" : "#33465f"}"/>
    <text x="${verified ? 68 : 78}" y="22" text-anchor="middle" fill="${verified ? "#7de8da" : "#8fa3bb"}" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="13" font-weight="800" letter-spacing="1.4">${verified ? "✓ VERIFIED" : "UNVERIFIED"}</text>
  </g>

  <text x="64" y="172" fill="#e9f1fb" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="56" font-weight="800" letter-spacing="-1.5">${escapeXml(handle)}</text>
  <text x="66" y="206" fill="#8fa3bb" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="17">${escapeXml(recorded)}</text>
  <text x="66" y="230" fill="#58d6c7" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="13" font-weight="600">${escapeXml(recentLine)}</text>

  <g transform="translate(64 250)">
    <rect x="0" y="0" width="292" height="132" rx="18" fill="#0e1624" stroke="#1f3047"/>
    <text x="22" y="34" fill="#8fa3bb" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="1.8">${escapeXml(seasonName.toUpperCase())}</text>
    <text x="22" y="78" fill="#e9f1fb" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="36" font-weight="800">${number(seasonScore)}</text>
    <text x="22" y="106" fill="#8fa3bb" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="14">season score · ${number(seasonGames)} games</text>
    <g transform="translate(196 26)">
      <rect x="0" y="0" width="74" height="34" rx="17" fill="#1a2638" stroke="#33465f"/>
      <text x="37" y="22" text-anchor="middle" fill="#f4b942" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="14" font-weight="800">${placement ? `#${placement}` : "—"}</text>
    </g>
  </g>

  <g transform="translate(376 250)">
    <rect x="0" y="0" width="292" height="132" rx="18" fill="#0e1624" stroke="#1f3047"/>
    <text x="22" y="34" fill="#8fa3bb" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="13" font-weight="700" letter-spacing="1.8">LIFETIME SCORE</text>
    <text x="22" y="78" fill="#f4b942" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="36" font-weight="800">${number(career.points)}</text>
    <text x="22" y="106" fill="#8fa3bb" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="14">across ${number(career.matches)} matches</text>
  </g>

  <g transform="translate(688 250)">
    <rect x="0" y="0" width="448" height="132" rx="18" fill="#0e1624" stroke="#1f3047"/>
    ${stat("Wins", number(career.wins), 22, 34)}
    ${stat("Losses", number(career.losses), 132, 34)}
    ${stat("Win rate", `${career.winRate.toFixed(1)}%`, 246, 34)}
    ${stat("K/D", career.kd.toFixed(2), 376, 34)}
  </g>

  <g transform="translate(64 408)">
    ${stat("Elims", number(career.eliminations), 0, 0)}
    ${stat("Deaths", number(career.deaths), 170, 0)}
    ${stat("Best streak", number(career.bestStreak), 340, 0)}
    ${stat("Current streak", number(career.currentStreak), 540, 0)}
    ${stat("MVP", number(career.mvp), 760, 0)}
    ${stat("Win assists", number(career.winAssists), 900, 0)}
  </g>
  <g transform="translate(64 502)">
    ${stat("Playstreak", `${number(career.playStreak)}d`, 0, 0)}
    ${stat("Time played", time(career.timePlayedSeconds), 170, 0)}
    ${stat("Fastest win", career.fastestWinSeconds === null ? "—" : time(career.fastestWinSeconds), 370, 0)}
    ${stat("Matches", number(career.matches), 570, 0)}
  </g>

  <line x1="64" y1="566" x2="1136" y2="566" stroke="#1f3047"/>
  <text x="64" y="592" fill="#8fa3bb" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="13">Web result card · screenshot reviewed before the result counted</text>
  <text x="1136" y="592" text-anchor="end" fill="#58d6c7" font-family="Inter, Segoe UI, Arial, sans-serif" font-size="13" font-weight="700">RAPIDHUB · ENDLESS 1v1 ZB</text>
</svg>`;
}
