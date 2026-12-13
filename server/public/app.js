"use strict";

const BOARDS = [
  "points",
  "wins",
  "eliminations",
  "kd",
  "best_streak",
  "mvp",
  "time_played",
  "fastest_win",
];

const STRINGS = {
  en: {
    docTitle: "Endless 1v1 ZB — Ranked leaderboard",
    title: "Ranked leaderboard",
    subtitle:
      "Eight boards, season and lifetime cards. Upload a result with a screenshot; staff verify it before the card updates.",
    scopeAria: "Season or lifetime",
    scopeSeason: "Season",
    scopeCareer: "Lifetime",
    season: "Season",
    seasonAria: "Select a season",
    submitResult: "Submit result",
    findCard: "Find a card",
    howEyebrow: "Verified web cards",
    howTitle: "How a result reaches the board",
    how1Title: "Upload",
    how1Body: "Enter both handles, the score and the match screenshot.",
    how2Title: "Verify",
    how2Body: "Staff compare the screenshot with the score and approve the card.",
    how3Title: "Update",
    how3Body: "The season and lifetime boards update, with a shareable player card.",
    standings: "Standings",
    loading: "Loading…",
    boardAria: "Leaderboard boards",
    tabScore: "Score",
    tabWins: "Wins",
    tabElims: "Elims",
    tabKd: "K/D",
    tabStreak: "Best streak",
    tabMvp: "MVP",
    tabTime: "Time played",
    tabFastest: "Fastest win",
    colPlayer: "Player",
    colValue: "Value",
    colScore: "Score",
    colWins: "W",
    colLosses: "L",
    colKd: "K/D",
    colStreak: "Streak",
    colMvp: "MVP",
    colTime: "Time",
    empty: "No verified matches yet.",
    emptySeason: "No verified matches in this season yet.",
    emptyLifetime: "No verified matches yet. Upload the first result.",
    status: "{season} · {count} · Updated {time}",
    statusLifetime: "Lifetime · {count} · Updated {time}",
    countOne: "{count} player",
    countMany: "{count} players",
    footNote:
      "Uploaded screenshots are private evidence. Only verified results count. This is not a live island feed.",
    footSort:
      "Fastest win is ascending; all other boards are descending. MVP is a win with 0 or 1 points allowed.",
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
      points: "Season or lifetime score: 3 points per win, 1 per draw.",
      wins: "Most first-to-5 wins.",
      eliminations: "Most eliminations across every submitted duel.",
      kd: "Eliminations divided by deaths. Zero deaths keeps the raw elimination count.",
      best_streak: "Longest consecutive win streak.",
      mvp: "Wins with 0 or 1 points allowed. A dominant result.",
      time_played: "Total match time across every submitted duel.",
      fastest_win: "Fastest first-to-5 win. Only wins with a time count.",
    },
  },
  pl: {
    docTitle: "Endless 1v1 ZB — Ranking sezonu",
    title: "Ranking sezonu",
    subtitle:
      "Osiem tabel, karty sezonu i całej kariery. Wyślij wynik ze zrzutem ekranu; personel sprawdza go przed aktualizacją karty.",
    scopeAria: "Sezon lub cała kariera",
    scopeSeason: "Sezon",
    scopeCareer: "Kariera",
    season: "Sezon",
    seasonAria: "Wybierz sezon",
    submitResult: "Wyślij wynik",
    findCard: "Znajdź kartę",
    howEyebrow: "Sprawdzone karty",
    howTitle: "Jak wynik trafia do tabeli",
    how1Title: "Wyślij",
    how1Body: "Podaj oba nicki, wynik i zrzut ekranu meczu.",
    how2Title: "Sprawdź",
    how2Body: "Personel porównuje zrzut z wynikiem i zatwierdza kartę.",
    how3Title: "Aktualizuj",
    how3Body: "Tabele sezonu i kariery się zmieniają, a karta jest gotowa do udostępnienia.",
    standings: "Tabela",
    loading: "Ładowanie…",
    boardAria: "Tabele rankingu",
    tabScore: "Punkty",
    tabWins: "Wygrane",
    tabElims: "Eliminacje",
    tabKd: "K/D",
    tabStreak: "Najlepsza seria",
    tabMvp: "MVP",
    tabTime: "Czas gry",
    tabFastest: "Najszybsza wygrana",
    colPlayer: "Gracz",
    colValue: "Wartość",
    colScore: "Pkt",
    colWins: "W",
    colLosses: "Por.",
    colKd: "K/D",
    colStreak: "Seria",
    colMvp: "MVP",
    colTime: "Czas",
    empty: "Brak sprawdzonych meczów.",
    emptySeason: "Brak sprawdzonych meczów w tym sezonie.",
    emptyLifetime: "Brak sprawdzonych meczów. Wyślij pierwszy wynik.",
    status: "{season} · {count} · Aktualizacja {time}",
    statusLifetime: "Kariera · {count} · Aktualizacja {time}",
    countOne: "{count} gracz",
    countMany: "{count} graczy",
    footNote:
      "Zrzuty ekranu są prywatnym dowodem. Liczą się tylko sprawdzone wyniki. To nie jest transmisja na żywo z wyspy.",
    footSort:
      "Najszybsza wygrana rosnąco; pozostałe tabele malejąco. MVP to wygrana z 0 lub 1 punktem przeciwnika.",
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
      points: "Punkty sezonu lub kariery: 3 za wygraną, 1 za remis.",
      wins: "Najwięcej wygranych do 5.",
      eliminations: "Najwięcej eliminacji we wszystkich zgłoszonych pojedynkach.",
      kd: "Eliminacje podzielone przez śmierci. Przy zerze śmierci liczba eliminacji zostaje bez zmian.",
      best_streak: "Najdłuższa seria wygranych.",
      mvp: "Wygrane z 0 lub 1 punktem przeciwnika. Mocny wynik.",
      time_played: "Łączny czas meczów we wszystkich zgłoszonych pojedynkach.",
      fastest_win: "Najszybsza wygrana do 5. Liczą się tylko wygrane z czasem.",
    },
  },
};

const state = {
  season: null,
  scope: "season",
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
const valueHead = document.getElementById("value-head");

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
  const scope = params.get("scope");
  const season = Number(params.get("season"));
  const requested = params.get("lang");
  if (board && BOARDS.includes(board)) state.board = board;
  if (scope === "season" || scope === "career") state.scope = scope;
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
  params.set("scope", state.scope);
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

function setScopeButtons() {
  for (const button of document.querySelectorAll(".scope")) {
    const active = button.dataset.scope === state.scope;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  }
  seasonSelect.disabled = state.scope === "career";
}

function makeCell(text, className = "") {
  const cell = document.createElement("td");
  cell.textContent = text;
  if (className) cell.className = className;
  return cell;
}

function playerCell(row) {
  const cell = document.createElement("td");
  const link = document.createElement("a");
  link.className = "player-link";
  link.href = `/player?key=${encodeURIComponent(row.playerKey)}`;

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

  link.append(wrap);
  cell.append(link);
  return cell;
}

function boardValue(row) {
  switch (state.board) {
    case "points":
      return String(row.points);
    case "wins":
      return String(row.wins);
    case "eliminations":
      return String(row.eliminations);
    case "kd":
      return Number(row.kd).toFixed(2);
    case "best_streak":
      return String(row.bestStreak);
    case "mvp":
      return String(row.mvp);
    case "time_played":
      return formatTime(row.timePlayedSeconds);
    case "fastest_win":
      return row.fastestWinSeconds === null ? "—" : formatTime(row.fastestWinSeconds);
    default:
      return "—";
  }
}

function render(data) {
  rowsBody.textContent = "";
  empty.textContent =
    data.scope === "career"
      ? t("emptyLifetime")
      : t("emptySeason");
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
    tr.append(makeCell(boardValue(row), "num col-value"));
    tr.append(makeCell(String(row.points), "num"));
    tr.append(makeCell(String(row.wins), "num"));
    tr.append(makeCell(String(row.losses), "num"));
    tr.append(makeCell(Number(row.kd).toFixed(2), "num col-wide"));
    tr.append(makeCell(String(row.bestStreak), "num col-wide"));
    tr.append(makeCell(String(row.mvp), "num col-wide"));
    tr.append(makeCell(formatTime(row.timePlayedSeconds), "num col-wide"));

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
  const template = data.scope === "career" ? "statusLifetime" : "status";
  status.textContent = t(template)
    .replace("{season}", data.season?.name || t("scopeCareer"))
    .replace("{count}", countLabel(count))
    .replace("{time}", time);
  renderNote();
}

async function loadBoard() {
  const id = ++requestId;
  status.textContent = t("loading");
  empty.hidden = true;
  if (Number.isInteger(state.season)) updateUrl();

  try {
    const query = new URLSearchParams({
      scope: state.scope,
      board: state.board,
      limit: "50",
    });
    if (Number.isInteger(state.season)) query.set("season", String(state.season));
    const data = await fetchJson(`/api/leaderboard?${query.toString()}`);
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
  valueHead.textContent = t("colValue");
  renderNote();
  void loadBoard();
}

function setScope(scope) {
  if (scope !== "season" && scope !== "career") return;
  state.scope = scope;
  setScopeButtons();
  renderNote();
  void loadBoard();
}

async function init() {
  parseQuery();
  applyLanguage();
  setScopeButtons();

  try {
    const data = await fetchJson("/api/seasons");
    state.seasons = data.seasons || [];
  } catch (error) {
    status.textContent =
      lang === "pl" ? t("seasonsFailed") : error.message || t("seasonsFailed");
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
  valueHead.textContent = t("colValue");
  renderNote();

  await loadBoard();
}

boards.addEventListener("click", (event) => {
  const tab = event.target.closest(".tab");
  if (tab && tab.dataset.board) setBoard(tab.dataset.board);
});

for (const button of document.querySelectorAll(".scope")) {
  button.addEventListener("click", () => {
    if (button.dataset.scope) setScope(button.dataset.scope);
  });
}

seasonSelect.addEventListener("change", () => {
  const value = Number(seasonSelect.value);
  if (!Number.isInteger(value) || value < 1) return;
  state.season = value;
  void loadBoard();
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
    valueHead.textContent = t("colValue");
    void loadBoard();
  });
}

init();
