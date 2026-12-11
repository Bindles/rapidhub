# RapidHub Verse setup

This is the gameplay engine for the live map: one warmup hub and 10 courses, each with two player spawners. The level geometry is built in UEFN; the code only owns flow and rules. The rules are compiled on 10 December, and the 10 December build booted solo on 10 December: P1 queued, 100% UPTIME at 59 s, no Verse errors. This file covers setup, compile risks and the tests that still need a second human client.

## 1. Create the project

1. Epic Games Launcher -> install **Unreal Editor for Fortnite** (separate from Fortnite).
2. UEFN -> **New Project** -> **Blank** -> project name `RapidHub` -> Create.
3. `Verse > Verse Explorer` -> right-click the project -> **Add new Verse file to project** -> **Verse Device** -> name it `RapidHub`.
4. Replace the generated file's contents with `RapidHub.verse`.
5. `Verse > Build Verse Code`.

This project lives at `C:\project\uefn\fortnite\RapidHub`, and `C:\project\uefn\fortnite` is set as UEFN's default project directory. UI labels move between versions; the Verse Explorer flow is the stable part.

## 2. Place the devices

### Player spawners

| Array | Count | Placement | Required settings |
|---|---|---|---|
| `LobbySpawners` | 8 | Around the warmup hub, spread out | North pad **Use as Island Start: On**; all **Respawn Alive Player: On**; **Visible in Game: Off**. Coordinates: [`docs/hub-kit.md`](../docs/hub-kit.md) |
| `ArenaSpawnA` | 12 | Side A of arenas 0-11 | **Respawn Alive Player: On**; **Use as Island Start: Off** |
| `ArenaSpawnB` | 12 | Side B of arenas 0-11 | Same order as A; opposite corner |

The arrays are index-matched. Arena 0 uses `ArenaSpawnA[0]` and `ArenaSpawnB[0]`; arena 11 uses index 11. Add them to the `@editable` arrays in that exact order.

**Why "Respawn Alive Player" matters:** `SpawnPlayer` is called on players who may still be alive (returning to lobby after a win, or being moved into an arena). If the spawner refuses to respawn a living player, the flow stalls.

### Loadout

Place 4-6 **Item Granter** devices and add them to `LoadoutGranters`:

- Assault Rifle
- Pump / Ranger Shotgun
- SMG or mobility item (current season)
- Shield potions
- Medkit / heals
- Optional: shockwaves / chilli / current mobility

Each granter:

- **Receiving Players: Instigator** (so `GrantItem(Player)` targets the right person).
- **Equip Granted Item: Primary** for the primary weapon.
- **Grant on Game Start: Off** (the Verse spawn handler owns granting).
- **Cycle Behavior** default.

Place one **Item Remover** and set:

- **Affected Items: All**.
- **Remove on Game Start: Off**.

The spawn handler calls `ItemRemover.Remove(Player)` then grants every item, so every life starts clean.

### Challenge board

Place one **Button** device on the hub's Challenge Board and assign it to `ChallengeButton`:

- **Interaction Text:** CHALLENGE / ACCEPT.
- **Interaction Time:** 1.0 s.
- **Visible in Game:** On.
- Optional: a Billboard above it saying `CHALLENGE BOARD - CALL OUT THE LOBBY`.

The button is the only world interaction the system needs. It posts one party-aware or open challenge, accepts a challenge for an eligible player, or cancels the challenger's live offer. A directed rematch uses the same board; there is no special rematch queue hold. The HUD notice is text only and never captures input. Decision: [`docs/product-spec.md`](../docs/product-spec.md) section 6.1.

## 3. Island Settings

Use these values; the code assumes manual respawns and a persistent session.

| Group | Setting | Value |
|---|---|---|
| Mode | Max Players | 32 |
| Mode | Teams | Free for All |
| Mode | Total Rounds | 1 |
| World | Time of Day | **10:00 PM** (fixed) |
| Matchmaking | Island Matchmaking Privacy | Public |
| Matchmaking | Minimum Players | 1 |
| Matchmaking | Overtime Player Target | 1 |
| Matchmaking | Queue Main Duration | 0 s |
| Matchmaking | Queue Overtime Duration | 0 s |
| Matchmaking | Matchmaking Max Players Per Session | 32 |
| Matchmaking | MMS Backfill / Keep Full | On (if exposed) |
| Matchmaking | Social Joining | On (if exposed) |
| Spawning | Join In Progress | Spawn Immediately |
| Spawning | Spawn Location | Spawn Pads |
| Spawning | Spawn Pad Selection | Random |
| Spawning | Respawn Type | Individual |
| Spawning | Respawn Time | 600 s |
| Spawning | Spawn Immunity Time | 0 s |
| Spawning | Override Spawn Immunity Time | Yes |
| Spawning | Spawn Limit | Infinite |
| Spawning | Only Allow Respawn if Spawn Pads Found | On |
| Game Rules | Building / Editing | Off |
| Game Rules | Allow Friendly Fire | On |
| Game Start | Auto Start | On |
| Game Start | Game Start Countdown | 0 |
| Game End | Time Limit | None |
| Game End | Eliminations / Score / Objectives To End | Off |
| Game End | Last Standing Ends Game | Off |

**Spawn immunity is Verse-owned.** Island Spawn Immunity Time is 0; the device sets vulnerability per spawn: 0.5 s in the hub (shorter than the 0.6 s respawn), 1.0 s on an arena respawn, and arena entry until the 1 s countdown releases. Do not restore a global immunity time: it would cover the hub and post-countdown arena lives again.

**The matchmaking wait is zero on purpose.** The live island read back on 10 December 2026 as Overtime Player Target 1, Queue Main Duration 0 s and Queue Overtime Duration 0 s. With both windows at 0 s, the matchmaker sends the first player with Minimum Players 1 at once; the overtime target has no window to act on. The earlier 2 + 3/3 s pair would have added up to 6 s before spawn. Keep 0/0: the warmup is the queue, and backfill adds players to the session after it starts.

**Backfill is the make-or-break setting.** If the matchmaker creates a new near-empty session for every arrival, the hub never fills. Enable MMS Backfill / Keep Full and test with two clients joining the same island code.

## 4. Tuning knobs

All of these are `@editable` on the device:

| Property | Default | Effect |
|---|---|---|
| `ElimsToWin` | 5 | First to 5; lower ends duels faster and turns the arena over sooner |
| `DuelSeconds` | 180 | 3-minute cap; the higher score wins, an exact tie is a draw |
| `CountdownSeconds` | 1.0 | Freeze before fighting; arena entry is invulnerable until release |
| `ArenaBindTimeout` | 8.0 | Maximum wait for both newly spawned characters to bind before the entry aborts back to the warmup |
| `RespawnDelay` | 1.0 | Arena respawn; raising this lowers active uptime, see the budget |
| `LobbyRespawnDelay` | 0.3 | Warmup respawn; the bind path re-queues sooner |
| `HubSpawnProtection` | 0.5 | Hub invulnerability after each spawn; 0 disables |
| `ArenaRespawnProtection` | 1.0 | Arena invulnerability after a mid-duel respawn |
| `BindRetryCount` | 40 | Attempts to get the character after a spawn (covers load-in) |
| `BindRetryDelay` | 0.25 | Seconds between character-bind attempts |
| `ResultBeat` | 0.2 | Post-duel beat; no result screen and no rematch hold |
| `UptimeLogInterval` | 60.0 | Seconds between per-player `UPTIME event=sample` lines; 0 disables samples (leave lines remain) |
| `ChallengeTimeout` | 15.0 | Open challenge lifetime for board acceptance |
| `ChallengeCooldown` | 5.0 | Challenge spam guard |
| `PendingChallengeTimeout` | 5.0 | How long an accepted challenge waits for both players to be alive before requeueing |
| `EnablePartyChallenges` | true | Offer to a present free party first; the open fallback runs when no party member is eligible |
| `WarmupReserve` | 3 | Present players the matcher must leave out of duels once the reserve is on; `0` restores fill-every-arena |
| `WarmupReserveFrom` | 8 | Population at which the reserve switches on; below this, small tests can duel |
| `MaxActiveArenas` | 10 | Course indices above this are never used; set to 8 for the 24/8 fallback (an `@editable` setting, not a code change) |
| `ArenaNames` | 10 names | HUD course label, index-matched to `ArenaSpawnA` |
| `Season` | 1 | Season number for the persistent player record; bump it to reset |

`MaxActiveArenas` is `@editable`. For the 24/8 fallback, set it to 8 and the
island max players to 24; this is a setting change, not a code rewrite. The
32/10 run is still the first measurement.

Recommended experiment order: 3 elims / 120 s -> 2 elims / 90 s -> 5 elims / 150 s. Measure arena turnover and challenge acceptance.

## 5. Compile checklist

`RapidHub.verse` is written against the UEFN v41+ API surface and the official patterns in the design doc. It **compiled successfully on 10 December 2026** against UEFN 44.00, after the dead 15 s rematch path was removed. The checklist below keeps the known API risks for the next editor upgrade:

1. **`SamePlayer` / `IsPresent` are `<decides>`** (compile-audited), so `if (SamePlayer(...))` and `if (not IsPresent(...))` are real failure tests. The remaining unknown is whether `player` supports `=`: it is a map key type, so it should. If not, replace the equality with a `[player]int` slot map.
2. **Message constants** use `<localizes> : message` with no parameters. If a build rejects a no-parameter localizes constant, convert them to plain `message` constants or a one-argument function.
3. **`GetRandomInt(0, Length - 1)`** is inclusive in UEFN's documented examples and requires `using { /Verse.org/Random }`, which is already at the top of the file. If your build treats the max as exclusive, use `Length` as the max.
4. **`PlayerRemovedEvent`** is expected to send a `player`; if your build sends `agent`, change the handler signature and cast.
5. **Party API locals.** `SameParty` compares two `agent_group_interface` values with `=`. If the build rejects that equality, set `EnablePartyChallenges = false` and ship the open fallback, or replace the comparison with a stable party field the API exposes. AC-14 is the live-session gate either way.
6. **HUD countdown.** `OpenChallengeSecondsLeft` uses `Ceil` from `/Verse.org/Verse`, which is imported alongside `/Verse.org/Simulation`. If the build rejects the float-to-int conversion, render a static `ACCEPT AT THE BOARD` notice and keep the 15 s server expiry; the accept path does not depend on the text.
7. **Optional locals in the accept path.** `AcceptOpenChallenge` reads `Challenger := OpenChallenger?` and `Target := PendingTarget?` inside `if` blocks. If the compiler rejects a local capture on one branch, use a direct `OpenChallenger?` expression in the same scope; do not add a modal fallback.
8. **`NamedColors.White`** requires `using { /Verse.org/Colors }`, which is included. If your build only exposes the nested module, change the import to `using { /Verse.org/Colors/NamedColors }` and use `White` unqualified.
9. **`PutInStasis` / `SetVulnerability`.** The readiness handshake freezes each arena side as soon as its character binds, rather than after a fixed spawn delay. If the freeze does not apply, add `Sleep(0.0)` immediately before it (known UEFN timing quirk). Spawn protection uses `SetVulnerability` and assumes island Spawn Immunity Time is 0; if the API is unavailable in your build, remove the `SetVulnerability` calls and use a 1 s island immunity as a fallback; the hub and arena windows cannot differ.
10. **`ItemRemover.Remove`** requires the device to be placed and configured to remove all items. If it is left as a default device reference, the grant can stack on an old inventory.
11. **`SpawnPlayer`** requires **Respawn Alive Player: On**; otherwise, a living player is not moved.
12. **UI creation timing:** `GetPlayerUI[]` is failable. The code retries via the 0.5 s spawn handler; if the HUD is missing on a slow client, increase that sleep to 1.0 s.
13. **No display names:** the board is intentionally anonymous and party-grouped. Do not add a `GetPlayerName` call; it does not exist. Run `bun run check` before the build to catch a modal or stale-state regression.

## 6. Playtest checklist

| Players | What to verify |
|---|---|
| 1 | Spawns in hub, loadout granted, HUD, challenge says no targets, no errors |
| 2 | Auto-pair, countdown, score to 5, win/lose, instant re-pair (no 15 s hold) |
| 4 | Two duels at once, challenge notice non-modal, board accept/expiry, no arena double-booking |
| 3 (2 in party) | Party-only notice, solo player gets nothing, first party member at board accepts; open fallback still works |
| Challenge + respawn | Accept while one is dead: both leave queue; duel starts when both are alive or both requeue after 5 s |
| Slow-load arena entry | Both characters bind before countdown; a client that never binds aborts back to the warmup and frees the arena |
| 8 | Queue order, arena turnover, no stuck player |
| 16 / 24 | Duels rotate; hub never drops below 3 players |
| 32 | 10 arenas busy, 12 warmup, no collision, frame rate |
| Disconnect | Opponent wins, arena frees, no queue leak |
| Spawn protection | Hub respawn can be damaged after 0.5 s; arena entry can be damaged at countdown release; arena respawn after 1.0 s |
| Rejoin | Leave and rejoin: fresh HUD, no stale offer/pending/duel, scoring and respawns still work |
| Re-pair | Both players re-enter the queue within 2 s of the result beat; no result-screen hold |
| Season record | A win adds 3 points; leave and rejoin keeps the record; the HUD rank matches the session |
| Result beat | A lingering hit after the winning point cannot change the score |
| Arena reuse | An old finish/rejoin cannot free an arena now owned by a newer duel; no arena overlap |
| 30 min | No duplicate notices or offers, no orphaned characters, memory stable |

The device writes structured log lines; `P<n>` is stable for the session.

- **Uptime:** `RapidHub: UPTIME player=P<n> event=leave active_s=... total_s=... pct=...` is the whole-session ratio; `event=sample` lines arrive every `UptimeLogInterval` seconds. `JoinedAt` starts on `PlayerAddedEvent`. Load-in, death, the countdown, the result beat and the re-queue gap are not counted.
- **Turnaround:** pair a `RapidHub: DUEL ... event=end ... at=<t>` line with the matching `event=lobby ... player=P<n> at=<t>` line for each player; target <= 3 s at p95 (AC-18).
- **Queue:** `RapidHub: QUEUE event=enqueue|leave|pair ...` carries `wait_s`/`p*_wait_s` and `depth`. `p1_wait_s=-1` means that player entered by challenge, not the queue. Removal reasons include `pair`, `challenge`, `pending`, `duel_end`, `unbound`, `leave`, `reset` and `stale_duel`.
- **Challenge:** `CHALLENGE event=open|accept|close|pending_cancel` measures acceptance and cleanup. A `pending_cancel` with `reason=timeout` means one player never became alive within 5 s; both should be back in the queue. A directed rematch uses the same board; it has no separate log event or queue hold.

Targets: **>= 85% at 5 players**, **>= 90% at 16 and 32 players**. At 16/32 the model predicts ~90%.

## 7. What the device does not do

- It does not build the map, arenas or cover. That is editor work.
- It does not save persistent stats between sessions. Wins are per-session. Add a persistence device/API later if needed.
- It does not use skill-based matchmaking.
- It does not read player names (not possible in Verse).
- It does not create teams. Everyone is FFA and arenas are physically separated.
- It does not use a modal challenge widget. Party group offers and the open fallback both accept at the board.
- **Warmup reserve is implemented.** From `WarmupReserveFrom` (8) players up, `TryPair` will not start a duel that leaves fewer than `WarmupReserve` (3) present players outside duels. At 12 players that is 4 duels + 4 in the hub; at 32 the 10-arena cap gives 10 duels + 12 in the hub. Below 8 the reserve is off. Set `WarmupReserve = 0` to A/B the old fill-every-arena behavior. AC-08 still has to be run at 12 players.
