# Scale test runs — 5, 16 and 32 players

Status: **not run.** Run this sheet after [`two-human-test.md`](two-human-test.md)
passes. It covers SP-11, SP-12 and AC-15 to AC-22. It does not cover season,
career, the eight boards, party targeting, the cooked memory check or a public
launch.

The model is not a result. These runs replace the model numbers with measured
`UPTIME` lines.

## 1. Order and gates

Run in this order. Do not skip a row.

| Run | Players | Time | Gate |
|---|---:|---:|---|
| R1 | 5 | 20 min | AC-15, AC-17, AC-18, SP-12 at 5 |
| R2 | 16 | 30 min | AC-16 at 16, AC-19, AC-20, AC-21, SP-12 at 16 |
| R3 | 32 | 20 min | SP-11, AC-16 at 32, AC-22, SP-12 at 32 |

Every run also re-checks SP-03 to SP-07 (two humans, duel start, end, re-pair,
course) and AC-27 (all clients in one session).

- A run with fewer players than its row is **BLOCKED**. It is not a smaller pass.
- R1 and R2 must pass before R3. A 32-player run does not replace the 5 and 16
  samples.
- Use one build and one settings set for all three runs. If you rebuild or
  change a setting, rerun the two-human gate and start again at R1.

## 2. Prove the log path first

The uptime gate is a log gate. No log means no run.

- The two-human gate runs on an unlisted or private code. See
  [`two-human-test.md`](two-human-test.md) section 7 for its log source and
  stop rule. Use the source that passed that gate. Do not mix sources between
  runs.
- For a UEFN play-in session, the **Output Log** on the host is the best source.
  The editor sees the server's lines for every player. Save the whole file with
  **Output Log > Save**.
- Do not start a run without a text log that shows `RapidHub:` lines.
- Before R1, start the device and look for the startup line `RapidHub:
  participants=... players=...`. With Test Players off it shows the same number
  for both (1/1 if only the host is present at start). The line is written once
  at device start, not on each join. Use the distinct `UPTIME event=start`
  count for the run size.
- If no source shows a `RapidHub:` line, stop. A HUD-only run cannot prove
  AC-15/16.
- Keep `UptimeLogInterval` at **60 s** so the log has samples during the run.
  Leave lines alone are not enough to spot a stall.

Name the files `scale-YYYY-MM-DD-05.log`, `scale-YYYY-MM-DD-16.log` and
`scale-YYYY-MM-DD-32.log`. Do not edit a log.

## 3. Settings for all runs

Read the live values back before R1 and write them down. Do not tune them for a
run.

| Setting or editable | Value | Why it matters here |
|---|---|---|
| Max Players | **32** | Same cap for all runs; do not lower it for 5 or 16 |
| Minimum Players | 1 | Start with the first player |
| Overtime Player Target | **1** | Live value; with 0 s windows the session starts at minimum |
| Queue Main / Overtime Duration | **0 s / 0 s** | No matchmaking wait |
| Matchmaking Max Players Per Session | 32 | One session must hold the run |
| MMS Backfill / Keep Full | On | Without it, arrivals create empty sessions |
| Social Joining | On | Friends can join the same hub |
| Join In Progress | Spawn Immediately | Late players enter the warmup |
| `WarmupReserve` | 3 | Hold 3 in the hub from 8 players up |
| `WarmupReserveFrom` | 8 | Do **not** lower this to 2 or 5 |
| `MaxActiveArenas` | 10 | Sets the 32-player shape: 10 duels + 12 in the hub |
| `ElimsToWin` / `DuelSeconds` | 5 / 180 | The uptime gate uses the shipping rules |
| `UptimeLogInterval` | 60.0 | Keep samples on |

All other Island Settings and editables are the shipping values in
[`../verse/README.md`](../verse/README.md) sections 3 and 4. Read them back too.
Do not change them for a run.

**Turn Test Players off.** The live map had 3 on. They are agents, not `player`
agents, so they do not duel. They add load and make `participants` higher than
`players`. A run with them on is invalid.

At 5 players the reserve is off because 5 is below `WarmupReserveFrom=8`. This
is correct. Do not lower the threshold to get a pair.

## 4. Session setup, every run

1. Confirm the Verse build is the one that passed the two-human gate. Stop if the
   build fails or the file changed.
2. Read back every setting in section 3. Stop on any difference.
3. Start the session with the first player. Wait for `RapidHub: UPTIME ...
   event=start`.
4. Join with the full group on the same code. Use one wave of 5 or 16. For 32,
   use a short stagger of no more than 60 s; a long stagger splits sessions.
5. Count distinct `UPTIME player=P... event=start` players on the host. Stop if
   the count is below the run size after 2 minutes. Fewer players means split
   sessions or failed joins, not a smaller test.
6. Start the clock at the last player's start. Every player must get the full
   measurement window.
7. Assign one spotter. Every 2 minutes the spotter writes present players, active
   duels, players in the hub, courses in use and any player stuck over 4 s.
8. Do not restart, rebuild or change a setting during the run.
9. At the end of the window, do not wait for a new duel. All players except the
   host leave together, then the host leaves last and saves the log. A duel that
   is still active becomes a forfeit; write that in the notes. Do not leave one
   at a time: the matcher pairs the remaining hub players within 0.5 s and can
   start a duel with no end line. If the host's leave line is cut off, use the
   host's latest sample.
10. Save the log. Run the checker (section 5) and fill the record sheet in
    section 9.

## 5. Shared pass criteria

These apply to every run.

| Check | Pass | How to read it |
|---|---|---|
| One session | The host log shows the full run size | Distinct `UPTIME event=start` players |
| No test agents | The startup line shows `participants` equal to `players` | `RapidHub: participants=... players=...` at device start |
| Uptime | Every player at or above the run floor | R1/R3: final `event=leave ... pct=`. R2: latest `event=sample` at or after 20 min for AC-16; the leave line is the soak check |
| Duel rule | Every start has two distinct players and one course; every end is first-to-5 or a cap result | Checker SP-04 and SP-05 |
| Re-pair | Both players enqueue within 2 s of every normal end | Checker SP-06 |
| Turnaround | At most 5% of end-to-lobby samples are over 3 s | `DUEL event=end ... at=` to `DUEL event=lobby ... player=... at=` (AC-18) |
| Dead time | No inactive stretch over 4 s, except a planned bind wait of up to 8 s that ends in a start. Any abort fails the run | Spotter plus `QUEUE`/`DUEL` times (AC-17) |
| Arena booking | No two active duels share an `arena=` | Timeline from `DUEL start` to `event=end`/`abort` |
| Aborts | Zero `DUEL event=abort` | Log |
| Clean log | Zero `RapidHub: WARNING`, zero Verse runtime error | Log |
| Course variety | At least two courses across the run | Checker SP-07 |

Run `bun tools/duel-log-check.js <log>` on each saved log. It checks SP-03 to
SP-10. Exit code 0 means no FAIL; a SKIP or PARTIAL is not a pass. The one
exception is SP-10: it is covered by the two-human gate, so a SKIP or PARTIAL
here is acceptable when nobody left during a duel. The checker implies bind
rather than proving it, proves enqueue rather than the full re-pair, and only
proves more than one course. It does not measure AC-18 turnaround, uptime, peak
duels or the 32-player count; the spotter table and the `UPTIME` lines do that.

"Inactive" means dead, loading, in the countdown or in the result beat. A player
who stands still in the live warmup is active and must not be counted as a
stall.

## 6. Run 1 — 5 players

Purpose: the floor. This is the smallest population where one player waits in
the hub while two duels run.

Expected shape: **2 duels + 1 in the hub**. The reserve is off below 8. Ten
courses exist; only 2 can be used because only 4 players can pair.

Steps:

1. Use 5 humans on 5 accounts.
2. Run for 20 minutes. Play normally. If the hub has two free players, post one
   board challenge and record it. Do not hold a duel to force it.
3. At about 10 minutes, record the peak: 2 active duels, 1 player in the hub.
4. At 20 minutes, end with the shared leave step in section 4.

Pass:

- 5 distinct players in one session.
- At some point 2 duels run at once and a third player is in the hub.
- Every player is at or above **85%** active.
- Every shared criterion in section 5 passes.

Record only: whether a board challenge was posted and accepted, and whether the
HUD notice took movement, aim or fire. A-09 has its own gate.

A run with fewer than 5 humans, a split session or a missing log is **BLOCKED**.

This run does not prove the warmup reserve. Do not lower `WarmupReserveFrom` to
make the reserve apply at 5.

## 7. Run 2 — 16 players

Purpose: the reserve and a long session. At 16 the reserve is on, so the matcher
holds 3 players. 13 are eligible and 12 pair.

Expected shape: **6 duels + 4 in the hub**. The reserve floor is 3; 4 is the
natural count after 6 pairs.

Steps:

1. Use 16 humans on 16 accounts. Start a fresh session.
2. Run for 20 minutes. At about 10 minutes, record 6 active duels and at least 3
   players in the hub.
3. At 20 minutes, record each player's latest `event=sample` at or after 20
   minutes. This closes the AC-16 gate. The final leave line later is the soak
   check.
4. Rejoin test (AC-20): one player in the hub leaves and rejoins. Check a clean
   HUD, no stale duel, no stale offer and no reserved course. That player's
   uptime restarts; use the 20-minute sample for the gate.
5. Continue for 10 more minutes. In this window the hub players run a challenge
   loop: post, accept, cancel and ignore. The spotter records duplicate notices,
   duplicate pending pairs and the 5 s cooldown. The whole session is the
   30-minute soak (AC-19).
6. End with the shared leave step in section 4 and save the log.

Pass:

- 16 distinct players in one session.
- 6 duels run at once at some point.
- The hub never drops below 3 players after the first minute.
- Every player is at or above **90%** active at the 20-minute mark.
- 30 minutes with no duplicate offer, no duplicate pending pair, no orphaned
  character and no queue leak. At steady state, `QUEUE event=pair ... depth=`
  should equal the number of players in the hub (4 at 16 players).
- The rejoin is clean.
- Every shared criterion in section 5 passes.

A run with fewer than 16 humans, a split session or a missing log is
**BLOCKED**. A hub below 3 players during the run fails the reserve check.

## 8. Run 3 — 32 players

Purpose: the full island. Ten courses are active, the warmup holds the overflow
and the frame budget is measured.

Expected shape: **10 duels + 12 in the hub**. `MaxActiveArenas` is 10, so 20
players duel and 12 wait. The reserve of 3 is satisfied.

Steps:

1. Use 32 humans on 32 accounts. One client must be on the lowest supported
   platform for the frame check.
2. Start a fresh session. Confirm 32 distinct players in one session.
3. Run for 20 minutes.
4. At about 5 to 10 minutes, record the peak: 10 active duels on 10 distinct
   courses and 12 players in the hub.
5. On the lowest client, capture the frame time for at least 5 minutes. On a PC
   client use `stat unit`; the Spatial Profiler runs from UEFN on a local
   client. Include at least 3 arena spawns. If the lowest client is a console
   and cannot capture, record that and mark AC-22 BLOCKED. Record the frame
   median, the GPU median, the share of frames over 16.7 ms and the worst hitch.
6. At 20 minutes, end with the shared leave step in section 4.

Pass:

- 32 distinct players in one session.
- At some point 10 duels run at once, on 10 distinct courses, with 12 players in
  the hub.
- No course is used by two active duels at the same time.
- Every player is at or above **90%** active.
- The frame budget holds on the lowest client: median frame time at or under
  16.7 ms (60 fps), and no hitch over 100 ms at an arena spawn. Record the share
  over 16.7 ms even when it passes.
- No abort, no warning and no Verse runtime error.
- Every shared criterion in section 5 passes.

If no client on the lowest supported platform is available, SP-11 and SP-12 can
still run, but AC-22 is **BLOCKED**. Do not call the run fully passed.

If the frame check misses, record the result and fail AC-22. Keep SP-11 and
SP-12 separate; a frame miss does not erase a correct 10-course run. The
24-player / 8-course fallback (F-11) is a separate change and a separate test.

A run with fewer than 32 humans, a split session or a missing log is
**BLOCKED**. Do not fill the last slots with Test Players or bots.

## 9. Record sheet

Spotter table, every 2 minutes:

| Minute | Present | Active duels | In hub | Courses in use | Stuck over 4 s | Notes |
|---:|---:|---:|---:|---|---|---|

Final result:

| Run | Date | Build | Code/session | Players | Peak duels | Peak hub | Min pct | Over 3 s | Aborts | Warnings | Frame median | Over 16.7 ms | Result | Log |
|---|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| R1 | | | | | | | | | | | n/a | n/a | | |
| R2 | | | | | | | | | | | n/a | n/a | | |
| R3 | | | | | | | | | | | | | | |

Record the build time from the successful Verse build and the live settings
read-back. If the live copy and `verse/RapidHub.verse` differ, stop.

## 10. Stop rules and claims

- **Stop and fix** if a setting differs, the build changed, players split across
  sessions, or the log is missing.
- **Fail the run** for an abort, a `RapidHub: WARNING`, a Verse runtime error, an
  arena collision, a player below the uptime floor or a hub below the reserve.
- **Do not average away a player.** The floor is per player, not a session mean.
- **Do not call a model a measurement.** Use the log.
- **Do not call 32 verified from a map with 32 spawns.** Only R3 proves the
  32-player run.

What a pass allows you to say:

| Run pass | Verified claim |
|---|---|
| R1 | 5-player floor: 85%+ active, 2 duels and a live hub |
| R2 | 16-player reserve, 30-minute soak and clean rejoin |
| R3 | 32 players: 10 courses busy, 12 in the hub, 90%+ active and the frame budget |

A pass does not cover SP-08, SP-09, SP-13, SP-14, AC-14, AC-23 or AC-28. Those
need their own runs. It also does not make the island ready to publish; the
release blockers in [`shipping-spec.md`](shipping-spec.md) still apply.
