"use strict";

import { resultLabel } from "./result-label.js";

const $ = (id) => document.getElementById(id);

const KEY_STORAGE = "endless-admin-key";
const form = $("match-form");
const statusLine = $("status");
const receipt = $("receipt");
const receiptLine = $("receipt-line");
const receiptRows = $("receipt-rows");
const seasonSelect = $("season");

function newMatchId() {
  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
  return `duel-${stamp}`;
}

function localDateTime(offsetMs = 0) {
  const date = new Date(Date.now() + offsetMs);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function setStatus(text) {
  statusLine.textContent = text;
}

function saveKey(key) {
  try {
    if (key) window.sessionStorage.setItem(KEY_STORAGE, key);
    else window.sessionStorage.removeItem(KEY_STORAGE);
  } catch {
    // A private browser can block storage. The form still works.
  }
}

function loadKey() {
  try {
    return window.sessionStorage.getItem(KEY_STORAGE) || "";
  } catch {
    return "";
  }
}

function resetReceipt() {
  receipt.hidden = true;
  receiptLine.textContent = "";
  receiptRows.textContent = "";
}

function showReceipt(data) {
  const match = data.match;
  const result = resultLabel(match);

  receiptLine.textContent = `${result} · ${match.durationSeconds}s · ${match.course} · season ${match.season}`;
  receiptRows.textContent = "";

  const rows = data.leaderboard?.rows ?? [];
  for (const row of rows.slice(0, 5)) {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    name.textContent = row.handle || row.playerKey;
    const points = document.createElement("span");
    points.textContent = `${row.points} pts`;
    item.append(name, points);
    receiptRows.append(item);
  }

  receipt.hidden = false;
}

async function loadSeasons() {
  const response = await fetch("/api/seasons", {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  seasonSelect.textContent = "";

  for (const season of data.seasons ?? []) {
    const option = document.createElement("option");
    option.value = String(season.id);
    option.textContent = `${season.name}${season.active ? " (active)" : ""}`;
    seasonSelect.append(option);
  }

  const active = (data.seasons ?? []).find((season) => season.active);
  if (active) seasonSelect.value = String(active.id);
}

function formBody() {
  const endedValue = $("ended-at").value;
  return {
    matchId: $("match-id").value.trim(),
    season: Number(seasonSelect.value),
    playerA: {
      key: $("a-key").value.trim(),
      handle: $("a-handle").value.trim() || undefined,
      score: Number($("a-score").value),
    },
    playerB: {
      key: $("b-key").value.trim(),
      handle: $("b-handle").value.trim() || undefined,
      score: Number($("b-score").value),
    },
    durationSeconds: Number($("duration").value),
    course: $("course").value.trim(),
    endedAt: endedValue ? new Date(endedValue).toISOString() : new Date().toISOString(),
  };
}

async function submit(event) {
  event.preventDefault();
  resetReceipt();

  const key = $("api-key").value.trim();
  if (!key) {
    setStatus("Enter the API key.");
    return;
  }

  const season = Number(seasonSelect.value);
  if (!Number.isInteger(season) || season < 1) {
    setStatus("Create a season first, then reload this page.");
    return;
  }

  saveKey(key);
  setStatus("Submitting…");

  try {
    const response = await fetch("/api/matches", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
      },
      body: JSON.stringify(formBody()),
    });
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      setStatus(data?.error?.message || `Request failed with HTTP ${response.status}.`);
      return;
    }

    setStatus("Match saved.");
    showReceipt(data);
    $("match-id").value = newMatchId();
    $("a-score").value = "5";
    $("b-score").value = "3";
    $("duration").value = "180";
  } catch {
    setStatus("Network error. Check the service and try again.");
  }
}

form.addEventListener("submit", submit);

$("new-id").addEventListener("click", () => {
  $("match-id").value = newMatchId();
});

$("api-key").value = loadKey();
$("match-id").value = newMatchId();
$("ended-at").value = localDateTime();

loadSeasons().catch(() => {
  setStatus("Could not load seasons. Create one with the API first.");
});
