import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";

const [logPath, scope] = process.argv.slice(2);
if (!logPath || (scope !== undefined && scope !== "--full-lobby")) {
  console.error("Usage: node tools/measure-uptime.mjs <playtest-log> [--full-lobby]");
  process.exit(2);
}

const target = 85;
const current = new Map();
const completed = [];
const openDuels = new Map();
let peakPlayers = 0;
let liveDuels = 0;
let endedDuels = 0;
let peakConcurrentDuels = 0;
let peakFullLobbyDuels = 0;
let reserveChecks = 0;
let reserveViolations = 0;
let fivePlayerPairings = 0;
let courtConflicts = 0;
const lines = createInterface({
  input: createReadStream(logPath),
  crlfDelay: Infinity,
});

for await (const line of lines) {
  if (line.includes("RapidHub: starting")) {
    current.clear();
    completed.length = 0;
    openDuels.clear();
    peakPlayers = 0;
    liveDuels = 0;
    endedDuels = 0;
    peakConcurrentDuels = 0;
    peakFullLobbyDuels = 0;
    reserveChecks = 0;
    reserveViolations = 0;
    fivePlayerPairings = 0;
    courtConflicts = 0;
    continue;
  }
  const duel = line.match(/RapidHub: DUEL event=(start|live|end|abort) id=(\d+)(.*)/);
  if (duel) {
    const [, phase, id, fields] = duel;
    if (phase === "live" && !openDuels.has(id)) {
      const arena = fields.match(/\barena=(\d+)\b/)?.[1];
      if (arena !== undefined) {
        if ([...openDuels.values()].includes(arena)) courtConflicts += 1;
        liveDuels += 1;
        openDuels.set(id, arena);
        const occupiedCourts = new Set(openDuels.values()).size;
        peakConcurrentDuels = Math.max(peakConcurrentDuels, occupiedCourts);
        if (current.size === 32) peakFullLobbyDuels = Math.max(peakFullLobbyDuels, occupiedCourts);
      }
    }
    if (phase === "end" && openDuels.delete(id)) endedDuels += 1;
    if (phase === "abort") openDuels.delete(id);
    const auto = fields.match(/\bsource=auto ready_before=(\d+) ready_after=(\d+)\b/);
    if (phase === "start" && auto) {
      const before = Number(auto[1]);
      const after = Number(auto[2]);
      reserveChecks += 1;
      if (before < 5 || after < 3 || before - after !== 2) reserveViolations += 1;
      if (before === 5 && after === 3) fivePlayerPairings += 1;
    }
  }

  const event = line.match(/RapidHub: UPTIME player=(P\d+) event=(start|sample|leave)(.*)/);
  if (!event) continue;
  const [, player, kind, fields] = event;

  if (kind === "start") {
    const previous = current.get(player);
    if (previous) completed.push(previous);
    current.set(player, null);
    peakPlayers = Math.max(peakPlayers, current.size);
    if (current.size === 32) peakFullLobbyDuels = Math.max(peakFullLobbyDuels, new Set(openDuels.values()).size);
    continue;
  }
  if (!current.has(player)) continue;

  const values = fields.match(/active_s=(\S+) total_s=(\S+)/);
  if (!values) continue;
  const active = Number(values[1]);
  const total = Number(values[2]);
  if (!Number.isFinite(active) || !Number.isFinite(total) || total <= 0 || active < 0) continue;

  const window = { player, active: Math.min(active, total), total, left: kind === "leave" };
  if (kind === "leave") {
    completed.push(window);
    current.delete(player);
  } else {
    current.set(player, window);
  }
}

const windows = [...completed, ...current.values()].filter(Boolean);
if (windows.length === 0) {
  console.error("No measured play windows found. Use a log containing start and sample or leave events.");
  process.exit(2);
}

const active = windows.reduce((sum, window) => sum + window.active, 0);
const total = windows.reduce((sum, window) => sum + window.total, 0);
const uptime = (100 * active) / total;
const lowest = Math.min(...windows.map((window) => (100 * window.active) / window.total));
const partial = windows.filter((window) => !window.left).length;

console.log(`Active play: ${uptime.toFixed(1)}% across ${windows.length} player windows.`);
console.log(`Latest round: ${peakPlayers} players observed at once. Duels started: ${liveDuels}.`);
console.log(`Duels ended: ${endedDuels}. Peak concurrent duels: ${peakConcurrentDuels}. Peak at 32 players: ${peakFullLobbyDuels}.`);
console.log(`Automatic warmup reserve: ${reserveChecks} checks, ${reserveViolations} violations, ${fivePlayerPairings} five-to-three pairings. Court conflicts: ${courtConflicts}.`);
console.log(`Lowest player window: ${lowest.toFixed(1)}%. Windows ending at the latest sample: ${partial}.`);
console.log(`Target: ${target}%. ${uptime >= target ? "Met" : "Below target"} in this capture.`);
const fullLobbyPassed = peakFullLobbyDuels === 10 && courtConflicts === 0 && endedDuels > 0 && reserveChecks > 0 && reserveViolations === 0;
if (scope === "--full-lobby") {
  console.log(`Full-lobby evidence: ${fullLobbyPassed ? "met" : "incomplete or failing"}. Requires ten live courts at 32 players, a completed duel, and valid reserve telemetry.`);
}
process.exitCode = uptime >= target && (scope !== "--full-lobby" || fullLobbyPassed) ? 0 : 1;
