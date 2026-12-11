# Uptime model

> **Read this first.** `tools/uptime-sim.js` measures **combat time** only: alive in the warmup or alive in a duel. It does not pay for load-in, the duel countdown, the result beat or the re-queue gap, so its numbers are a ceiling, not the shipping figure. The contract in [`product-spec.md`](product-spec.md) uses `tools/uptime-budget.js`, which tracks every second of a session as an explicit state. Shipping numbers: **93.5%** at 32 players, **91.4-93.5%** from 2 to 32, **91.1%** worst case (every duel a quick stomp), with the warmup reserve and the four training targets. Run `bun tools/uptime-budget.js` for the current table. The sections below are kept because they explain the queue argument and the combat-time comparison.

Run it yourself:

```bash
bun tools/uptime-sim.js
```

The model is deliberately conservative: it counts a player as active only while **alive in the warmup or alive in a duel**. Deaths, respawns and loading are inactive. It does not count the lobby screen, because the design removes it.

## A. The 2-player baseline

Assumptions:

- Match length: **180 s** (3 minutes).
- Queue/session overhead: **30 s** per pair (matchmaking UI, session create/join, loading).
- Arrivals are Poisson at `lambda` players/minute.
- Each match needs a fresh pair; there are unlimited servers.

For a pair formed after wait `W`:

```text
active = 180 / (180 + 30 + W)
```

The mean wait is one interarrival gap (`60 / lambda`), charged to the player who is waiting for a partner. This is the simple per-player view; it is calibrated to the observed ~50/50 split, not to an optimistic queue.

| Arrivals/min | Mean wait | Active |
|---:|---:|---:|
| 0.25 | 240 s | 40.0% |
| 0.50 | 120 s | **54.5%** |
| 1.00 | 60 s | 66.7% |
| 2.00 | 30 s | 75.0% |
| 4.00 | 15 s | 80.0% |
| 8.00 | 7.5 s | 82.8% |
| 16.00 | 3.75 s | 84.2% |
| 32.00 | 1.9 s | 85.0% |

**Interpretation:** at 16 arrivals/min the 2-player model is still only **84.2%**, and it needs an unrealistic ~32 arrivals/min into the same pool to just reach 85%. The zero-wait ceiling is **85.7%**, because 30 s of setup is paid every 3-minute match. The observed 50/50 split corresponds to roughly 0.4 arrivals/min - a normal population for one map's regional pool. More players joining the map do not help if they are spread across separate 2-player sessions.

## B. RapidHub (historical V1 model)

> This section models the original V1 plan: 12 arenas, 120 s, first-to-3. The shipped build is
> **10 arenas, first-to-5, 180 s cap**. `tools/uptime-budget.js` is authoritative. The section is
> kept because it explains the queue argument.

Assumptions:

- One island, **32 players**, **12 arenas**.
- Duel length: **120 s** (first to 3, or cap).
- Warmup death every **35 s**; duel death every **20 s**.
- Respawn: **2 s** in both warmup and duel.
- Every free arena is filled from the warmup; no artificial reserve.
- Simulation: 3,600 s, 0.1 s steps, 12 seeds, 120 s startup discarded.

Measured averages:

| Players | Active | In a scheduled duel | In warmup | Mean wait for a duel |
|---:|---:|---:|---:|---:|
| 16 | 90.9% | 100.0% | 0.0% | 0 s |
| 24 | 91.0% | 100.0% | 0.0% | 0 s |
| **32** | **91.9%** | **75.0%** | **23.6%** | **8 s** |

At 16-24 players there are more arenas than pairs, so everyone who wants a 1v1 is in one; the warmup is empty. At 32 players, 24 are in scheduled duels and 8 are in the warmup. The 8 waiting players are still fighting, so their time is active. That is the whole trick.

## C. Sensitivity

The 85% target has a margin, but it depends on fast respawns:

| Respawn | Warmup life | Active (32 players) |
|---:|---:|---:|
| 2 s | 35 s | **91.9%** |
| 3 s | 35 s | 88.3% |
| 2 s | 25 s | 89.4% |
| 3 s | 25 s | **85.0%** |

The table above models the conservative **2 s** duel and **1.5 s** lobby respawns, not the shipping defaults. The engine ships with **1.0 s** `RespawnDelay` and **0.6 s** `LobbyRespawnDelay`. Do not raise respawns above 3 s without re-running the model; at 3 s and a very lethal warmup, the design lands exactly on the target with no margin.

## D. What "85% active" means - and what it does not

There are two different metrics:

- **Active uptime** (the target): alive in warmup or in a duel. On this combat-time model RapidHub measures **91.9%** at 32 players; once load-in, countdown, result beat and re-queue are paid it is **90.3%**, which is the shipping figure in `product-spec.md`.
- **Scheduled-duel share**: time inside one of the dedicated 1v1 arenas. The V1 model below used 12 arenas and **75%**; the shipped build uses **10 arenas**, so more players are in the warmup. If strict-duel share matters more, add courses without changing the Verse code; the arrays and match loop scale with the number of spawn pads.

The V1 design chose 12 arenas because the user's goal is to stop *queueing*, not to eliminate the warmup. The warmup is the product: it produces the 1v1v1 chaos, the challenge board and the social loop. If strict-duel share matters more, add two arenas without changing the Verse code; the arrays and match loop scale with the number of spawn pads.

## E. In-game instrumentation

`RapidHub.verse` accumulates active seconds instead of subtracting dead time. A player is active only while `Bound` and outside both `InCountdown` and `InResult`; load-in, death, the countdown, the result beat and the re-queue gap therefore accrue nothing. `JoinedAt` starts on `PlayerAddedEvent`, and the device writes:

```text
RapidHub: UPTIME player=P3 event=leave active_s=... total_s=... pct=...
RapidHub: QUEUE event=pair duel=... arena=... p1=P1 ... p2=P2 ... at=...
RapidHub: DUEL event=end id=... arena=... winner=P1 ... at=...
RapidHub: DUEL event=lobby id=... player=P1 at=...
```

Samples every `UptimeLogInterval` (60 s) make a running session measurable; the final `event=leave` line is the whole-session ratio. The queue and duel lines expose the wait and turnaround gaps. Use it at 8, 16 and 32 players and compare. Field schema and AC mappings: [`design.md`](design.md#uptime-instrumentation).
