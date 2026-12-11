/*
 * RapidHub full-session uptime budget.
 *
 * tools/uptime-sim.js measures COMBAT time: alive in warmup or alive in a duel.
 * That is a ceiling, not what a player experiences. A real session also contains
 * seconds where the player cannot fight:
 *
 *   load       joining the island until the first spawn
 *   countdown  frozen at the start of every duel
 *   respawn    dead, waiting for the next life
 *   result     the post-duel beat before the arena releases you
 *   relobby    the spawn/teleport gap between the result beat and standing in the hub
 *              (the re-queue delay after that is spent alive in the hub, so it is active)
 *   alone      warmup with nobody else in it (odd player counts, empty hub)
 *
 * This model tracks all of them as explicit states and prints the ledger.
 * It ends duels at first-to-N instead of always running the 120 s cap, which is
 * what the rules actually do and which makes the fixed per-duel cost matter.
 *
 * Run: bun tools/uptime-budget.js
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

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

const BUCKETS = ["warmup", "duel", "alone", "countdown", "result", "relobby", "respawn", "load"];

export function simulate({
  players = 32,
  arenas = 10,
  seconds = 900,
  dt = 0.1,
  seed = 0,
  warmupLifeS = 35,
  duelLifeS = 20,
  respawnS = 2,
  lobbyRespawnS = 1.5,
  countdownS = 3,
  resultS = 2,
  relobbyS = 0.5,
  loadS = 20,
  elimsToWin = 3,
  duelCapS = 120,
  trainingDummies = true,
  // Keep at least this many players in the hub instead of filling every arena.
  // 0 = fill all arenas first (the matcher's default behaviour).
  warmupReserve = 0,
  warmupReserveMin = 8,
} = {}) {
  const rng = mulberry32(seed);
  const n = players;

  const state = new Array(n).fill("load");
  const timer = new Array(n).fill(loadS);
  const deathTimer = new Array(n).fill(Infinity);
  const arena = new Array(n).fill(-1);

  const arenaP = Array.from({ length: arenas }, () => []);
  const arenaScore = Array.from({ length: arenas }, () => [0, 0]);
  const arenaFree = new Array(arenas).fill(true);
  const arenaStartedAt = new Array(arenas).fill(0);

  const counts = Object.fromEntries(BUCKETS.map((b) => [b, 0]));
  let steps = 0;

  const total = Math.floor(seconds / dt);
  const winAt = 0; // include load-in: joining an island is time you are not playing

  const finishDuel = (a) => {
    for (const p of arenaP[a]) {
      if (state[p] === "duel" || state[p] === "duel_dead" || state[p] === "countdown") {
        state[p] = "result";
        timer[p] = resultS;
      }
    }
  };

  for (let step = 0; step < total; step++) {
    const t = step * dt;

    for (let a = 0; a < arenas; a++) {
      if (arenaFree[a]) continue;
      const live = arenaP[a].filter((p) => state[p] === "duel" || state[p] === "duel_dead");
      if (live.length === 0) continue;
      if (t >= arenaStartedAt[a] + duelCapS) finishDuel(a);
    }

    for (let p = 0; p < n; p++) {
      switch (state[p]) {
        case "load":
          timer[p] -= dt;
          if (timer[p] <= 0) {
            state[p] = "warmup";
            deathTimer[p] = expovariate(rng, 1 / warmupLifeS);
          }
          break;

        case "warmup":
          deathTimer[p] -= dt;
          if (deathTimer[p] <= 0) {
            state[p] = "warmup_dead";
            timer[p] = lobbyRespawnS;
          }
          break;

        case "warmup_dead":
          timer[p] -= dt;
          if (timer[p] <= 0) {
            state[p] = "warmup";
            deathTimer[p] = expovariate(rng, 1 / warmupLifeS);
          }
          break;

        case "countdown":
          timer[p] -= dt;
          if (timer[p] <= 0) {
            state[p] = "duel";
            deathTimer[p] = expovariate(rng, 1 / duelLifeS);
          }
          break;

        case "duel":
          deathTimer[p] -= dt;
          if (deathTimer[p] <= 0) {
            const a = arena[p];
            const slot = arenaP[a].indexOf(p);
            const opp = 1 - slot;
            arenaScore[a][opp] += 1;
            if (arenaScore[a][opp] >= elimsToWin) {
              finishDuel(a);
            } else {
              state[p] = "duel_dead";
              timer[p] = respawnS;
            }
          }
          break;

        case "duel_dead":
          timer[p] -= dt;
          if (timer[p] <= 0) {
            state[p] = "duel";
            deathTimer[p] = expovariate(rng, 1 / duelLifeS);
          }
          break;

        case "result":
          timer[p] -= dt;
          if (timer[p] <= 0) {
            // lobby respawn + re-queue before the matchmaker may pick this player
            state[p] = "relobby";
            timer[p] = relobbyS;
            arena[p] = -1;
          }
          break;

        case "relobby":
          timer[p] -= dt;
          if (timer[p] <= 0) {
            state[p] = "warmup";
            deathTimer[p] = expovariate(rng, 1 / warmupLifeS);
          }
          break;
      }
    }

    // release finished arenas
    for (let a = 0; a < arenas; a++) {
      if (arenaFree[a]) continue;
      const still = arenaP[a].some(
        (p) => state[p] === "duel" || state[p] === "duel_dead" || state[p] === "countdown"
      );
      if (!still) {
        arenaFree[a] = true;
        arenaP[a] = [];
        arenaScore[a] = [0, 0];
      }
    }

    // pairing: only players standing in the warmup can be pulled
    let warm = [];
    for (let p = 0; p < n; p++) if (state[p] === "warmup") warm.push(p);

    for (let a = 0; a < arenas && warm.length >= 2; a++) {
      if (!arenaFree[a]) continue;
      if (warmupReserve > 0 && n >= warmupReserveMin && warm.length - 2 < warmupReserve) break;
      const i = Math.floor(rng() * warm.length);
      const p1 = warm.splice(i, 1)[0];
      const j = Math.floor(rng() * warm.length);
      const p2 = warm.splice(j, 1)[0];
      arenaFree[a] = false;
      arenaP[a] = [p1, p2];
      arenaScore[a] = [0, 0];
      arenaStartedAt[a] = t;
      for (const p of [p1, p2]) {
        state[p] = "countdown";
        timer[p] = countdownS;
        arena[p] = a;
      }
    }

    if (step >= winAt) {
      steps++;
      let warmAlive = 0;
      for (let p = 0; p < n; p++) if (state[p] === "warmup") warmAlive++;
      for (let p = 0; p < n; p++) {
        switch (state[p]) {
          case "warmup":
            // a warmup with no one else in it only counts if the hub has targets
            if (warmAlive >= 2 || trainingDummies) counts.warmup++;
            else counts.alone++;
            break;
          case "duel":
            counts.duel++;
            break;
          case "countdown":
            counts.countdown++;
            break;
          case "result":
            counts.result++;
            break;
          case "relobby":
            counts.relobby++;
            break;
          case "warmup_dead":
          case "duel_dead":
            counts.respawn++;
            break;
          case "load":
            counts.load++;
            break;
        }
      }
    }
  }

  const denom = steps * n;
  const pct = (b) => (100 * counts[b]) / denom;

  return {
    activePct: pct("warmup") + pct("duel"),
    warmupPct: pct("warmup"),
    duelPct: pct("duel"),
    alonePct: pct("alone"),
    countdownPct: pct("countdown"),
    resultPct: pct("result"),
    relobbyPct: pct("relobby"),
    respawnPct: pct("respawn"),
    loadPct: pct("load"),
  };
}

function overSeeds(opts, seeds = 12) {
  const rows = [];
  for (let s = 0; s < seeds; s++) rows.push(simulate({ ...opts, seed: s }));
  const out = {};
  for (const k of Object.keys(rows[0])) out[k] = mean(rows.map((r) => r[k]));
  return out;
}

const fmt = (x, w = 6) => String(x.toFixed(1)).padStart(w);

// Three configurations. ASIS is what verse/RapidHub.verse ships with today.
// SHIP is the tuning this spec asks for. TIGHT is the floor if playtests are bad.
const ASIS = { countdownS: 3, resultS: 2, respawnS: 2, lobbyRespawnS: 1.5, relobbyS: 0.5 };
const SHIP = { countdownS: 1.0, resultS: 0.2, respawnS: 1.0, lobbyRespawnS: 0.3, relobbyS: 0.3 };
const TIGHT = { countdownS: 1.0, resultS: 0.2, respawnS: 1.0, lobbyRespawnS: 0.3, relobbyS: 0.3 };

const COMMON = { loadS: 20, elimsToWin: 5, duelCapS: 180, warmupLifeS: 35, duelLifeS: 20 };

if (import.meta.main) {
  console.log("RAPIDHUB UPTIME BUDGET - full session, 15 min, load-in included");
  console.log("active = fighting in the warmup or fighting in a duel");
  console.log();

  console.log("A) WHERE THE TIME GOES (32 players, 10 arenas)");
  console.log("   tuning  active  warmup    duel  countdown   result  relobby  respawn   load");
  for (const [label, opts] of [
    ["spec", SHIP],
    ["tight", TIGHT],
  ]) {
    const a32 = overSeeds({ ...COMMON, ...opts, players: 32 });
    console.log(
      `  ${label.padEnd(7)}${fmt(a32.activePct)}% ${fmt(a32.warmupPct)}% ${fmt(
        a32.duelPct
      )}% ${fmt(a32.countdownPct, 10)}% ${fmt(a32.resultPct, 8)}% ${fmt(
        a32.relobbyPct,
        8
      )}% ${fmt(a32.respawnPct, 8)}% ${fmt(a32.loadPct, 6)}%`
    );
  }

  console.log();
  console.log("B) WHICH KNOB ACTUALLY MOVES THE NUMBER (32 players)");
  console.log("   change                                        active %");
  const rows = [
    ["original model defaults (3 s countdown, 2 s beat, 2 s respawn)", ASIS],
    ["countdown 3 s -> 1.5 s", { ...ASIS, countdownS: 1.5 }],
    ["result beat 2 s -> 1 s", { ...ASIS, resultS: 1.0 }],
    ["duel respawn 2 s -> 1.2 s", { ...ASIS, respawnS: 1.2 }],
    ["lobby respawn 1.5 s -> 0.8 s", { ...ASIS, lobbyRespawnS: 0.8 }],
    ["spec tuning (all of them)", SHIP],
    ["tight tuning (1 s / 0.8 s / 1 s / 0.6 s)", TIGHT],
  ];
  for (const [label, opts] of rows) {
    const r = overSeeds({ ...COMMON, ...opts, players: 32 });
    console.log(`  ${label.padEnd(46)}${fmt(r.activePct, 8)}%`);
  }

  console.log();
  console.log("C) POPULATION CURVE (10 arenas)");
  console.log("   players   spec %   tight %   warmup % (tight)");
  for (const n of [1, 2, 3, 4, 5, 6, 8, 12, 16, 20, 24, 28, 32]) {
    const s = overSeeds({ ...COMMON, ...SHIP, players: n });
    const t = overSeeds({ ...COMMON, ...TIGHT, players: n });
    console.log(
      `${String(n).padStart(9)} ${fmt(s.activePct, 8)}% ${fmt(t.activePct, 8)}% ${fmt(
        t.warmupPct,
        15
      )}%`
    );
  }

  console.log();
  console.log("D) LOW POPULATION: WHAT A TRAINING RANGE IS WORTH");
  console.log("   players   active with targets   active without");
  for (const n of [1, 3, 5, 7]) {
    const withT = overSeeds({ ...COMMON, ...TIGHT, players: n, trainingDummies: true });
    const noT = overSeeds({ ...COMMON, ...TIGHT, players: n, trainingDummies: false });
    console.log(
      `${String(n).padStart(9)}  ${fmt(withT.activePct, 18)}% ${fmt(noT.activePct, 14)}%`
    );
  }

  console.log();
  console.log("E) WORST CASE: EVERY DUEL IS A QUICK STOMP (mixed skill, first to 5)");
  console.log("   a fast duel amortises the fixed cost over less fighting");
  console.log("   tuning                                            active %");
  for (const [label, opts] of [
    ["original model defaults", ASIS],
    ["spec", SHIP],
    ["shipping (tight)", TIGHT],
  ]) {
    const r = overSeeds({ ...COMMON, ...opts, players: 32, duelLifeS: 12 });
    console.log(`  ${label.padEnd(46)}${fmt(r.activePct, 8)}%`);
  }

  console.log();
  console.log("F) ARENA COUNT AT 32 PLAYERS (shipping tuning)");
  console.log("   arenas   active %   duel %   note");
  for (const a of [8, 10, 12, 14, 16]) {
    const r = overSeeds({ ...COMMON, ...TIGHT, players: 32, arenas: a });
    const warm = 32 - Math.min(32, a * 2);
    console.log(
      `${String(a).padStart(8)}  ${fmt(r.activePct, 8)}% ${fmt(r.duelPct, 6)}%   ${warm} in warmup`
    );
  }

  console.log();
  console.log("H) WARMUP RESERVE: KEEP 3 IN THE HUB INSTEAD OF FILLING EVERY ARENA");
  console.log("   players   active(no reserve)   active(reserve 3)   warmup(no)   warmup(res)");
  for (const n of [8, 12, 16, 24, 28, 32]) {
    const off = overSeeds({ ...COMMON, ...TIGHT, players: n, warmupReserve: 0 });
    const on = overSeeds({ ...COMMON, ...TIGHT, players: n, warmupReserve: 3 });
    console.log(
      `${String(n).padStart(9)} ${fmt(off.activePct, 19)}% ${fmt(on.activePct, 19)}% ${fmt(
        off.warmupPct,
        12
      )}% ${fmt(on.warmupPct, 12)}%`
    );
  }

  console.log();
  console.log("Target: >= 85% at every population with 2+ players, 88%+ at 16+.");
}
