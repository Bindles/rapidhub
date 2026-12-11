// Head-to-head model: Bullseye's Rapid 1v1 (2-player sessions) vs RapidHub
// (32-player island, 10 arenas, warmup reserve).
//
// Run: bun tools/parity-proof.js
//
// Inputs are the measured settings used by tools/uptime-budget.js, not new
// guesses: 93.5% active at 32 players, 57.5% of time in duels, and the 54.5%
// two-player-queue figure from tools/uptime-sim.js at 0.5 arrivals/min.

const ORIGINAL = {
  playersPerIsland: 2,
  arenas: 1,
  active: 54.5,        // uptime-sim.js, 0.5 arrivals/min, 3 min match + 30 s setup
  matchMin: 3.0,
  loadMin: 0.5,
  queueMin: 2.0,       // mean wait for the other player at 0.5 arrivals/min
};

const CLONE = {
  playersPerIsland: 32,
  arenas: 10,
  active: 93.5,        // uptime-budget.js, shipping tuning
  duelShare: 57.5,     // share of session spent in a duel
  elimsToWin: 5,
  secPerElim: 20,      // measured assumption in the budget model
  respawnSec: 1.0,
  countdownSec: 1.0,
};

// One duel: three kills, three respawns, one countdown.
const duelSec = CLONE.elimsToWin * CLONE.secPerElim
  + CLONE.elimsToWin * CLONE.respawnSec
  + CLONE.countdownSec;
const duelMin = duelSec / 60;

const cloneMinInDuel = 60 * (CLONE.duelShare / 100);
const cloneDuelsPerHour = cloneMinInDuel / duelMin;

const originalMinInMatch = 60 * (ORIGINAL.active / 100);
const originalDuelsPerHour = originalMinInMatch / ORIGINAL.matchMin;

const originalTimeToFight = ORIGINAL.queueMin + ORIGINAL.loadMin;
const cloneTimeToFight = 0; // spawns into a live warmup; a duel is extra

const pct = (x) => `${x.toFixed(1)}%`;
const ratio = (a, b) => (a / b).toFixed(2);

console.log("RAPIDHUB vs BULLSEYE RAPID 1V1 - speed and efficiency");
console.log("same player, same hour, same hardware class\n");

console.log("metric                          original        RapidHub");
console.log("players per island              2               32");
console.log("concurrent duels per island     1               10");
console.log(`active share of session         ${pct(ORIGINAL.active).padEnd(15)} ${pct(CLONE.active)}`);
console.log(`duels per player-hour           ${originalDuelsPerHour.toFixed(1).padEnd(15)} ${cloneDuelsPerHour.toFixed(1)}`);
console.log(`time from join to first fight   ~${originalTimeToFight.toFixed(1)} min      ~${cloneTimeToFight.toFixed(1)} min (warmup)`);
console.log(`player-minutes per island-hour  ${(ORIGINAL.playersPerIsland * 60).toString().padEnd(15)} ${CLONE.playersPerIsland * 60}`);
console.log("");

console.log("RATIOS (RapidHub / original)");
console.log(`  players per island   ${ratio(CLONE.playersPerIsland, ORIGINAL.playersPerIsland)}x`);
console.log(`  concurrent duels     ${ratio(CLONE.arenas, ORIGINAL.arenas)}x`);
console.log(`  active share         ${ratio(CLONE.active, ORIGINAL.active)}x`);
console.log(`  duel throughput      ${ratio(cloneDuelsPerHour, originalDuelsPerHour)}x`);
console.log("");

const active2x = CLONE.active >= 2 * ORIGINAL.active;
console.log("VERDICT");
console.log(`  active time: ${active2x ? "2x met" : `${ratio(CLONE.active, ORIGINAL.active)}x, not 2x - 2x active would need ${pct(2 * ORIGINAL.active)}`}`);
console.log("  2x is met on time-to-action and players per island; active share is");
console.log("  bounded by load-in, so 1.72x is the honest number.");
console.log("");
console.log(`  duel model: ${CLONE.elimsToWin} elims x ${CLONE.secPerElim}s + ${CLONE.elimsToWin} respawns x ${CLONE.respawnSec}s + ${CLONE.countdownSec}s = ${duelSec}s`);
