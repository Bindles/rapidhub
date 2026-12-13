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

// ---- Result review queue -------------------------------------------------

const reviewList = $("review-list");
const reviewStatus = $("review-status");
const reviewCounts = $("review-counts");
let reviewImages = [];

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

function formatDate(iso) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function revokeReviewImages() {
  for (const url of reviewImages) URL.revokeObjectURL(url);
  reviewImages = [];
}

function queueStatus(text) {
  reviewStatus.textContent = text;
}

async function loadReviewImage(wrap, id, key) {
  try {
    const response = await fetch(`/api/submissions/${encodeURIComponent(id)}/screenshot`, {
      headers: { "x-api-key": key },
    });
    if (!response.ok) {
      wrap.textContent = "Screenshot could not load.";
      return;
    }
    const url = URL.createObjectURL(await response.blob());
    reviewImages.push(url);
    wrap.textContent = "";
    const img = document.createElement("img");
    img.src = url;
    img.alt = "Submitted match screenshot";
    wrap.append(img);
  } catch {
    wrap.textContent = "Screenshot could not load.";
  }
}

function renderReviewQueue(submissions, key) {
  revokeReviewImages();
  reviewList.textContent = "";

  if (submissions.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No pending uploads.";
    reviewList.append(empty);
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const submission of submissions) {
    const card = document.createElement("article");
    card.className = "review-card";
    card.dataset.id = submission.id;

    const head = document.createElement("div");
    head.className = "review-head";
    const title = document.createElement("h3");
    title.textContent = `${submission.player.handle} ${submission.playerScore}–${submission.opponentScore} ${submission.opponent.handle}`;
    const metaLine = document.createElement("p");
    metaLine.className = "board-note";
    metaLine.textContent = `${submission.season.name} · ${submission.course} · ${formatTime(submission.durationSeconds)} · submitted ${formatDate(submission.submittedAt)}`;
    head.append(title, metaLine);

    const grid = document.createElement("div");
    grid.className = "review-grid";

    const imageWrap = document.createElement("div");
    imageWrap.className = "review-image";
    imageWrap.textContent = "Loading screenshot…";
    void loadReviewImage(imageWrap, submission.id, key);

    const side = document.createElement("div");
    side.className = "review-side";

    const noteLabel = document.createElement("label");
    noteLabel.className = "field";
    const noteTitle = document.createElement("span");
    noteTitle.textContent = "Staff note (optional)";
    const noteInput = document.createElement("textarea");
    noteInput.className = "review-note";
    noteInput.maxLength = 200;
    noteInput.rows = 2;
    noteInput.placeholder = "Reason for the decision";
    noteLabel.append(noteTitle, noteInput);

    const actions = document.createElement("div");
    actions.className = "review-actions";
    const approve = document.createElement("button");
    approve.type = "button";
    approve.className = "btn small";
    approve.textContent = "Approve & record";
    approve.dataset.action = "verify";
    const reject = document.createElement("button");
    reject.type = "button";
    reject.className = "btn ghost small danger";
    reject.textContent = "Reject";
    reject.dataset.action = "reject";
    actions.append(approve, reject);

    const message = document.createElement("p");
    message.className = "review-message";
    message.setAttribute("role", "status");

    side.append(noteLabel, actions, message);
    grid.append(imageWrap, side);
    card.append(head, grid);
    fragment.append(card);
  }

  reviewList.append(fragment);
}

async function loadReviewQueue() {
  const key = $("api-key").value.trim();
  if (!key) {
    queueStatus("Enter the API key to load pending uploads.");
    reviewCounts.textContent = "Enter the API key, then refresh.";
    reviewList.textContent = "";
    return;
  }

  queueStatus("Loading queue…");
  try {
    const response = await fetch("/api/submissions?status=pending", {
      headers: { Accept: "application/json", "x-api-key": key },
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      queueStatus(data?.error?.message || `Request failed with HTTP ${response.status}.`);
      reviewList.textContent = "";
      return;
    }

    const submissions = data.submissions ?? [];
    const counts = data.counts ?? {};
    reviewCounts.textContent = `${counts.pending ?? 0} pending · ${counts.verified ?? 0} verified · ${counts.rejected ?? 0} rejected`;
    renderReviewQueue(submissions, key);
    queueStatus(submissions.length === 0 ? "No pending uploads." : "");
  } catch {
    queueStatus("Network error. Check the service and try again.");
  }
}

async function reviewSubmission(card, action) {
  const key = $("api-key").value.trim();
  if (!key) {
    queueStatus("Enter the API key first.");
    return;
  }

  const id = card.dataset.id;
  const note = card.querySelector(".review-note")?.value.trim() || "";
  const message = card.querySelector(".review-message");
  const buttons = card.querySelectorAll("button[data-action]");
  for (const button of buttons) button.disabled = true;
  message.textContent = "Saving…";

  try {
    const response = await fetch(`/api/submissions/${encodeURIComponent(id)}/${action}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
      },
      body: JSON.stringify({ reviewerNote: note || undefined }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      message.textContent = data?.error?.message || `Request failed with HTTP ${response.status}.`;
      for (const button of buttons) button.disabled = false;
      return;
    }

    if (action === "verify") {
      const playerKey = data?.player?.player?.playerKey;
      message.textContent = "Verified. The card and boards are updated.";
      if (playerKey) {
        const link = document.createElement("a");
        link.className = "back";
        link.href = `/player?key=${encodeURIComponent(playerKey)}`;
        link.textContent = " Open the card";
        message.append(link);
      }
    } else {
      message.textContent = "Rejected. No stats were recorded.";
    }

    window.setTimeout(loadReviewQueue, 1200);
  } catch {
    message.textContent = "Network error. Try again.";
    for (const button of buttons) button.disabled = false;
  }
}

reviewList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const card = button.closest(".review-card");
  if (!card) return;
  void reviewSubmission(card, button.dataset.action);
});

$("refresh-queue").addEventListener("click", () => {
  saveKey($("api-key").value.trim());
  void loadReviewQueue();
});

$("api-key").addEventListener("change", () => {
  saveKey($("api-key").value.trim());
  void loadReviewQueue();
});

window.addEventListener("pagehide", revokeReviewImages);

if ($("api-key").value.trim()) {
  void loadReviewQueue();
} else {
  queueStatus("Enter the API key to load pending uploads.");
}
