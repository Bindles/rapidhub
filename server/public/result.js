"use strict";

const loading = document.getElementById("loading");
const loadingLine = document.getElementById("loading-line");
const panel = document.getElementById("result-panel");
const errorPanel = document.getElementById("error");
const errorLine = document.getElementById("error-line");
const resultId = document.getElementById("result-id");
const resultTitle = document.getElementById("result-title");
const resultLine = document.getElementById("result-line");
const badge = document.getElementById("result-badge");
const meta = document.getElementById("meta");
const reviewNote = document.getElementById("review-note");
const cardPreview = document.getElementById("card-preview");
const cardImage = document.getElementById("card-image");
const playerLink = document.getElementById("player-link");
const downloadCard = document.getElementById("download-card");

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

function metaItem(label, value) {
  const item = document.createElement("div");
  item.className = "meta-item";
  const key = document.createElement("span");
  key.textContent = label;
  const val = document.createElement("strong");
  val.textContent = value;
  item.append(key, val);
  return item;
}

function showError(message) {
  loading.hidden = true;
  errorPanel.hidden = false;
  errorLine.textContent = message;
}

async function load() {
  const id = new URLSearchParams(window.location.search).get("id");
  if (!id) {
    showError("The link has no result id.");
    return;
  }

  try {
    const response = await fetch(`/api/submissions/${encodeURIComponent(id)}`, {
      headers: { Accept: "application/json" },
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      showError(data?.error?.message || `Request failed with HTTP ${response.status}.`);
      return;
    }

    const submission = data.submission;
    if (!submission) {
      showError("The service did not return this result.");
      return;
    }

    loading.hidden = true;
    panel.hidden = false;
    resultId.textContent = `Result ${submission.id}`;
    resultLine.textContent = `${submission.player.handle} ${submission.playerScore}–${submission.opponentScore} ${submission.opponent.handle}`;

    const status = submission.status;
    badge.className = `badge ${status}`;
    badge.textContent =
      status === "verified" ? "Verified" : status === "rejected" ? "Rejected" : "Pending review";
    resultTitle.textContent =
      status === "verified"
        ? "Verified card"
        : status === "rejected"
          ? "Result rejected"
          : "Waiting for staff review";

    meta.textContent = "";
    meta.append(
      metaItem("Season", submission.season.name),
      metaItem("Course", submission.course),
      metaItem("Duration", formatTime(submission.durationSeconds)),
      metaItem("Submitted", formatDate(submission.submittedAt)),
    );
    if (submission.reviewedAt) {
      meta.append(metaItem("Reviewed", formatDate(submission.reviewedAt)));
    }

    if (submission.reviewerNote) {
      reviewNote.hidden = false;
      reviewNote.textContent = `Staff note: ${submission.reviewerNote}`;
    } else if (status === "pending") {
      reviewNote.hidden = false;
      reviewNote.textContent =
        "The screenshot is private. A staff member will compare it with this entry. The boards do not change until approval.";
    }

    if (status === "verified" && data.player) {
      const key = data.player.player.playerKey;
      const handle = data.player.player.handle || "player";
      const cardUrl = `/api/players/${encodeURIComponent(key)}/card.svg`;
      cardImage.src = cardUrl;
      cardImage.alt = `${handle} verified ranked card`;
      playerLink.href = `/player?key=${encodeURIComponent(key)}`;
      downloadCard.href = cardUrl;
      downloadCard.setAttribute("download", `${handle}-card.svg`);
      cardPreview.hidden = false;
    }

    document.title = `${resultTitle.textContent} — Endless 1v1 ZB`;
  } catch {
    showError("Network error. The service may be unavailable.");
  }
}

load();
