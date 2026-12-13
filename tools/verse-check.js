/*
 * RapidHub static release check.
 *
 * The MCP BuildAll tool is the real compiler; this static check is not a
 * substitute for UEFN's Build Verse Code. It catches the failures that can be checked from
 * source: missing release pieces, unbalanced delimiters, reintroduced modal UI,
 * stale state fields, broken local Markdown links and docs drifting back to the
 * pre-board-accept flow.
 *
 * Run: bun tools/verse-check.js
 */

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const versePath = path.join(root, "verse", "RapidHub.verse");
const readmePath = path.join(root, "README.md");
const releaseKitPath = path.join(root, "docs", "release-kit.md");

const failures = [];
function fail(message) {
  failures.push(message);
}
function pass(message) {
  console.log(`PASS ${message}`);
}
function read(file) {
  return fs.readFileSync(path.join(root, file), "utf8");
}

// ---------------------------------------------------------------------------
// Verse source checks

if (!fs.existsSync(versePath)) {
  fail("verse/RapidHub.verse is missing");
} else {
  const source = fs.readFileSync(versePath, "utf8");

  // Strip comments and string contents so braces inside text do not count.
  let code = "";
  let inString = false;
  let escaped = false;
  let inComment = false;
  for (let i = 0; i < source.length; i += 1) {
    const c = source[i];
    if (inComment) {
      if (c === "\n") {
        inComment = false;
        code += "\n";
      }
      continue;
    }
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (c === "\\") {
        escaped = true;
      } else if (c === '"') {
        inString = false;
      }
      continue;
    }
    if (c === "#") {
      inComment = true;
      continue;
    }
    if (c === '"') {
      inString = true;
      continue;
    }
    code += c;
  }

  const pairs = { "(": ")", "[": "]", "{": "}" };
  const stack = [];
  let badDelimiter = null;
  let line = 1;
  for (const c of code) {
    if (c === "\n") line += 1;
    if (pairs[c]) {
      stack.push({ c, line });
    } else if (c === ")" || c === "]" || c === "}") {
      const top = stack.pop();
      if (!top || pairs[top.c] !== c) {
        badDelimiter = `${c} on line ${line} does not match ${top ? top.c : "nothing"}`;
        break;
      }
    }
  }
  if (badDelimiter) {
    fail(`Verse delimiter mismatch: ${badDelimiter}`);
  } else if (stack.length) {
    fail(`Verse has ${stack.length} unclosed delimiter(s), first ${stack[0].c} on line ${stack[0].line}`);
  } else {
    pass("Verse delimiters are balanced");
  }

  const forbidden = [
    "ui_input_mode",
    "button_loud",
    "widget_message",
    "player_ui_slot",
    "ShowPrompt",
    "HidePrompt",
    "HasPrompt",
    "HasIncoming",
    "IncomingChallenger",
    "Prompts[",
    "PromptMode",
  ];
  const foundForbidden = forbidden.filter((token) => code.includes(token));
  if (foundForbidden.length) {
    fail(`Modal/legacy challenge symbols are back: ${foundForbidden.join(", ")}`);
  } else {
    pass("No modal challenge or legacy prompt symbols");
  }

  const required = [
    "using { /UnrealEngine.com/Social }",
    "using { /Verse.org/AgentGroup }",
    "using { /Verse.org/Verse }",
    "ChallengeTimeout : float = 15.0",
    "ArenaBindTimeout : float = 8.0",
    "EnablePartyChallenges : logic = true",
    "PendingChallengeTimeout : float = 5.0",
    "HandleChallengeBoard",
    "AcceptOpenChallenge",
    "TryStartPendingChallenge",
    "WaitForPendingChallenge",
    "CancelPendingChallenge",
    "SameParty",
    "GetLocalParty",
    "OpenChallengeSecondsLeft",
    "PartyLabel",
    "HasEligibleOpenTarget",
    "WaitForArenaCharacters",
    "AbortDuel",
    "TryFreeze",
    "FreeArenaIfIdle",
    "FreezeForResult",
    "BeginResult",
    "CurrentDuel.Id = ExpectedDuelId",
  ];
  const missingRequired = required.filter((token) => !source.includes(token));
  if (missingRequired.length) {
    fail(`Missing release feature(s): ${missingRequired.join(", ")}`);
  } else {
    pass("Board accept, party fallback and pending respawn are present");
  }

  const stateBlock = source.slice(
    source.indexOf("player_state := class:"),
    source.indexOf("hud_state := class:")
  );
  const stateFields = new Set(
    [...stateBlock.matchAll(/^    var ([A-Za-z0-9_]+)/gm)].map((m) => m[1])
  );
  const stateRefs = new Map();
  for (const m of source.matchAll(
    /\b(State|PState|State1|State2|StateA|StateB|WinnerState|LoserState|StateC|StateT)\.([A-Za-z0-9_]+)/g
  )) {
    if (!stateRefs.has(m[2])) stateRefs.set(m[2], new Set());
    stateRefs.get(m[2]).add(m[1]);
  }
  const missingState = [...stateRefs.keys()].filter((field) => !stateFields.has(field));
  if (missingState.length) {
    fail(`State fields referenced but not declared: ${missingState.join(", ")}`);
  } else {
    pass(`Player state fields are complete (${stateFields.size})`);
  }

  const joinPlayer = source.slice(
    source.indexOf("\n    JoinPlayer(Player : player) : void ="),
    source.indexOf("\n    ResetTransientState(Player : player) : void =")
  );
  if (!joinPlayer.includes("ResultClaimed")) {
    fail("JoinPlayer must wait for a claimed finish before resetting a rejoin");
  } else {
    pass("Rejoin waits for both an active and a claimed finish");
  }

  const startDuel = source.slice(source.indexOf("    StartDuel("), source.indexOf("    RunDuel("));
  const startGuards = ["State1.Bound = false", "State1.InPending = true"];
  const missingStartGuards = startGuards.filter((guard) => !startDuel.includes(guard));
  if (missingStartGuards.length) {
    fail(`StartDuel is missing guards: ${missingStartGuards.join(", ")}`);
  } else {
    pass("StartDuel cannot take a dead or pending player");
  }

  const enqueueStart = source.indexOf("    TryEnqueue(Player : player) : void =");
  const enqueueEnd = source.indexOf("    RemoveFromQueue(Player : player, Reason : string) : void =");
  const enqueue = enqueueStart >= 0 && enqueueEnd > enqueueStart ? source.slice(enqueueStart, enqueueEnd) : "";
  const enqueueGuards = ["State.Bound = true", "State.InPending = false"];
  const missingEnqueueGuards = enqueueGuards.filter((guard) => !enqueue.includes(guard));
  if (missingEnqueueGuards.length) {
    fail(`TryEnqueue is missing guards: ${missingEnqueueGuards.join(", ")}`);
  } else {
    pass("Queue excludes pending players until they are released");
  }

  const closeChallenge = source.slice(
    source.indexOf("    CloseOpenChallenge("),
    source.indexOf("    IsOpenChallengeEligible(")
  );
  if (!closeChallenge.includes("CooldownUntil") || !closeChallenge.includes("OpenChallengeActive = false")) {
    fail("CloseOpenChallenge must clear the offer and start the close cooldown");
  } else {
    pass("Challenge close applies the 5 s cooldown and clears the offer");
  }

  if (!source.includes("TryEnqueue(Player)")) {
    fail("Slow bind path never re-enqueues a lobby player");
  } else {
    pass("Lobby enqueue retries after a slow character bind");
  }

  const runDuel = source.slice(source.indexOf("    RunDuel("), source.indexOf("    TryFreeze("));
  if (!runDuel.includes("WaitForArenaCharacters") || !runDuel.includes("AbortDuel") || runDuel.includes("Sleep(0.5)")) {
    fail("RunDuel must use the arena readiness handshake, not a fixed sleep");
  } else {
    pass("Arena countdown waits for both characters to bind");
  }

  const spawnLobby = source.slice(source.indexOf("    SpawnInLobby("), source.indexOf("    # ---------------------------- queue"));
  if (!spawnLobby.includes("ReleaseFromStasis")) {
    fail("Aborted arena entries are not released from stasis before the lobby spawn");
  } else {
    pass("Aborted entries release stasis before returning to the lobby");
  }

  const seasonArchive = source.slice(
    source.indexOf("    ArchiveSeasonProfile("),
    source.indexOf("    SeasonProfileFor(")
  );
  const pendingCareer = source.slice(
    source.indexOf("    ApplyPendingCareerLoss("),
    source.indexOf("    # ---------------------------- career record")
  );
  const careerResult = source.slice(
    source.indexOf("    RecordCareerResult("),
    source.indexOf("    RecordSeasonDraw(")
  );
  const combatStats = source.slice(
    source.indexOf("    RefreshCombatStats("),
    source.indexOf("    UpdateHud(")
  );
  const pendingSeason = source.slice(
    source.indexOf("\n    ApplyPendingSeasonLoss(Player : player) : void ="),
    source.indexOf("\n    # Apply a career loss")
  );
  const summaryChecks = [
    source.includes("LastSeasonText"),
    source.includes("LastSeasonLabel"),
    source.includes("ArchiveSeasonProfile(Player, Existing)"),
    seasonArchive.includes("LastSeasonRank") && seasonArchive.includes("PendingSeasonLoss"),
    pendingCareer.includes("LastSeason := Old.LastSeason"),
    careerResult.includes("LastSeason := Old.LastSeason"),
  ];
  if (summaryChecks.includes(false)) {
    fail("C-07 season summary is missing its archive, HUD line or career carry-over");
  } else {
    pass("C-07 archive and HUD symbols are present");
  }
  if (combatStats.includes("set SeasonProfiles")) {
    fail("The HUD refresh must not overwrite the stored season rank");
  } else {
    pass("HUD refresh does not rewrite the stored season rank");
  }
  const pendingClear = pendingSeason.indexOf("set State.PendingSeasonLoss = 0");
  const pendingWrite = pendingSeason.indexOf("set SeasonProfiles[Player] = NewProfile");
  if (pendingClear < 0 || pendingWrite < 0 || pendingClear < pendingWrite) {
    fail("A pending season loss must clear only after the profile write");
  } else {
    pass("Pending season loss clears only after the profile write");
  }

  const hud = source.slice(source.indexOf("    UpdateHud("), source.indexOf("    SetStatus("));
  const resultIndex = hud.indexOf("State.InResult = true");
  const duelIndex = hud.indexOf("State.InDuel = true");
  if (resultIndex < 0 || duelIndex < 0 || resultIndex > duelIndex) {
    fail("Result HUD must win over the live duel score branch");
  } else {
    pass("Result HUD is protected from score refreshes");
  }

  const countdownIndex = hud.indexOf("State.InCountdown = true");
  const scoreIndex = hud.indexOf("Hud.Status.SetText(DuelScoreText");
  if (
    countdownIndex < 0 ||
    countdownIndex < duelIndex ||
    scoreIndex < 0 ||
    countdownIndex > scoreIndex ||
    !hud.includes("DuelStartingText")
  ) {
    fail("Entry waiting/countdown HUD must not show a frozen 0-0 score");
  } else {
    pass("Entry waiting and countdown show the ready message, not 0-0");
  }

  const finishDuel = source.slice(source.indexOf("    FinishDuel("), source.indexOf("    OnPlayerRemoved("));
  const finishEnsureIndex = finishDuel.indexOf("EnsureUI(CurrentDuel.P1)");
  const finishStatusIndex = finishDuel.indexOf("SetStatus(WinnerOpt,");
  if (finishEnsureIndex < 0 || finishStatusIndex < 0 || finishEnsureIndex > finishStatusIndex) {
    fail("FinishDuel must create the HUD before writing the result text");
  } else {
    pass("Result text is written after the HUD is ensured");
  }

  if (source.includes("OutgoingId")) {
    fail("Unused OutgoingId state is back");
  } else {
    pass("No unused outgoing-challenge id remains");
  }

  const deadRematch = ["ShowRematch", "AcceptRematch", "RematchLoop", "HasRematch", "RematchTimeout"];
  const foundDeadRematch = deadRematch.filter((token) => source.includes(token));
  if (foundDeadRematch.length) {
    fail(`Dead 15 s rematch path is back: ${foundDeadRematch.join(", ")}`);
  } else {
    pass("No dead 15 s rematch path; the board is the rematch route");
  }

  const finishProtection = source.slice(source.indexOf("\n    FinishDuel(CurrentDuel : duel"), source.indexOf("\n    # ---------------------------- spawn / death"));
  const beginResult = source.slice(source.indexOf("\n    BeginResult(CurrentDuel : duel"), source.indexOf("\n    FinishDuel(CurrentDuel : duel"));
  if (!beginResult.includes("FreezeForResult(CurrentDuel.P1") || !finishProtection.includes("BeginResult(CurrentDuel)") || !finishProtection.includes("FreeArenaIfIdle(CurrentDuel.Arena, CurrentDuel.Id)")) {
    fail("FinishDuel must protect the result beat and free only its own arena");
  } else {
    pass("Result beat is protected and arena cleanup is duel-id guarded");
  }

  const elimination = source.slice(source.indexOf("\n    OnEliminated(Result : elimination_result)"), source.indexOf("\n    RespawnInArena(Player : player"));
  const resultGuardIndex = elimination.indexOf("State.InResult = true");
  const boundIndex = elimination.indexOf("State.Bound = true");
  if (resultGuardIndex < 0 || boundIndex < 0 || resultGuardIndex > boundIndex || !elimination.includes("BeginResult(CurrentDuel)")) {
    fail("OnEliminated must ignore a linger hit during the result beat");
  } else {
    pass("Result-beat eliminations cannot clear the pending result");
  }

  const mapVersePath = path.join(root, "map", "Content", "RapidHub.verse");
  if (!fs.existsSync(mapVersePath)) {
    fail("map/Content/RapidHub.verse is missing");
  } else if (!fs.readFileSync(mapVersePath).equals(fs.readFileSync(versePath))) {
    fail("verse/RapidHub.verse and map/Content/RapidHub.verse differ");
  } else {
    pass("Verse working and UEFN copies are identical");
  }
}

// ---------------------------------------------------------------------------
// Docs checks

const docsToScan = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules" || entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.name.endsWith(".md")) {
      docsToScan.push(full);
    }
  }
}
walk(root);

let fenceFailures = 0;
let linkFailures = 0;
let linkCount = 0;
for (const file of docsToScan) {
  const text = fs.readFileSync(file, "utf8");
  const fences = text.split(/\r?\n/).filter((line) => line.trimStart().startsWith("```"));
  if (fences.length % 2 !== 0) {
    fail(`${path.relative(root, file)} has an unclosed Markdown fence`);
    fenceFailures += 1;
  }

  for (const match of text.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    let target = match[1].trim().split(/\s+/)[0];
    if (!target || target.startsWith("#") || /^(https?:|mailto:)/i.test(target)) continue;
    target = target.split("#")[0];
    if (!target) continue;
    linkCount += 1;
    const resolved = path.resolve(path.dirname(file), target);
    if (!fs.existsSync(resolved)) {
      fail(`${path.relative(root, file)} links to missing ${target}`);
      linkFailures += 1;
    }
  }
}
if (!fenceFailures) pass(`Markdown fences are balanced (${docsToScan.length} files)`);
if (!linkFailures) pass(`Local Markdown links resolve (${linkCount} links)`);

const stale = [
  /not yet coded/i,
  /legacy code still defaults/i,
  /still routes challenges through the modal/i,
  /mutual prompt/i,
  /rematch prompt/i,
  /current open challenge gives every free player a modal/i,
  /open challenge \(fallback, implemented with the old prompt\)/i,
  /1\.5-2 s respawns/i,
  /enqueues after 1\.5 s/i,
  /the board shows a live state/i,
  /everything needed to publish/i,
  /defaults to \*\*2 s\*\* duel respawn/i,
  /PutInStasis.*0\.5 s spawn delay/i,
  /Product docs \| Complete:/i,
  /as coded today/i,
];
for (const file of docsToScan) {
  const text = fs.readFileSync(file, "utf8");
  for (const pattern of stale) {
    if (pattern.test(text)) {
      fail(`${path.relative(root, file)} still describes the old flow: ${pattern}`);
    }
  }
}
if (!failures.some((m) => m.includes("still describes the old flow"))) {
  pass("Docs no longer describe the modal/legacy challenge flow");
}

if (!fs.existsSync(readmePath) || !read("README.md").includes("docs/release-kit.md")) {
  fail("README does not link the release kit");
} else {
  pass("README links the release kit");
}
if (!fs.existsSync(releaseKitPath)) {
  fail("docs/release-kit.md is missing");
} else {
  const kit = fs.readFileSync(releaseKitPath, "utf8");
  if (!/Title|Short description|Thumbnail|Publish checklist/i.test(kit)) {
    fail("docs/release-kit.md does not contain publishing fields");
  } else {
    pass("Release kit contains the publishing fields");
  }
  const requiredMedia = [
    "rapidhub-thumbnail.png",
    "rapidhub-landscape-art-only.png",
    "rapidhub-portrait.png",
    "rapidhub-portrait-art-only.png",
    "rapidhub-logo.png",
  ];
  const missingMedia = requiredMedia.filter((name) => !kit.includes(name));
  if (missingMedia.length) {
    fail(`Release kit does not list every mandatory static image: ${missingMedia.join(", ")}`);
  } else {
    pass("Release kit lists all five mandatory static images");
  }
}

if (!fs.existsSync(path.join(root, "package.json"))) {
  fail("package.json is missing");
} else {
  pass("Release scripts are present");
}

const staticMedia = [
  { name: "rapidhub-thumbnail.png", width: 1920, height: 1080, slot: "landscape with logo" },
  { name: "rapidhub-landscape-art-only.png", width: 1920, height: 1080, slot: "landscape art-only" },
  { name: "rapidhub-portrait.png", width: 1440, height: 1920, slot: "portrait with logo" },
  { name: "rapidhub-portrait-art-only.png", width: 1440, height: 1920, slot: "portrait art-only" },
  { name: "rapidhub-logo.png", width: 1440, height: 608, slot: "transparent island-name logo" },
];
let mediaOk = true;
for (const media of staticMedia) {
  const mediaPath = path.join(root, "assets", media.name);
  const sourcePath = path.join(root, "assets", media.name.replace(/\.png$/, ".svg"));
  if (!fs.existsSync(mediaPath)) {
    fail(`assets/${media.name} is missing (${media.slot})`);
    mediaOk = false;
    continue;
  }
  if (!fs.existsSync(sourcePath)) {
    fail(`assets/${path.basename(sourcePath)} is missing (editable source for ${media.slot})`);
    mediaOk = false;
  }
  const png = fs.readFileSync(mediaPath);
  const width = png.readUInt32BE(16);
  const height = png.readUInt32BE(20);
  if (png.toString("ascii", 1, 4) !== "PNG" || width !== media.width || height !== media.height) {
    fail(`${media.name} must be a ${media.width} x ${media.height} PNG (got ${width} x ${height})`);
    mediaOk = false;
  }
  if (png.length > 5 * 1024 * 1024) {
    fail(`${media.name} exceeds the 5 MB Creator Portal limit`);
    mediaOk = false;
  }
}
if (mediaOk) {
  pass("All five mandatory Creator Portal PNG slots are present at the correct size");
}

console.log("");
if (failures.length) {
  console.error(`FAIL ${failures.length} issue(s):`);
  for (const message of failures) console.error(` - ${message}`);
  process.exit(1);
}
console.log("PASS static release checks complete");
