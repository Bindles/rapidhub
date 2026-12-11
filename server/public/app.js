"use strict";

const BOARDS = [
  "points",
  "wins",
  "losses",
  "draws",
  "eliminations",
  "best_streak",
  "fastest_win",
  "matches",
];

const STRINGS = {
  en: {
    docTitle: "Endless 1v1 ZB — Season Leaderboard",
    title: "Season leaderboard",
    subtitle:
      "Submitted match results. The UEFN island is the source of truth; this site is the ranked record.",
    season: "Season",
    seasonAria: "Select a season",
    standings: "Standings",
    loading: "Loading…",
    boardAria: "Leaderboard boards",
    tabPoints: "Points",
    tabWins: "Wins",
    tabLosses: "Losses",
    tabDraws: "Draws",
    tabElims: "Eliminations",
    tabStreak: "Best streak",
    tabFastest: "Fastest win",
    tabMatches: "Matches",
    colPlayer: "Player",
    colPoints: "Pts",
    colWins: "W",
    colLosses: "L",
    colDraws: "D",
    colElims: "Elims",
    colDeaths: "Deaths",
    colKd: "K/D",
    colStreak: "Streak",
    colFastest: "Fastest",
    colMatches: "Matches",
    empty: "No submitted matches for this season yet.",
    status: "{season} · {count} · Updated {time}",
    countOne: "{count} player",
    countMany: "{count} players",
    footNote:
      "Results are submitted by a moderator, Discord bot, or an approved integration. This is not a live island feed.",
    footSort: "Fastest win is ascending; all other boards are descending.",
    activeMarker: "active",
    unknown: "unknown",
    requestFailed: "Request failed.",
    loadFailed: "Could not load this leaderboard.",
    seasonsFailed: "Could not load seasons.",
    serviceDown: "The leaderboard service is not available.",
    noSeasons: "No seasons configured.",
    createSeason: "Create a season before submitting matches.",
    notePoints: "3 points per win, 1 per draw.",
    notes: {
      points: "3 points per win, 1 per draw. This is the season standings order.",
      wins: "Most first-to-5 wins this season.",
      losses: "Most losses. Useful for spotting the toughest lobbies.",
      draws: "Most 3:00 cap draws.",
      eliminations: "Most eliminations across every submitted duel.",
      best_streak: "Longest consecutive win streak this season.",
      fastest_win: "Fastest first-to-5 win. Only wins with a time count.",
      matches: "Most submitted matches this season.",
    },
  },
  pl: {
    docTitle: "Endless 1v1 ZB — Ranking sezonu",
    title: "Ranking sezonu",
    subtitle:
      "Zgłoszone wyniki meczów. Wyspa UEFN jest źródłem prawdy; ta strona to ranking.",
    season: "Sezon",
    seasonAria: "Wybierz sezon",
    standings: "Tabela",
    loading: "Ładowanie…",
    boardAria: "Tabele rankingu",
    tabPoints: "Punkty",
    tabWins: "Wygrane",
    tabLosses: "Porażki",
    tabDraws: "Remisy",
    tabElims: "Eliminacje",
    tabStreak: "Najlepsza seria",
    tabFastest: "Najszybsza wygrana",
    tabMatches: "Mecze",
    colPlayer: "Gracz",
    colPoints: "Pkt",
    colWins: "W",
    colLosses: "Por.",
    colDraws: "R",
    colElims: "Elim",
    colDeaths: "Śmierci",
    colKd: "K/D",
    colStreak: "Seria",
    colFastest: "Najszyb.",
    colMatches: "Mecze",
    empty: "Brak zgłoszonych meczów w tym sezonie.",
    status: "{season} · {count} · Aktualizacja {time}",
    countOne: "{count} gracz",
    countMany: "{count} graczy",
    footNote:
      "Wyniki zgłasza moderator, bot Discord lub zatwierdzona integracja. To nie jest transmisja na żywo z wyspy.",
    footSort: "Najszybsza wygrana rosnąco; pozostałe tabele malejąco.",
    activeMarker: "aktywny",
    unknown: "nieznana",
    requestFailed: "Żądanie nie powiodło się.",
    loadFailed: "Nie udało się wczytać tej tabeli.",
    seasonsFailed: "Nie udało się wczytać sezonów.",
    serviceDown: "Usługa rankingu jest niedostępna.",
    noSeasons: "Brak skonfigurowanych sezonów.",
    createSeason: "Utwórz sezon przed zgłoszeniem meczów.",
    notePoints: "3 punkty za wygraną, 1 za remis.",
    notes: {
      points: "3 punkty za wygraną, 1 za remis. To kolejność tabeli sezonu.",
      wins: "Najwięcej wygranych do 5 w tym sezonie.",
      losses: "Najwięcej porażek. Pomaga znaleźć najtrudniejsze lobby.",
      draws: "Najwięcej remisów przy limicie 3:00.",
      eliminations: "Najwięcej eliminacji we wszystkich zgłoszonych pojedynkach.",
      best_streak: "Najdłuższa seria wygranych w tym sezonie.",
      fastest_win: "Najszybsza wygrana do 5. Liczą się tylko wygrane z czasem.",
      matches: "Najwięcej zgłoszonych meczów w tym sezonie.",
    },
  },
};

const state = {
  season: null,
  board: "points",
  seasons: [],
};

let lang = "en";

const seasonSelect = document.getElementById("season");
const boards = document.getElementById("boards");
const rowsBody = document.getElementById("rows");
const empty = document.getElementById("empty");
const status = document.getElementById("status");
const boardNote = document.getElementById("board-note");

let requestId = 0;

function t(key) {
  const table = STRINGS[lang] || STRINGS.en;
  const value = table[key];
  if (value === undefined) return STRINGS.en[key] ?? key;
  return value;
}

function noteFor(board) {
  const notes = (STRINGS[lang] || STRINGS.en).notes;
  return notes[board] || "";
}

function applyLanguage() {
  document.documentElement.lang = lang;
  document.title = t("docTitle");
  for (const el of document.querySelectorAll("[data-i18n]")) {
    el.textContent = t(el.dataset.i18n);
  }
  for (const el of document.querySelectorAll("[data-i18n-aria]")) {
    el.setAttribute("aria-label", t(el.dataset.i18nAria));
  }
  for (const button of document.querySelectorAll(".lang")) {
    const active = button.dataset.lang === lang;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  }
  renderNote();
}

function renderNote() {
  boardNote.textContent = noteFor(state.board);
}

function countLabel(count) {
  const template = count === 1 ? t("countOne") : t("countMany");
  return template.replace("{count}", String(count));
}

function errorText(error) {
  if (lang === "pl") return t("requestFailed");
  return error?.message || t("requestFailed");
}

function parseQuery() {
  const params = new URLSearchParams(window.location.search);
  const board = params.get("board");
  const season = Number(params.get("season"));
  const requested = params.get("lang");
  if (board && BOARDS.includes(board)) state.board = board;
  if (Number.isInteger(season) && season > 0) state.season = season;

  if (requested === "pl" || requested === "en") {
    lang = requested;
  } else {
    let saved = null;
    try {
      saved = window.localStorage.getItem("endless-lang");
    } catch {
      saved = null;
    }
    if (saved === "pl" || saved === "en") lang = saved;
  }
}

function updateUrl() {
  const params = new URLSearchParams();
  params.set("season", String(state.season));
  params.set("board", state.board);
  params.set("lang", lang);
  window.history.replaceState(null, "", `?${params.toString()}`);
}

async function fetchJson(path) {
  const response = await fetch(path, { headers: { Accept: "application/json" } });
  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  if (!response.ok) {
    const message = body?.error?.message || `HTTP ${response.status}`;
    throw new Error(message);
  }
  return body;
}

function selectSeason() {
  const active = state.seasons.find((season) => season.active);
  const fallback = state.seasons[0];
  const selected = state.seasons.find((season) => season.id === state.season);
  state.season = (selected || active || fallback || { id: null }).id;
}

function populateSeasons() {
  seasonSelect.textContent = "";
  for (const season of state.seasons) {
    const option = document.createElement("option");
    option.value = String(season.id);
    option.textContent = `${season.name}${season.active ? ` (${t("activeMarker")})` : ""}`;
    seasonSelect.append(option);
  }
  seasonSelect.value = String(state.season);
}

function makeCell(text, className = "") {
  const cell = document.createElement("td");
  cell.textContent = text;
  if (className) cell.className = className;
  return cell;
}

function playerCell(row) {
  const cell = document.createElement("td");
  const wrap = document.createElement("div");
  wrap.className = "player";

  const name = document.createElement("span");
  name.className = "player-name";
  name.textContent = row.handle || row.playerKey;
  wrap.append(name);

  if (row.handle) {
    const key = document.createElement("span");
    key.className = "player-key";
    key.textContent = row.playerKey;
    wrap.append(key);
  }

  cell.append(wrap);
  return cell;
}

function render(data) {
  rowsBody.textContent = "";
  empty.textContent = t("empty");
  const fragment = document.createDocumentFragment();

  for (const row of data.rows) {
    const tr = document.createElement("tr");

    const rank = makeCell("", "col-rank");
    const rankSpan = document.createElement("span");
    rankSpan.className = "rank";
    rankSpan.textContent = String(row.rank);
    rank.append(rankSpan);

    tr.append(rank);
    tr.append(playerCell(row));
    tr.append(makeCell(String(row.points), "num"));
    tr.append(makeCell(String(row.wins), "num"));
    tr.append(makeCell(String(row.losses), "num"));
    tr.append(makeCell(String(row.draws), "num"));
    tr.append(makeCell(String(row.eliminations), "num col-wide"));
    tr.append(makeCell(String(row.deaths), "num col-wide"));
    tr.append(makeCell(Number(row.kd).toFixed(2), "num col-wide"));
    tr.append(makeCell(String(row.bestStreak), "num"));
    tr.append(
      makeCell(
        row.fastestWinSeconds === null ? "—" : `${row.fastestWinSeconds}s`,
        "num col-wide",
      ),
    );
    tr.append(makeCell(String(row.matches), "num col-wide"));

    fragment.append(tr);
  }

  rowsBody.append(fragment);
  empty.hidden = data.rows.length > 0;

  const updated = data.updatedAt ? new Date(data.updatedAt) : null;
  const time =
    updated && !Number.isNaN(updated.getTime())
      ? updated.toLocaleTimeString(lang === "pl" ? "pl-PL" : [], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      : t("unknown");
  const count = data.rows.length;
  status.textContent = t("status")
    .replace("{season}", data.season.name)
    .replace("{count}", countLabel(count))
    .replace("{time}", time);
  renderNote();
}

async function loadBoard() {
  const id = ++requestId;
  status.textContent = t("loading");
  empty.hidden = true;
  // Record the choice even when the fetch fails.
  if (Number.isInteger(state.season)) updateUrl();

  try {
    const data = await fetchJson(
      `/api/leaderboard?season=${state.season}&board=${state.board}&limit=50`,
    );
    if (id !== requestId) return;
    render(data);
  } catch (error) {
    if (id !== requestId) return;
    rowsBody.textContent = "";
    empty.hidden = false;
    empty.textContent = t("loadFailed");
    status.textContent = errorText(error);
  }
}

function setBoard(board) {
  if (!BOARDS.includes(board)) return;
  state.board = board;
  for (const tab of boards.querySelectorAll(".tab")) {
    const active = tab.dataset.board === board;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  }
  renderNote();
  loadBoard();
}

async function init() {
  parseQuery();
  applyLanguage();

  try {
    const data = await fetchJson("/api/seasons");
    state.seasons = data.seasons || [];
  } catch (error) {
    status.textContent = lang === "pl" ? t("seasonsFailed") : error.message || t("seasonsFailed");
    empty.hidden = false;
    empty.textContent = t("serviceDown");
    return;
  }

  if (state.seasons.length === 0) {
    status.textContent = t("noSeasons");
    empty.hidden = false;
    empty.textContent = t("createSeason");
    return;
  }

  selectSeason();
  populateSeasons();
  seasonSelect.value = String(state.season);

  for (const tab of boards.querySelectorAll(".tab")) {
    const active = tab.dataset.board === state.board;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  }
  renderNote();

  await loadBoard();
}

boards.addEventListener("click", (event) => {
  const tab = event.target.closest(".tab");
  if (tab && tab.dataset.board) setBoard(tab.dataset.board);
});

seasonSelect.addEventListener("change", () => {
  const value = Number(seasonSelect.value);
  if (!Number.isInteger(value) || value < 1) return;
  state.season = value;
  loadBoard();
});

for (const button of document.querySelectorAll(".lang")) {
  button.addEventListener("click", () => {
    const next = button.dataset.lang;
    if (next !== "en" && next !== "pl") return;
    if (next === lang) return;
    lang = next;
    try {
      window.localStorage.setItem("endless-lang", lang);
    } catch {
      // A private browser may block storage. The switch still works.
    }
    applyLanguage();
    populateSeasons();
    loadBoard();
  });
}

init();
