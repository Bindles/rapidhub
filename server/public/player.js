"use strict";

const loading = document.getElementById("loading");
const start = document.getElementById("start");
const cardView = document.getElementById("card-view");
const errorPanel = document.getElementById("error");
const errorLine = document.getElementById("error-line");
const lookup = document.getElementById("lookup");
const lookupKey = document.getElementById("lookup-key");
const handle = document.getElementById("handle");
const cardSeason = document.getElementById("card-season");
const cardMeta = document.getElementById("card-meta");
const recentLine = document.getElementById("recent");
const verifiedBadge = document.getElementById("verified-badge");
const cardImage = document.getElementById("card-image");
const downloadCard = document.getElementById("download-card");
const copyLink = document.getElementById("copy-link");
const stats = document.getElementById("stats");
const seasonsBody = document.getElementById("seasons");

function formatTime(seconds) {
  const value = Number(seconds) || 0;
  if (value <= 0) return "0m";
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const rest = Math.floor(value % 60);
  if (hours > 0) return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  if (minutes > 0) return rest > 0 ? `${minutes}m ${rest}s` : `${minutes}m`;
  return `${rest}s`;
}

function extractKey(value) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  try {
    const url = new URL(trimmed, window.location.origin);
    const key = url.searchParams.get("key");
    if (key) return key;
  } catch {
    // Not a URL; use the raw value.
  }
  return trimmed;
}

function validKey(key) {
  return /^[A-Za-z0-9._:-]{1,128}$/.test(key);
}

function statBox(label, value) {
  const box = document.createElement("div");
  box.className = "stat-box";
  const key = document.createElement("span");
  key.textContent = label;
  const val = document.createElement("strong");
  val.textContent = value;
  box.append(key, val);
  return box;
}

function showError(message) {
  loading.hidden = true;
  start.hidden = true;
  cardView.hidden = true;
  errorPanel.hidden = false;
  errorLine.textContent = message;
}

function render(data, key) {
  const player = data.player;
  const name = player.handle || key;
  const seasonRow = data.season
    ? data.seasons.find((row) => row.season === data.season.id)
    : null;
  const placement = seasonRow?.placement ?? data.placement;
  const career = data.career;

  document.title = `${name} — Endless 1v1 ZB card`;
  handle.textContent = name;
  cardSeason.textContent = data.season ? `${data.season.name} card` : "Ranked card";
  cardMeta.textContent = data.season
    ? `${placement ? `#${placement} this season` : "Unranked this season"} · ${seasonRow?.matches ?? 0} season games · ${career.matches} lifetime matches`
    : `${career.matches} lifetime matches`;

  const recent = data.recentMatch;
  recentLine.textContent = recent
    ? `Recent: ${recent.result === "win" ? "W" : recent.result === "loss" ? "L" : "D"} ${recent.scoreFor}–${recent.scoreAgainst} vs ${recent.opponent.handle ?? "Removed player"} · ${recent.course} · ${formatTime(recent.durationSeconds)}`
    : "No verified match yet.";

  const verified = career.matches > 0;
  verifiedBadge.className = `badge ${verified ? "verified" : "unverified"}`;
  verifiedBadge.textContent = verified ? "✓ Verified card" : "No verified games";

  const cardUrl = `/api/players/${encodeURIComponent(key)}/card.svg`;
  cardImage.src = cardUrl;
  cardImage.alt = `${name} ranked player card`;
  downloadCard.href = cardUrl;
  downloadCard.setAttribute("download", `${name}-card.svg`);

  stats.textContent = "";
  const entries = [
    ["Season score", String(seasonRow?.points ?? "—")],
    ["Season rank", placement ? `#${placement}` : "—"],
    ["Season games", String(seasonRow?.matches ?? 0)],
    ["Lifetime score", String(career.points)],
    ["Wins", String(career.wins)],
    ["Losses", String(career.losses)],
    ["Win rate", `${Number(career.winRate).toFixed(1)}%`],
    ["Eliminations", String(career.eliminations)],
    ["Deaths", String(career.deaths)],
    ["K/D", Number(career.kd).toFixed(2)],
    ["Best streak", String(career.bestStreak)],
    ["Current streak", String(career.currentStreak)],
    ["MVP", String(career.mvp)],
    ["Win assists", String(career.winAssists)],
    ["Playstreak", `${career.playStreak}d`],
    ["Time played", formatTime(career.timePlayedSeconds)],
    ["Fastest win", career.fastestWinSeconds === null ? "—" : formatTime(career.fastestWinSeconds)],
    ["Matches", String(career.matches)],
  ];
  const fragment = document.createDocumentFragment();
  for (const [label, value] of entries) {
    fragment.append(statBox(label, value));
  }
  stats.append(fragment);

  seasonsBody.textContent = "";
  const rows = document.createDocumentFragment();
  for (const row of data.seasons) {
    const tr = document.createElement("tr");
    const season = document.createElement("td");
    season.textContent = row.seasonName;
    tr.append(season);
    for (const value of [
      row.points,
      row.wins,
      row.losses,
      Number(row.kd).toFixed(2),
      row.bestStreak,
      `#${row.placement}`,
    ]) {
      const cell = document.createElement("td");
      cell.className = "num";
      cell.textContent = String(value);
      tr.append(cell);
    }
    rows.append(tr);
  }
  seasonsBody.append(rows);

  loading.hidden = true;
  start.hidden = true;
  errorPanel.hidden = true;
  cardView.hidden = false;
}

async function load(key) {
  loading.hidden = false;
  start.hidden = true;
  cardView.hidden = true;
  errorPanel.hidden = true;

  try {
    const response = await fetch(`/api/players/${encodeURIComponent(key)}`, {
      headers: { Accept: "application/json" },
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      showError(
        response.status === 404
          ? "No verified card uses that key yet."
          : data?.error?.message || `Request failed with HTTP ${response.status}.`,
      );
      return;
    }
    render(data, key);
  } catch {
    showError("Network error. The service may be unavailable.");
  }
}

lookup.addEventListener("submit", (event) => {
  event.preventDefault();
  const key = extractKey(lookupKey.value);
  if (!key || !validKey(key)) {
    showError("Enter a card key or a full card link.");
    return;
  }
  window.location.href = `/player?key=${encodeURIComponent(key)}`;
});

copyLink.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(window.location.href);
    copyLink.textContent = "Copied";
    window.setTimeout(() => {
      copyLink.textContent = "Copy card link";
    }, 1800);
  } catch {
    copyLink.textContent = "Copy the address bar";
  }
});

const key = new URLSearchParams(window.location.search).get("key") || "";
if (!key) {
  loading.hidden = true;
  start.hidden = false;
} else if (!validKey(key)) {
  showError("That card key has characters the service does not allow.");
} else {
  lookupKey.value = key;
  load(key);
}
