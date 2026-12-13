"use strict";

const MAX_BYTES = 2 * 1024 * 1024;
const HANDLE_STORAGE = "endless-player-handle";

const form = document.getElementById("submit-form");
const seasonSelect = document.getElementById("season");
const playerHandle = document.getElementById("player-handle");
const opponentHandle = document.getElementById("opponent-handle");
const playerScore = document.getElementById("player-score");
const opponentScore = document.getElementById("opponent-score");
const duration = document.getElementById("duration");
const course = document.getElementById("course");
const note = document.getElementById("note");
const screenshot = document.getElementById("screenshot");
const dropzone = document.getElementById("dropzone");
const previewWrap = document.getElementById("preview-wrap");
const preview = document.getElementById("preview");
const previewName = document.getElementById("preview-name");
const clearImage = document.getElementById("clear-image");
const confirmBox = document.getElementById("confirm");
const submitButton = document.getElementById("submit-button");
const statusLine = document.getElementById("status");
const success = document.getElementById("success");
const successLine = document.getElementById("success-line");
const resultLink = document.getElementById("result-link");
const another = document.getElementById("another");

let fileData = null;
let fileName = "";

function setStatus(text) {
  statusLine.textContent = text;
}

function saveHandle(value) {
  try {
    window.localStorage.setItem(HANDLE_STORAGE, value);
  } catch {
    // A private browser can block storage. The form still works.
  }
}

function loadHandle() {
  try {
    return window.localStorage.getItem(HANDLE_STORAGE) || "";
  } catch {
    return "";
  }
}

function clearImageState() {
  fileData = null;
  fileName = "";
  screenshot.value = "";
  preview.removeAttribute("src");
  previewWrap.hidden = true;
  previewName.textContent = "";
}

function showImage(dataUrl, name) {
  fileData = dataUrl;
  fileName = name;
  preview.src = dataUrl;
  previewName.textContent = name;
  previewWrap.hidden = false;
}

function handleFile(file) {
  if (!file) return;
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
    setStatus("Choose a PNG, JPEG or WebP screenshot.");
    return;
  }
  if (file.size > MAX_BYTES) {
    setStatus("The screenshot must be 2 MB or less.");
    return;
  }

  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result !== "string") {
      setStatus("Could not read that screenshot.");
      return;
    }
    showImage(reader.result, file.name || "screenshot");
    setStatus("");
  };
  reader.onerror = () => setStatus("Could not read that screenshot.");
  reader.readAsDataURL(file);
}

function numberField(input) {
  if (input.value.trim() === "") return null;
  const value = Number(input.value);
  return Number.isInteger(value) ? value : null;
}

function validate() {
  const player = playerHandle.value.trim();
  const opponent = opponentHandle.value.trim();
  if (player.length < 2) return "Enter your in-game handle (2–32 characters).";
  if (opponent.length < 2) return "Enter the opponent handle (2–32 characters).";
  if (player.toLowerCase() === opponent.toLowerCase()) {
    return "The two handles must be different.";
  }

  const a = numberField(playerScore);
  const b = numberField(opponentScore);
  if (a === null || a < 0 || a > 5) return "Your score must be 0–5.";
  if (b === null || b < 0 || b > 5) return "The opponent score must be 0–5.";
  if (a === 5 && b === 5) return "5–5 is not a result. Check the end screen.";

  const seconds = numberField(duration);
  if (seconds === null || seconds < 0 || seconds > 3600) {
    return "Duration must be 0–3600 seconds.";
  }
  if (a !== 5 && b !== 5 && seconds < 180) {
    return "A result below 5 is valid only at the 180-second cap.";
  }

  if (!fileData) return "Add the end-screen screenshot.";
  if (!confirmBox.checked) return "Confirm that the result and screenshot are accurate.";
  return null;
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
  if ((data.seasons ?? []).length === 0) {
    throw new Error("No seasons configured.");
  }
}

async function submit(event) {
  event.preventDefault();
  setStatus("");

  const problem = validate();
  if (problem) {
    setStatus(problem);
    return;
  }

  submitButton.disabled = true;
  submitButton.setAttribute("aria-busy", "true");
  setStatus("Uploading…");

  const season = Number(seasonSelect.value);
  const body = {
    season,
    playerHandle: playerHandle.value.trim(),
    opponentHandle: opponentHandle.value.trim(),
    playerScore: Number(playerScore.value),
    opponentScore: Number(opponentScore.value),
    durationSeconds: Number(duration.value),
    course: course.value.trim() || "Unknown course",
    note: note.value.trim() || undefined,
    screenshot: fileData,
  };

  try {
    const response = await fetch("/api/submissions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      if (response.status === 429) {
        const retry = response.headers.get("retry-after");
        setStatus(
          retry
            ? `Too many uploads. Try again in ${retry} seconds.`
            : "Too many uploads. Try again in a minute.",
        );
      } else {
        setStatus(data?.error?.message || `Upload failed with HTTP ${response.status}.`);
      }
      return;
    }

    const submission = data?.submission;
    if (!submission?.id) {
      setStatus("The service did not return a submission id.");
      return;
    }

    saveHandle(body.playerHandle);
    setStatus("");
    successLine.textContent = `${body.playerHandle} ${body.playerScore}–${body.opponentScore} ${body.opponentHandle} · ${body.course} · pending review`;
    resultLink.href = `/result?id=${encodeURIComponent(submission.id)}`;
    form.hidden = true;
    success.hidden = false;
    success.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch {
    setStatus("Network error. Check the service and try again.");
  } finally {
    submitButton.disabled = false;
    submitButton.removeAttribute("aria-busy");
  }
}

screenshot.addEventListener("change", () => {
  handleFile(screenshot.files?.[0]);
});

for (const event of ["dragenter", "dragover"]) {
  dropzone.addEventListener(event, (e) => {
    e.preventDefault();
    dropzone.classList.add("is-over");
  });
}

for (const event of ["dragleave", "drop"]) {
  dropzone.addEventListener(event, (e) => {
    e.preventDefault();
    dropzone.classList.remove("is-over");
  });
}

dropzone.addEventListener("drop", (event) => {
  handleFile(event.dataTransfer?.files?.[0]);
});

clearImage.addEventListener("click", () => {
  clearImageState();
  setStatus("");
});

another.addEventListener("click", () => {
  success.hidden = true;
  form.hidden = false;
  form.reset();
  playerHandle.value = loadHandle();
  seasonSelect.value = seasonSelect.options[0]?.value || "";
  playerScore.value = "5";
  opponentScore.value = "3";
  duration.value = "180";
  course.value = "Rapid Classic";
  confirmBox.checked = false;
  clearImageState();
  setStatus("");
  form.scrollIntoView({ behavior: "smooth", block: "start" });
});

form.addEventListener("submit", submit);

playerHandle.value = loadHandle();
loadSeasons().catch(() => {
  setStatus("Could not load seasons. Try again later.");
  submitButton.disabled = true;
});
