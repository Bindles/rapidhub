import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";

const [logPath] = process.argv.slice(2);
if (!logPath) {
  console.error("Usage: node tools/measure-uptime.mjs <playtest-log>");
  process.exit(2);
}

const target = 85;
const current = new Map();
const completed = [];
let peakPlayers = 0;
let liveDuels = 0;
const lines = createInterface({
  input: createReadStream(logPath),
  crlfDelay: Infinity,
});

for await (const line of lines) {
  if (line.includes("RapidHub: starting")) {
    current.clear();
    completed.length = 0;
    peakPlayers = 0;
    liveDuels = 0;
    continue;
  }
  if (line.includes("RapidHub: DUEL event=live ")) liveDuels += 1;

  const event = line.match(/RapidHub: UPTIME player=(P\d+) event=(start|sample|leave)(.*)/);
  if (!event) continue;
  const [, player, kind, fields] = event;

  if (kind === "start") {
    const previous = current.get(player);
    if (previous) completed.push(previous);
    current.set(player, null);
    peakPlayers = Math.max(peakPlayers, current.size);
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
console.log(`Lowest player window: ${lowest.toFixed(1)}%. Windows ending at the latest sample: ${partial}.`);
console.log(`Target: ${target}%. ${uptime >= target ? "Met" : "Below target"} in this capture.`);
process.exitCode = uptime >= target ? 0 : 1;
