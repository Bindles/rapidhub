/*
 * RapidHub uptime model.
 *
 * A) 2-player island: every match needs a fresh 2-player session. Queue time
 *    is structurally half (or more) of the player's time.
 * B) Endless 1v1 ZB: one 32-player island with 10 sub-arenas and a warmup FFA.
 *    Waiting for a 1v1 is spent playing, so active uptime stays high.
 *
 * Run: bun tools/uptime-sim.js
 */

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function expovariate(rng, rate) {
  return -Math.log(1 - rng()) / rate;
}

function mean(xs) {
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

function pairActivePct(lamPerMinute, matchSeconds = 180, setupSeconds = 30) {
  if (lamPerMinute <= 0) return 0;
  // Simple per-player cycle: wait for the next opponent, play, then pay the
  // queue/session overhead. Mean wait is one interarrival gap.
  const meanWait = 60 / lamPerMinute;
  return (100 * matchSeconds) / (matchSeconds + meanWait + setupSeconds);
}

function simulateHub({
  players = 32,
  arenas = 10,
  seconds = 3600,
  dt = 0.1,
  seed = 0,
  warmupLifeS = 35,
  duelLifeS = 20,
  respawnS = 2,
  duelLengthS = 180,
} = {}) {
  const rng = mulberry32(seed);
  const n = players;
  const state = new Array(n).fill("warmup");
  const timer = new Array(n).fill(0);
  const deathTimer = Array.from({ length: n }, () => expovariate(rng, 1 / warmupLifeS));
  const arenaOf = new Array(n).fill(-1);
  const arenaEnd = new Array(arenas).fill(0);
  const arenaUsed = new Array(arenas).fill(false);
  const warmupSince = new Array(n).fill(0);
  const waits = [];

  let activeSteps = 0;
  let duelSteps = 0;
  let totalSteps = 0;
  let warmupSteps = 0;

  const steps = Math.floor(seconds / dt);
  const cutoff = Math.floor(120 / dt);

  for (let step = 0; step < steps; step++) {
    const t = step * dt;

    for (let a = 0; a < arenas; a++) {
      if (arenaUsed[a] && t >= arenaEnd[a]) {
        for (let p = 0; p < n; p++) {
          if (arenaOf[p] === a && (state[p] === "duel" || state[p] === "duel_dead")) {
            state[p] = "warmup";
            arenaOf[p] = -1;
            deathTimer[p] = expovariate(rng, 1 / warmupLifeS);
            warmupSince[p] = t;
          }
        }
        arenaUsed[a] = false;
      }
    }

    for (let p = 0; p < n; p++) {
      const s = state[p];
      if (s === "warmup") {
        deathTimer[p] -= dt;
        if (deathTimer[p] <= 0) {
          state[p] = "warmup_dead";
          timer[p] = respawnS;
        }
      } else if (s === "warmup_dead") {
        timer[p] -= dt;
        if (timer[p] <= 0) {
          state[p] = "warmup";
          deathTimer[p] = expovariate(rng, 1 / warmupLifeS);
          warmupSince[p] = t;
        }
      } else if (s === "duel") {
        deathTimer[p] -= dt;
        if (deathTimer[p] <= 0) {
          state[p] = "duel_dead";
          timer[p] = respawnS;
        }
      } else if (s === "duel_dead") {
        timer[p] -= dt;
        if (timer[p] <= 0) {
          state[p] = "duel";
          deathTimer[p] = expovariate(rng, 1 / duelLifeS);
        }
      }
    }

    let free = [];
    for (let a = 0; a < arenas; a++) if (!arenaUsed[a]) free.push(a);
    let warm = [];
    for (let p = 0; p < n; p++) if (state[p] === "warmup") warm.push(p);

    while (free.length > 0 && warm.length >= 2) {
      const a = free.shift();
      const i1 = Math.floor(rng() * warm.length);
      const p1 = warm.splice(i1, 1)[0];
      const i2 = Math.floor(rng() * warm.length);
      const p2 = warm.splice(i2, 1)[0];
      for (const p of [p1, p2]) {
        state[p] = "duel";
        arenaOf[p] = a;
        deathTimer[p] = expovariate(rng, 1 / duelLifeS);
        waits.push(t - warmupSince[p]);
      }
      arenaUsed[a] = true;
      arenaEnd[a] = t + duelLengthS;
    }

    if (step >= cutoff) {
      totalSteps += n;
      for (let p = 0; p < n; p++) {
        if (state[p] === "warmup" || state[p] === "duel") activeSteps++;
        if (state[p] === "duel" || state[p] === "duel_dead") duelSteps++;
        if (state[p] === "warmup") warmupSteps++;
      }
    }
  }

  return {
    activePct: (100 * activeSteps) / totalSteps,
    inDuelPct: (100 * duelSteps) / totalSteps,
    warmupPct: (100 * warmupSteps) / totalSteps,
    meanDuelWaitS: waits.length ? mean(waits) : 0,
  };
}

function meanOverSeeds(fn, seeds, makeArgs) {
  const rows = seeds.map((seed) => fn(...makeArgs(seed)));
  const out = {};
  for (const key of Object.keys(rows[0])) out[key] = mean(rows.map((r) => r[key]));
  return out;
}

const seeds = Array.from({ length: 12 }, (_, i) => i);

console.log("A) 2-PLAYER ISLAND (Bullseye-style structural queue, per-player estimate)");
console.log("   match 3 min + 30 s queue/session overhead; each match needs a fresh pair");
console.log("   arrivals/min    mean wait    active %");
for (const lam of [0.25, 0.5, 1, 2, 4, 8, 16, 32]) {
  const active = pairActivePct(lam);
  console.log(
    `${String(lam.toFixed(2)).padStart(13)} ${String(Math.round(60 / lam) + "s").padStart(12)} ${active.toFixed(1).padStart(10)}%`
  );
}

console.log();
console.log("B) ENDLESS 1V1 ZB (one 32-player island, 10 arenas, warmup is active)");
console.log("   duel length = 3 min; 2 s respawns; warmup death every 35 s");
console.log("   players   active %   in duel %   warmup %   duel wait");
for (const n of [16, 24, 32]) {
  const r = meanOverSeeds(
    (seed, players) => simulateHub({ players, arenas: 10, seed }),
    seeds,
    (seed) => [seed, n]
  );
  console.log(
    `${String(n).padStart(10)} ${r.activePct.toFixed(1).padStart(9)}% ${r.inDuelPct
      .toFixed(1)
      .padStart(10)}% ${r.warmupPct.toFixed(1).padStart(8)}% ${String(
      Math.round(r.meanDuelWaitS) + "s"
    ).padStart(10)}`
  );
}

console.log();
console.log("C) HUB SENSITIVITY (32 players, 10 arenas)");
console.log("   respawn   warmup life   active %");
for (const [respawnS, warmupLifeS, duelLifeS] of [
  [2, 35, 20],
  [3, 35, 20],
  [2, 25, 15],
  [3, 25, 15],
]) {
  const r = meanOverSeeds(
    (seed, respawn, warmupLife) =>
      simulateHub({ players: 32, arenas: 10, seed, respawnS: respawn, warmupLifeS: warmupLife, duelLifeS }),
    seeds,
    (seed) => [seed, respawnS, warmupLifeS]
  );
  console.log(
    `${String(respawnS + "s").padStart(10)} ${String(warmupLifeS + "s").padStart(12)} ${r.activePct.toFixed(1).padStart(10)}%`
  );
}

console.log();
console.log("Target: >= 85% active. Active = alive in warmup or in a duel.");
console.log("The hub clears the target because waiting for a 1v1 is spent playing.");
