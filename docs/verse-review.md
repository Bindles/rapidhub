# Verse review — pre-two-human logic audit

Scope: a read-only review of the full [`verse/RapidHub.verse`](../verse/RapidHub.verse) (2,055 lines at review time)
against [`shipping-spec.md`](shipping-spec.md) §3 and §9 and [`tasklist.md`](tasklist.md)
A-03 to A-16.

Method: full source read, line-by-line flow tracing, and `bun tools/verse-check.js`.
No UEFN editor, no live session, and no Verse edit during the review; the fixes
were applied afterward. Every finding below cites code; anything I could not
prove from the source is labelled a risk, not a bug.

`bun tools/verse-check.js`: **PASS**, exit 0, 26 PASS lines (the last is the
summary). The static checks cover the queue, duel start, countdown, abort,
result, rematch and board-read guards.

## Verdict

**No blocker found in the normal two-human path.** From static reading, SP-03 to
SP-07 should be testable now: pairing, court reservation, the 1 s countdown,
first-to-5, the 3:00 cap, leave-forfeit and re-pair all have a coherent path.

The release risk is in the **records**, not the duel. F1 loses a leaver's career
result. F2 is a narrow rejoin race that can skip a result. Fix those two before
signing off SP-08, SP-10 or A-13. F3 is a visible session-board scope error. F4
is an edge failure that needs a broken or missed spawn. F5 is presentation
timing.

## Fix status — 10 December 2026

All five findings were applied to [`verse/RapidHub.verse`](../verse/RapidHub.verse)
after this review. `bun tools/verse-check.js` passes with 38 player-state
fields; `BuildAll` returned no diagnostics; the 10 December build reached
**Running** in a solo play-in-client session on 10 December with the shipping
5/180 rules, 100% `UPTIME` at 59 s and no Verse errors. The line numbers below
are the pre-fix review
and no longer match the file.

| Finding | Change | Evidence |
|---|---|---|
| F1 | Added `PendingCareerLosses`, `PendingCareerElims`, `PendingCareerDeaths` and `PendingCareerBestStreak`. An absent loser queues them in `RecordCareerResult`; `ApplyPendingCareerLoss` writes them on join and setup. | Static check and build pass. A forfeit and rejoin were not observed. |
| F2 | Removed the `InResult` clear from `StartUptimeWindow`. `JoinPlayer` now detects an active **or claimed** duel, spawns the finish only if it is unclaimed and hands off to `RejoinAfterDuel`, which waits up to 5 s for the result before reset and setup. A finish delayed past 5 s can still reach the reset; that narrow case remains a risk. | Static check and build pass. A fast rejoin was not observed. |
| F3 | POINTS is `State.Wins * 3 + State.Draws`; MATCHES is `State.Wins + State.Losses + State.Draws`. The unused season-profile guard was removed, so all eight boards need only the session state. | Static check and build pass. A player with prior-season points was not observed. |
| F4 | `AbortDuel` clears `Bound`, increments `SpawnSerial` and starts `RecoverAbortSpawn`. After 2 s it respawns an unbound player, requeues and logs a warning. | Static check and build pass. A broken or missed spawn was not observed. |
| F5 | `OnAnySpawned` clears `InResult`, then calls `EnsureUI` and `UpdateHud` at once. The 0.5 s refresh still runs later. | Static check and build pass. A duel result was not viewed on screen. |

The build is **fixed in code and booted**, but not yet **verified in play** for
these record cases. A two-human run
still owns F1, F2, F4 and F5; F3 needs a player with prior-season points.

## C-07 season summary — 10 December 2026

`BuildAll` returned no diagnostics after the change. When the `Season` property
is higher than the stored record, `EnsureSeasonProfile` writes the old W/L/D and
points into `career_profile` before it starts the new season. The HUD shows
`LAST SEASON n · ... · last rank #r of N`. The rank is the live lobby place at
the player's last result, not a global rank. A record made before this build
has no stored rank, so the line says `rank not recorded`. A season bump and
rejoin were not run, so the line was not viewed.

## Findings, highest value first

| Rank | Severity | Finding | Exact lines | What the code does | Why it can fail | Smallest correct fix |
|---:|---|---|---|---|---|---|
| 1 | **High** | A forfeit loser's career record is never written | `516-521`, `536-551`, `567-570`, `1786-1787` | `RecordSeasonLoss` queues a loss for an absent player, but `RecordCareerResult` returns immediately when `not IsPresent`; only the season pending counter exists | A player who leaves mid-duel gets a pending **season** loss, then a career loss/death/match is missing forever. Season and career records disagree after SP-10 | Add pending career fields to `player_state` (loss count, duel elims, deaths, best streak, fastest) and apply them on join, the same way `ApplyPendingSeasonLoss` works |
| 2 | **High (risk)** | A fast rejoin can clear the result before `FinishDuel` reads it | `656-669`, `402-430`, `432-451`, `1758-1787`, `1823-1838` | `StartUptimeWindow` clears `InResult`; `JoinPlayer` spawns a finish and then `ResetTransientState` clears `InDuel`, `InResult` and `LastDuelId` | If the rejoin lands inside the 0.2 s result beat before the spawned `FinishDuel` runs its award block, the `LastDuelId` checks fail. The opponent's win can survive, but the rejoining player's win or loss can be skipped. A leaver could dodge a loss by rejoining fast | Remove `set State.InResult = false` at line 668. In `JoinPlayer`, if an active duel with a matching id exists, let `FinishDuel` finish before `ResetTransientState`, instead of resetting synchronously |
| 3 | **Medium** | The POINTS and MATCHES boards show season totals, not session totals | `849-871` (`854-855`, `866-867`) | `BoardValue` returns `Profile.Points` and `Profile.Matches`; the other six boards use `State` session fields | The eight boards are described as session boards. A player with prior-season points can top POINTS with 0 session wins, and MATCHES includes prior sessions. The board mixes two scopes | Compute session points as `State.Wins * 3 + State.Draws` and session matches as `State.Wins + State.Losses + State.Draws`; or rename the boards and the HUD text to season |
| 4 | **Medium** | The abort path has no lobby-spawn recovery | `1661-1698` (`1694-1695`), `1833-1837`, `1949-1968`, `1970-1979` | `FinishDuel` calls `RecoverLobbySpawn` after 2 s. `AbortDuel` calls `SpawnInLobby` and `TryEnqueue` once and never verifies either. `SpawnInLobby` returns after `SpawnPlayer` without checking success; its fallback only handles a bad array index, not a disabled pad | On `reason=bind_timeout`, a missed or disabled lobby spawn leaves the player unbound and unqueued. On `reason=entry_lost`, `Bound` can still be true, so `TryEnqueue` can queue a player who is still standing in the arena | Set `Bound=false` and increment `SpawnSerial` before `SpawnInLobby` in `AbortDuel`, then spawn a recovery that checks the player after ~2 s and requeues or spawns the first lobby pad |
| 5 | **Low** | The result text can linger for 0.5 s after the 0.2 s beat | `1811`, `1841-1858`, `2162-2165` | `OnAnySpawned` clears `InResult`, then `RefreshHudAfterSpawn` sleeps 0.5 s before `UpdateHud` | The player is back in the warmup but the win/lose text can stay on screen for up to half a second. The spec calls for a 0.2 s beat, not a 0.7 s one | Call `UpdateHud(Player)` immediately after clearing `InResult` in `OnAnySpawned`, or reduce the refresh delay |

### F1 detail — the missing career loss

The season path is explicit:

```text
RecordSeasonLoss -> if not present, State.PendingSeasonLoss += 1
ApplyPendingSeasonLoss -> on join, add the losses and matches to the season profile
```

The career path is not:

```text
RecordCareerResult -> if not present: return
```

`FinishDuel` calls `RecordSeasonLoss(Loser)` and `RecordCareerResult(Loser, 1, ...)`
at lines 1786-1787. For a leaver, the first queues a loss, the second returns.
The career profile is never updated for that result.

This is not visible in the log. The `DUEL event=end` line is written inside the
same `if` that calls the records, so the line appears even when the career write
is skipped. Check the HUD `CAREER` line before and after the rejoin.

### F2 detail — the rejoin race

The flow for a rejoin during a duel:

1. `OnPlayerRemoved` sees `InDuel=true, InResult=false` and spawns
   `FinishDuel(CurrentDuel, option{Opponent}, ?ByForfeit := true)` (lines
   2089-2101).
2. `OnPlayerAdded` calls `StartUptimeWindow(Player, true)`, which sets
   `InResult=false` at line 668.
3. `JoinPlayer` sees `InDuel=true, InResult=false`, spawns another finish, then
   `ResetTransientState` clears `InDuel`, `InResult` and `LastDuelId` at lines
   432-451.
4. `FinishDuel` awards only if `WinnerState.LastDuelId = CurrentDuel.Id` and
   `LoserState.LastDuelId = CurrentDuel.Id` (lines 1758-1787), and clears only
   states that still match (lines 1823-1838).

If the spawned finish reaches its award block before the reset, the result is
fine. `JoinPlayer` now waits whenever the matching duel is active **or**
claimed, so the finish can set `InResult` and award before
`ResetTransientState` clears `LastDuelId`. The 5 s cap remains a fallback for a
finish that never clears the state.

The visible symptom is asymmetric: the opponent still gets the win (their state
is untouched), but the leaver's loss is missing from the season and career
records. A player who leaves and rejoins within the beat could keep a clean record.

The smallest safe repair is to make the rejoining player wait for the finish:

```text
if (active duel with this player):
    spawn { FinishDuel(...); then ResetTransientState(Player); SetupPlayer(Player) }
else:
    ResetTransientState(Player); SetupPlayer(Player)
```

Do not clear `LastDuelId` or `InResult` while that duel is active. Removing line
668 alone is not enough; it stops the `InResult` clear but the reset still wipes
`LastDuelId`.

### F3 detail — session board scope

`BoardValue` is inside one map guard:

```text
if (State := States[Player], Profile := SeasonProfiles[Player]):
    Board 0 -> Profile.Points
    Board 1 -> State.Wins
    ...
    Board 6 -> Profile.Matches
    Board 7 -> State.Draws
```

The guard also means a present player with no season profile returns 0 on
**every** board, including the six session boards. Profiles are normally created
on join, so that part is an edge; the points/matches scope is the visible bug.

### F4 detail — abort recovery

The two paths differ:

```text
FinishDuel -> SpawnInLobby -> spawn { RecoverLobbySpawn(P, DuelId) }
AbortDuel  -> SpawnInLobby -> TryEnqueue(P)      // no recovery
```

`RecoverLobbySpawn` only acts when `InResult=true`; `AbortDuel` sets
`InResult=false` before spawning, so the existing helper cannot be reused
unchanged. A small new helper (or a parameter) is needed that checks
`InDuel=false`, `Bound=false`, `IsPresent` after 2 s and calls `TryEnqueue`, plus
a spawn fallback.

`SpawnInLobby` at lines 1949-1968 says “A disabled or invalid random index must
not strand the player”, but the fallback runs only if the array index is invalid.
A valid array entry that points at a disabled spawner calls `SpawnPlayer` and
returns. There is no success check.

### F5 detail — result text timing

`FinishDuel` sleeps `ResultBeat` (0.2 s), clears the duel state, and calls
`SpawnInLobby`. `OnAnySpawned` clears `InResult` and starts
`RefreshHudAfterSpawn`, which sleeps 0.5 s before `UpdateHud`. The status text
therefore outlives the beat. This is not a duel blocker, but it is a spec-timing
miss and a cheap fix.

## Paths checked and found sound

These are the parts I tried to break and could not, with the guard that protects
each one:

| Area | Guard | Result |
|---|---|---|
| Random free court | `FindFreeArena` builds the free list and picks a random slot (`1453-1470`) | No lowest-index bias. `ArenaBusy` is set before the spawn (`1508-1545`) |
| Double-booking | `ArenaBusy[Arena] = true` before the duel exists; `FreeArenaIfIdle` checks the duel id (`1472-1474`) | A late finish cannot free a newer duel on the same court |
| Result claim | `duel.ResultClaimed` is set once (`1728-1736`); `BeginResult` marks synchronously (`1720-1727`) | A winning elimination, a leave and a rejoin cleanup cannot award twice |
| 0.2 s beat | `Sleep(ResultBeat)` before the arena is cleared (`1811`) | The arena stays reserved through the beat |
| Cap and draw | `RunDuel` sleeps `Min(1.0, Remaining)` and wakes at the deadline (`1636-1648`) | At the cap, the higher score wins; an exact tie calls `FinishDuel(..., false)` |
| Leave and forfeit | `OnPlayerRemoved` finishes with `?ByForfeit := true` (`2089-2101`); `RunDuel` has a presence watchdog (`1625-1634`) | The opponent gets the win; the court frees after the beat |
| Instant re-pair | `SpawnInLobby` -> `OnAnySpawned` clears the result -> bind -> `TryEnqueue` (`1833-1858`, `700-720`, `2044-2050`) | No 15 s hold; re-pair is bind + one 0.5 s match tick |
| Challenge open/accept/cancel/expire | `PostChallenge`, `AcceptOpenChallenge`, `CloseOpenChallenge`, `RunOpenChallenge` (`1087-1175`) | One open offer, 15 s expiry, board-only accept, 5 s cooldown |
| Pending challenge | `TryStartPendingChallenge` + `WaitForPendingChallenge` (`1249-1305`) | Both players stay out of the queue until alive and bound, then start or requeue |
| Warmup reserve | `PairingWouldStarveHub` requires `Warmup >= WarmupReserve + 2` from 8 present (`1996-2001`) | At 8 players it stops at 4 warmup, which is at least the 3 the spec asks for |
| Board read effect | `BoardValue` reads `SeasonProfiles[Player]` directly, no `SeasonProfileFor` (`849-852`); `RefreshBoard` only sets text (`918-930`) | No write in the board loop; the previous read-effect failure is not present |
| Queue integrity | `TryEnqueue` guards `InQueue`, `InDuel`, `InResult`, `Bound` and `InPending`; `RemoveFromQueue` rebuilds the list | No duplicate queue entry found. The dead 15 s rematch path was removed on 10 December |

## Risks I cannot prove from source

| Risk | Lines | Why it is unproven | What to watch |
|---|---|---|---|
| Party equality | `1211-1215`, `2126-2129` | `SameParty` compares `GetLocalParty()` results. The live API bug may return a group of one for solo players, or a shared default group | A party of 2 plus a solo third player. If the solo sees a party-only offer or the party sees nothing, the fallback is wrong |
| Damage double count | `705-708`, `1865-1870` | Both `DamagedEvent` and `DamagedShieldEvent` are subscribed. If one hit fires both with the full amount, `DamageDealt`/`DamageTaken` double | HUD `Damage ... dealt / ... taken` against a known shot |
| Disabled lobby pad | `1949-1968` | `SpawnPlayer` has no success return; the fallback is only for an invalid index | Disable one lobby pad, finish a duel, confirm the player still spawns |
| Season rollover pending loss | `394-405`, `489-497`, `536-551` | A pending loss is stored on the session state and applied after `EnsureSeasonProfile` creates the new-season profile | Leave in season 1, bump `Season`, rejoin. The old loss must not land in the new season |
| 32-player HUD cost | `933-954` | `RefreshCombatStats` recomputes `SessionBoardText` for each present player every 2 s; the board is O(n) per player | Frame time at 32 players. This is a model risk, not a measured result |

## Exact log lines for the two-human test

The pass sequence I want to see in the saved `RapidHub:` log:

```text
RapidHub: UPTIME player=P1 event=start joined_at=...
RapidHub: UPTIME player=P2 event=start joined_at=...
RapidHub: QUEUE event=pair duel=1 arena=0 p1=P1 p2=P2 ...
RapidHub: DUEL event=start id=1 arena=0 p1=P1 p2=P2 at=...
RapidHub: DUEL event=live id=1 arena=0 at=... countdown_s=1.000000
RapidHub: DUEL event=end id=1 arena=0 winner=P1 loser=P2 score=5-3 ...
RapidHub: DUEL event=lobby id=1 player=P1 at=...
RapidHub: DUEL event=lobby id=1 player=P2 at=...
RapidHub: QUEUE event=enqueue player=P1 depth=... at=...
RapidHub: QUEUE event=enqueue player=P2 depth=... at=...
```

Per-finding confirmation:

| Finding | Log pattern | What proves it |
|---|---|---|
| F1 | `DUEL event=end ... loser=P2 ...` then `UPTIME player=P2 event=start` | The opponent's win is logged. The leaver's HUD `CAREER` line must show one more loss, one more match and the duel deaths. No log line prints career totals, so the HUD is the evidence |
| F2 | `DUEL event=end ...` then `UPTIME player=P2 event=start` **before** `DUEL event=lobby id=... player=P2`, inside 0.2 s | If the `SEASON` or `CAREER` HUD line is unchanged after the rejoin, the reset beat the finish and the result was skipped. Repeat with a deliberate fast rejoin |
| F3 | No log line | Capture `BOARD · POINTS ...` and `BOARD · WINS ...` on one player after a rejoin that kept prior-season points. If POINTS is nonzero and WINS is 0 for the same player, the scope is mixed |
| F4 | `DUEL event=abort id=... reason=bind_timeout ...` then no `QUEUE event=enqueue player=P...` for that player | The aborted player never re-entered the queue. On `reason=entry_lost`, a `QUEUE event=enqueue` without a preceding `DUEL event=lobby` can mean the player was queued from the arena |
| F5 | `DUEL event=end ...` then `DUEL event=lobby id=...`; watch the screen | The `Victory`/`Defeat` text should be gone when the lobby line appears. If it stays for about half a second, F5 is visible. There is no log line for HUD text |

## Ready for the two-human test?

**Yes for the normal duel path.** Run SP-03 to SP-07 now. There is no static
reason the pairing, countdown, scoring, cap, forfeit or re-pair loop should fail.

**The record fixes are in the build, but not yet proven.** F1 and F2 are fixed
in code, including the claimed-finish gate; the 10 December build compiles and
booted solo on 10 December. Run the
fast-rejoin case and confirm the HUD season and career lines before you mark
SP-08, SP-10 or A-13 verified.

F3 is a visible session-board bug and should be fixed before the HUD review.
F4 is an edge failure that needs a broken spawn; it is not a reason to delay the
first duel, but it should be fixed before the 32-player soak. F5 is polish.

The static checks pass. The remaining proof is two human clients and a saved
log.
