# RapidHub - design and build spec

> **Shipping build, 9 December 2026:** the live map has **32 players / 10 courses**, **first to 5 / 3:00**, **instant re-pair** and a **personal season record**. This document is the original V1 design and build plan. Where it says 12 arenas, first to 3, a 120 s cap or a rematch hold, [`shipping-spec.md`](shipping-spec.md) wins.

Final V1 name: **Endless 1v1 ZB**. Publish under original art; do not reuse Bullseye's name, logo, thumbnails or copy. The live UEFN map exists, the Verse device compiles, and a solo session booted the 10 December build on 10 December. A two-human duel is the remaining gameplay test.

## 1. The problem

Bullseye's *Rapid Zero Build 1v1* is a **2-player island**. That is not a matchmaking setting; it is the session size. Every 1v1 requires a new two-player server, so the player journey is:

```text
queue screen -> session create/join -> load -> 1v1 -> leave -> queue screen
```

The observed split is roughly 50% waiting / 50% playing. Faster matchmaking alone cannot fix a cap of 2; it only shortens the search for a partner. The fix has to change the **session shape**.

## 2. The solution

```text
one 32-player island
  |- central warmup hub (FFA / natural 1v1v1, instant respawns)
  |- 12 enclosed 1v1 arenas
  |- matchmaker pairs warmup players into free arenas
  |- challenge board + rematch for player-directed fights
```

The queue is no longer a screen. A player joins the island directly and is always doing something:

- Warmup: fighting, warming up aim, forming 1v1v1s, challenging people.
- Duel: first to 3 eliminations, 120 s cap, then back to the hub.
- If more players than arenas: the extra players are in the hub, which is active play.
- If fewer players than arenas: everyone can be in a scheduled 1v1 at once.

This is the same trick *The Pit* / *Zone Wars* / *Reload* lobbies use, applied specifically to a Bullseye-style zero-build 1v1 practice product.

## 2b. Options considered

| Option | Pros | Cons | Verdict |
|---|---|---|---|
| Keep 2-player sessions, optimize the queue | No map rebuild; smallest change | Does not change the structural 2-player cap; wait stays a large share | Reject |
| 8-player hub, 4 arenas | Cheap to build; proven FFA fun | Only 4 concurrent duels; 1v1 wait grows quickly; warmup sparse | Reject |
| 12-player hub, 6 arenas (market standard) | Matches the proven 12-player format; manageable performance | Only 6 concurrent duels; at 12 players the warmup is empty; less 1v1 throughput | Good fallback |
| **32-player hub, 12 arenas (chosen)** | 12 concurrent duels + 8 warmup; 90.3% full-session active; strong social loop | Highest build/performance risk; needs 12 arena shells | **Choose** |
| 100-player hub, 40 arenas | Maximum concurrency | Memory/performance, moderation, arena build cost, visual noise | Reject for V1 |
| Skill-based matchmaking in the hub | Fairer duels | Longer waits; fights the practice-map purpose; needs population | Reject for V1 |

The 32/12 shape is the smallest design that keeps a populated warmup (8 players) while still running 12 real 1v1s. If 32-player performance fails on low-end devices, ship 24/8 or 12/6 as a fallback; the Verse arrays scale with the arena spawners.

## 3. Player flow

```text
join
  -> lobby spawn pad
  -> clean loadout
  -> warmup queue (auto)
      -> arena opens: spawn at arena A/B, 1 s countdown freeze, first to 3
          -> win/lose -> 0.8 s result beat -> lobby
          -> rematch board (both accept)
      -> challenge board: party-aware or open offer to free lobby players
          -> target accepts -> arena when both alive
          -> one respawning -> pending reserve, then arena
          -> timeout -> back to warmup queue
  -> repeat until leave
```

### Why the warmup is a 1v1v1, not a waiting room

The hub is one shared FFA with eight spawn pads in a ring and 0.6 s lobby respawns. With 8 players circulating, 1v1v1s form naturally. There is no separate "waiting room" state: the player is in the same combat loop the whole session. Fast respawn and a full loadout every life give the "Reload" feel without a reboot timer.

If you want a more literal 1v1v1 lobby, give the hub three spawn pods of three pads each; the Verse code does not need to know. The hub is simply an FFA with eight pads in a ring, so 1v1v1s form wherever players meet.

Optional V2: siphon 50 health/shield on elimination; not in V1 because it changes the zero-build practice balance.

### Duel rules

- **First to 3 eliminations** or **120 s**, whichever comes first.
- **Readiness handshake:** both newly spawned arena characters must bind before the countdown starts. Each side is frozen as soon as it binds; after `ArenaBindTimeout` (8 s) the entry aborts, frees the arena and returns both players to the warmup. A slow client never enters unprotected or loses its death listener.
- Any death counts for the opponent, including fall damage or self-damage, so a player cannot stall by jumping off.
- Tie at the cap = draw; both return, no win awarded.
- Winner gets +1 win; the HUD shows personal wins.
- Both players get a **rematch** notice with a live 15 s countdown before the lobby spawn. Both accept at the Challenge Board; ignoring it returns both to the queue. No modal prompt.
- If a player leaves mid-duel, the opponent wins and the arena frees immediately.

## 4. Matchmaking rules

### Auto-pair

```text
every 0.5 s:
  if queue has >= 2 present players and a free arena:
      take the two oldest queued players
      reserve arena
      mark both in-duel
      teleport both to opposite arena spawns
      start duel
```

- FIFO by queue order; no skill-based matchmaking in V1. Skill MMR lengthens waits and fights the practice-map purpose. Wins are for bragging rights, not pairing.
- **Warmup reserve:** from 8 players up, the matcher will not start a duel that would leave fewer than 3 players in the hub. Without it the hub is empty between 8 and 26 players, the 1v1v1 waiting room does not exist, and the challenge board has no targets. Measured effect and the throughput cost: [`product-spec.md`](product-spec.md) section 3.6.
- No same-opponent protection in V1; rematch is explicit. If repeat pairings become a complaint, add a "avoid last opponent for one match" filter.
- Queue is implicit: every warmup spawn enqueues after its character binds (normally within 0.6 s); duel spawns do not.
- A player can be queued while a challenge notice is live. If they get auto-paired first, the offer is cancelled and the notice clears. If they accept at the board, both leave the queue.
- An accepted challenge where either player is dead or respawning removes both from the queue and holds the pair for up to 5 s. This prevents the 0.5 s matcher from stealing one of them while the other binds.
- A rematch offer removes both from the queue for 15 s and starts before the lobby spawn, so the matcher cannot steal either player. Expiry or a leave returns the remaining player to the queue.
- Dead players are never paired. A warmup death removes the player from the queue; the next successful bind re-enqueues them.

### Challenge board

Verse has **no API to read a player's display name** (verified against the UI docs and community API references). A named "challenge this player" list is therefore not possible with a normal widget.

V1 uses one **Challenge Board** with **board acceptance** (decision: [`product-spec.md`](product-spec.md) section 6.1). No challenge UI captures input:

1. A free player interacts with the Challenge Board button in the hub. If a rematch is ready, the interaction accepts it. If an offer is live, the challenger cancels it or an eligible target accepts it. Otherwise the interaction posts one offer for 15 s.
2. On post, if a present free party member exists, the offer is party-only. Otherwise it is open to every eligible free warmup player. If `GetLocalParty()` reports solo players (the v42.10 live-session bug), the open fallback is automatic.
3. Eligible targets see a non-modal HUD line, `OPEN CHALLENGE - ACCEPT AT THE BOARD (Ns)`. The HUD has no input slot. Non-party players never see a party-only notice.
4. The first eligible player to interact with the board accepts; both leave the queue. If both are alive the duel starts immediately. If either is respawning, the pair is reserved for up to 5 s and then starts. Other notices clear.
5. There is no decline. Ignoring the notice expires the offer after 15 s; the challenger stays queued and can cancel by re-interacting with the board.
6. One offer at a time. A challenger cannot post again until 5 s after the offer closes.
7. If the challenger is auto-paired or leaves, the offer cancels. If the last eligible target leaves or is pulled into a duel, the offer closes rather than waiting out the clock. A warmup death does not cancel it.
8. The HUD is the live countdown. An emissive board/billboard is optional map art, not part of the device; the board's physical Button remains the only input.

This satisfies the social intent: a player calls out the lobby or their party, someone accepts, and both go to an arena. The challenger does not see a name until the duel starts. The modal prompt is rejected because `ui_input_mode.All` freezes a player who is already fighting; it is not in the source.

**Party targeting:** `GetLocalParty()` returns the party group. The board offers to that group when at least one member is present and free; the first member at the board accepts. This avoids the named-player list that Verse cannot build. The open offer is the fallback, not a separate feature.

**Rematch** is the targeted version: after a duel, the device knows exactly who the opponent was, so it can offer a direct mutual rematch without needing names. Both accept at the same board; the offer is created before the lobby spawn and removes both from the queue. The HUD countdown is text only.

**Optional workaround for named targeting:** place 32 `player_marker_device`s labelled `P1`...`P32`, assign one to each player, and build a numbered challenge grid. This is heavy and not in V1. The party group is the V1 target; a named grid is future work if parties are insufficient.

### Population behavior

| Players online | What happens |
|---|---|
| 1 | Solo warmup; challenge board has no targets |
| 2-24 | Everyone who wants a duel can be in one; the hub may be empty |
| 25-32 | All 12 arenas fill; 1-8 players are in the warmup, producing 1v1v1s and challenges |

This is intentional. A warmup lobby only needs to exist when there are more players than arenas; otherwise the player is already in a 1v1, which is the best possible outcome.

### Why no skill-based matchmaking

The product is a practice hub. The value is volume and variety of reps, not fair ranked matches. A wide skill mix is a feature: weaker players learn from stronger ones, stronger players get warm-up reps. If ranked is added later, make it a separate mode/queue, not the default.

## 5. Map plan

Top-down: [`docs/map-layout.svg`](map-layout.svg).

```text
        A1      A2      A3      A4
        A5    [ HUB ]   A7
        A6    [ HUB ]   A8
        A9      A10     A11     A12
```

- Total footprint: **260 m x 260 m** (inside the 350 m x 300 m budget).
- Central hub: **90 m x 90 m**, 8-pad ring, low cover, two platforms capped at 6 m, Challenge Board in the middle, training range on the south wall. Exact pieces and coordinates: [`hub-kit.md`](hub-kit.md).
- 12 arenas: **50 m x 50 m** shells, 20 m service corridors, 25 m perimeter walls.
- Each arena has two spawn pads at opposite corners, a 1 s countdown freeze, entry protection until that release, and 1 s protection on a mid-duel respawn; the hub uses 0.5 s. Numbered billboard at the entrance.
- Arenas are fully enclosed; no sightline from one arena into another. This is essential: players in different duels must not be able to shoot each other.
- Use cull distance volumes around each arena shell and reuse one modular kit. Keep the publishing memory budget in mind (300 MiB cooked; 100k in-session units).
- V1 builds all twelve as the **identical shell** defined in [`arena-kit.md`](arena-kit.md), and the central hub from [`hub-kit.md`](hub-kit.md); the arena briefs below are V1.1 prop passes on that base.

### Arena briefs

| # | Arena | Layout | Why it is in the rotation |
|---|---|---|---|
| 1 | **Rapid Classic** | Flat, 6 cover boxes, 2 pre-built ramps | Direct clone of the piece-control practice feel without building |
| 2 | **Tilted Block** | Two 3-storey shells, windows, street | Realistic POI angles, verticality, window peeks |
| 3 | **Container Yard** | Stacked containers, tight lanes | Close-range shotgun/AR transitions |
| 4 | **Frozen Pond** | Ice, rocks, pines, long sightline | Aim duel with slide/movement |
| 5 | **Desert Ruins** | Sandstone walls, broken pillars | Mid-range cover peeking |
| 6 | **Jungle Temple** | Stone, vines, shallow water | Visual variety and off-angles |
| 7 | **Bunker** | Indoor 2-level corridors | No long sightlines; sound/read fights |
| 8 | **Foundry** | Catwalks over hazard strips | Verticality and risk/reward movement |
| 9 | **Rooftops** | Two buildings, gap, drop-downs | Third-party-free vertical duel |
| 10 | **Slap Factory** | Indoor, tight, vertical | Pure close-quarters mechanics |
| 11 | **Sniper Ridge** | Long ridge, cover rocks | Tests AR/sniper crosshair placement |
| 12 | **The Pit** | Small 30 m x 30 m box | Fast, pure aim duel; highest arena turnover |

### Content roadmap

- **V1:** 12 arenas, one zero-build loadout preset, challenge + rematch, win HUD.
- **V1.1:** 24 layout variants (each shell gets a second prop pass), seasonal loot refresh.
- **V1.2:** 48-96 scenarios, per-arena win stats, streak medals.
- **V2:** persistent leaderboards, optional ranked queue, creator-code events.

Bullseye's real moat is 100 courses plus seasonal updates. Twelve arenas is the minimum viable content; plan to add variants every season.

## 6. Verse architecture

`verse/RapidHub.verse` is one `creative_device` with these systems:

| System | Responsibility |
|---|---|
| `player_state` | Wins, queue flag, duel index, open/pending/rematch state, close cooldown, active-uptime accumulator |
| `duel` | Duel ID, arena index, two players, start time, score, active flag, opponent/score helpers |
| `hud_state` | Per-player canvas, status text, wins text |
| `OnBegin` | Wire spawners, challenge button, player-added/removed events, initial players, match loop, uptime sampler |
| `OnPlayerAdded` / `JoinPlayer` | Reset stale flags on join/rejoin, forfeit a stale duel, rebuild the HUD, start the bind retry |
| `OnAnySpawned` | Clean loadout, retry the character bind, apply the spawn-protection window, set UI, enqueue if in lobby |
| `OnEliminated` | Award a point to the opponent, respawn in arena or lobby, finish at 3 |
| `MatchLoop` | Every 0.5 s, pair the two oldest queued players if an arena is free |
| `HandleChallengeBoard` / `PostChallenge` / `AcceptOpenChallenge` | Board dispatch, party-aware/open offer, accept, cancel, expiry |
| `TryStartPendingChallenge` / `WaitForPendingChallenge` / `CancelPendingChallenge` | Hold an accepted pair out of the queue until both characters are live, or requeue after 5 s |
| `ShowRematch` / `AcceptRematch` | Mutual rematch lifecycle, created before the lobby spawn and blocked from the queue |
| `RematchLoop` | Refreshes the 15 s rematch countdown twice a second; an offer id and deadline prevent an old expiry from clearing a newer offer |
| `WaitForArenaCharacters` / `TryFreeze` | Entry handshake: freeze each new character as it binds and hold the countdown until both are ready |
| `AbortDuel` | Release a stalled entry, free the arena and requeue both; a leave during the handshake becomes a forfeit |
| `RunDuel` | Ready check, live countdown, score timer, finish at 3 or the cap |
| `BeginResult` | Synchronously marks `InResult` and freezes both characters before the finish coroutine is scheduled |
| `FinishDuel` / `FreezeForResult` | Freeze both result characters, hold the result beat, offer rematch, return both to lobby, free only the arena owned by this duel id |
| `OnPlayerRemoved` | Free the queue/duel, award the opponent, clean open/pending/rematch state, log uptime |

### Important implementation choices

- **One `SpawnedEvent` subscription per spawner**, not per player. On every spawn, the handler grants a clean loadout and retries `GetFortCharacter` + `EliminatedEvent` for up to `BindRetryCount * BindRetryDelay` seconds. A spawn serial invalidates late retries, and `OnEliminated` only scores while the current life is bound, so a duplicate subscription cannot double-score. A respawn creates a new character, so the old subscription is discarded with the old character. The handler also applies the Verse spawn-protection window for that life.
- **Join and rejoin are separate from spawn.** `PlayerAddedEvent` resets every transient player flag, invalidates the old HUD and starts a new uptime window. The spawn handler grants the spawn loadout and enqueues a warmup player; join setup also enqueues once the character is bound, covering players who were already present before the spawn subscription existed.
- **Duel cleanup is keyed by duel id.** `DuelId` is stored on both player states and checked by `TryFreeze`, `EndDuelCountdown`, `RespawnInArena` and every arena-free path. A delayed finish or rejoin cleanup cannot release a newer duel that reused the same arena index.
- **The result beat is protected.** `FinishDuel` freezes and disables vulnerability on both surviving characters and `OnEliminated` ignores an elimination while `InResult` is set. A lingering shot cannot turn a win into stale-duel cleanup.
- **Rematch offers have an id and a live ticker.** `RematchLoop` refreshes the countdown twice a second. `ExpireRematch` only clears the offer id it was created for and only after both deadlines, so a later rematch between the same pair cannot be expired by the previous timer.
- **`player_spawner_device.SpawnPlayer(player)`** is the only teleport mechanism. No teleporter devices, no coordinate math. Configure every spawner with **Respawn Alive Player** enabled.
- **No per-frame polling.** Two persistent 0.5 s loops handle pairing and the rematch countdown; a 1 s loop runs only while an open challenge is live, and a 60 s sampler writes uptime logs. All other reactions are device events.
- **No teams.** Everyone is Free for All. Arenas are physically separated, so there is no need to assign per-duel teams; team switching is expensive at 40 players (community measurements show ~8-10 ms per switch). This is a deliberate performance choice.
- **No custom UMG asset required.** The HUD uses Verse UI (`canvas`, `stack_box`, `text_block`) for both the warmup/challenge/rematch status and the win text. There is no `button_loud`, `widget_message` or input-capturing slot on the challenge or rematch path; the project stays portable and avoids widget assets.
- **No display names.** See the challenge section.

### Uptime instrumentation

The logger accumulates **active seconds** instead of subtracting deaths. `JoinedAt` starts on `PlayerAddedEvent` (a player already in the island at device start begins when the one-second setup pass reaches them). A player accrues time only while all three gates hold:

| Gate | Set | Cleared |
|---|---|---|
| `Bound` | successful character bind | spawn, elimination, leave |
| not `InCountdown` | `StartDuel` | `EndDuelCountdown` |
| not `InResult` | `FinishDuel` starts | the lobby spawn clears it |

Load-in, death, the duel countdown, the result beat and the re-queue gap therefore add no active time. Active time does accrue in the warmup and in a live duel, including the short arena-respawn protection window. The gate credits any bound hub player; it cannot distinguish AFK from training-range use, and the 16/32-player acceptance runs use a populated warmup.

All lines use stable key/value fields. `P<n>` is assigned when a player state is created and stays with that player for the session.

```text
RapidHub: UPTIME player=P3 event=start joined_at=12.4
RapidHub: UPTIME player=P3 event=sample active_s=41.2 total_s=60.0 pct=68.7
RapidHub: UPTIME player=P3 event=leave active_s=301.4 total_s=327.8 pct=91.9
RapidHub: QUEUE event=enqueue player=P3 depth=5 at=20.1
RapidHub: QUEUE event=leave player=P3 reason=pair wait_s=14.7 depth=3 at=34.8
RapidHub: QUEUE event=pair duel=7 arena=2 p1=P3 p1_wait_s=14.7 p2=P8 p2_wait_s=3.1 depth=3 at=34.8
RapidHub: DUEL event=start id=7 arena=2 p1=P3 p2=P8 at=34.8
RapidHub: DUEL event=live id=7 arena=2 at=36.3 countdown_s=1.0
RapidHub: DUEL event=end id=7 arena=2 winner=P3 loser=P8 score=3-1 duration_s=92.1 at=126.9
RapidHub: DUEL event=lobby id=7 player=P3 at=128.4
RapidHub: DUEL event=lobby id=7 player=P8 at=129.1
```

`UptimeLogInterval` (60 s) controls the samples; `0` disables them, and leave lines are always written. A queue pair line uses `p1_wait_s=-1` when that player entered by challenge or rematch rather than the queue. Queue-removal reasons are `pair`, `challenge`, `rematch`, `pending`, `duel_end`, `unbound`, `leave`, `reset` and `stale_duel`.

Challenge and rematch events are logged separately so acceptance can be measured without reading the HUD:

```text
RapidHub: CHALLENGE event=open id=4 challenger=P3 party_only=true targets=1 at=44.2
RapidHub: CHALLENGE event=pending_cancel id=4 reason=timeout at=49.2
RapidHub: CHALLENGE event=accept id=4 challenger=P3 target=P8 party_only=true at=47.8
RapidHub: CHALLENGE event=close id=4 reason=accept at=47.8
RapidHub: REMATCH event=offer p1=P3 p2=P8 at=126.9
RapidHub: REMATCH event=expire p1=P3 p2=P8 at=142.0
```

- **AC-15 / AC-16:** use the final `UPTIME ... event=leave` lines for each player, or the latest `event=sample` for a session still running.
- **AC-17:** the `QUEUE` and `DUEL` timestamps plus the `UPTIME` samples expose any inactive stretch longer than 4 s in normal play. The one planned exception is a slow-load arena entry waiting up to `ArenaBindTimeout` (8 s) for both characters to bind; it must end in a start or a clean abort.
- **AC-18:** subtract `DUEL ... event=end ... at` from the matching `event=lobby ... player=P<n> ... at`; take the p95 across duel endings.

## 7. Device wiring

Exact setup steps: [`verse/README.md`](../verse/README.md).

| `@editable` | Place | Settings |
|---|---|---|
| `LobbySpawners` | 8 pads around the hub | North pad **Use as Island Start: On**; all **Respawn Alive Player: On**; visible off; ring coordinates in [`hub-kit.md`](hub-kit.md) |
| `ArenaSpawnA` | 12 pads, one per arena side A | Ordered 0-11 to match `ArenaSpawnB`; **Respawn Alive Player: On**; **Use as Island Start: Off** |
| `ArenaSpawnB` | 12 pads, one per arena side B | Same order; opposite corner from A |
| `LoadoutGranters` | 4-6 item granters | One item each; **Receiving Players: Instigator**; equip primary |
| `ItemRemover` | 1 device | **Affected Items: All**; removes the previous life's inventory |
| `ChallengeButton` | Challenge Board in hub | Interaction text "CHALLENGE / ACCEPT"; 1 s hold; visible |

The Verse device itself can be placed anywhere; it has no world transform requirement.

## 8. Island settings

| Setting | Value | Why |
|---|---|---|
| Max Players | **32** | Enough for 12 arenas + 8 warmup |
| Teams | **Free for All** | Every player is an enemy; arenas are physically separated |
| Total Rounds | 1 | The island is one persistent session, not rounds |
| Island Matchmaking Privacy | **Public** | Drop-in hub |
| Minimum Players | **1** | Start with one player; backfill fills the hub |
| Overtime Player Target | **1** | Live value; the 0 s windows start the session at Minimum Players before it can act |
| Queue Main Duration | **0 s** | No wait for a full match; backfill adds players after the session starts |
| Queue Overtime Duration | **0 s** | No overtime wait |
| Matchmaking Max Players Per Session | **32** | Session cap |
| MMS Backfill / Keep Full | **On** (if present) | New players join an existing hub instead of a new empty session |
| Social Joining | **On** (if present) | Friends can join the same hub |
| Join In Progress | **Spawn Immediately** | A late joiner goes straight into the warmup |
| Spawn Location | **Spawn Pads** | Lobby spawners handle entry |
| Spawn Pad Selection | **Random** | Spread players around the hub |
| Time of Day | **10:00 PM** | Fixed night; the point lights and tints read consistently |
| Respawn Type | Individual | Manual respawns are the real flow |
| Respawn Time | **600 s** | Prevent the built-in respawn from racing the Verse respawn |
| Spawn Immunity Time | **0 s** | Verse owns per-spawn protection; no global window |
| Override Spawn Immunity Time | **Yes** | Required for the 0 s setting to apply |
| Spawn Limit | **Infinite** | No lives limit |
| Only Allow Respawn if Spawn Pads Found | **On** | Never drop players from the sky |
| Building / Editing | **Off** | Zero build |
| Auto Start | **On** | No lobby host needed |
| Game Start Countdown | **0** | Players should spawn into the hub immediately |
| Time Limit | **None** | Persistent session |
| Eliminations / Score / Objectives To End | **Off** | The Verse device owns the win conditions |
| Last Standing Ends Game | **Off** | A 1v1 ending must not end the island |
| Allow Friendly Fire | **On** | FFA damage |

**Live read-back on 10 December 2026:** Overtime Player Target 1, Queue Main Duration 0 s, Queue Overtime Duration 0 s. Both windows are 0, so the matchmaker sends the first player with Minimum Players 1 at once. The earlier 2 + 3/3 s pair would have added up to 6 s before spawn. Setup source: [`verse/README.md`](../verse/README.md) section 3.

If the UEFN build exposes **Matchmaking Backfill** or **Keep Full** under a different name, enable it. Without backfill, the matchmaker can create many near-empty sessions instead of filling the existing hub. This is the single most important non-Verse setting.

**Spawn protection is Verse-owned.** The island setting is 0. The device calls `fort_character.SetVulnerability` per spawn: 0.5 s in the hub (shorter than the 0.6 s respawn), 1.0 s on an arena respawn, and arena entry from spawn until the countdown releases. The old 4 s setting applied to every spawn, including after the countdown and on every 0.6 s hub life; it is gone.

## 9. Test plan

| Test | Pass condition |
|---|---|
| 1 player | Spawns in hub, gets loadout, HUD shows warmup, challenge board says no targets, no Verse errors |
| 2 players | Auto-pair within 0.5 s, countdown, first to 3, win/lose, return to hub, board rematch works |
| 4 players | Two simultaneous duels; challenge notice is non-modal; board accept and expiry work; no double arena booking |
| 3 players, 2 in a party | Party-only notice reaches both party members and not the solo player; first party member at the board accepts; open fallback works when the party is not present |
| 8 players | Arena turnover; queue order; no stuck player |
| 16/24 players | Everyone can duel at once; hub empties and refills correctly |
| 32 players | 12 arenas busy, 8 in warmup, no arena collision, frame rate acceptable |
| Disconnect mid-duel | Opponent wins, arena frees, no stuck queue entry |
| Disconnect in open/pending/rematch | Surviving player is released to the queue; no ghost notice, reserved pair or cooldown leak |
| Challenge while respawning | Both are held out of the queue; duel starts within 5 s of both being alive, or both requeue at timeout |
| Slow-load arena entry | Countdown does not start until both characters bind; each is frozen on bind; a client that never binds is returned to the warmup and the arena frees within `ArenaBindTimeout` |
| Spawn protection | Hub respawn vulnerable after 0.5 s; arena entry vulnerable at countdown release; arena respawn vulnerable after 1.0 s |
| Challenge timeout | Notice clears after 15 s; challenger remains queued; board returns to idle |
| Rematch timeout | Both notices clear; both re-queue; neither was auto-paired during the window |
| Rematch countdown | Both notices visibly count 15 -> 0 without another interaction; accepting during the window starts a new duel |
| Result beat protection | A lingering hit after the winning point does not change the score, clear the result, or suppress the rematch offer |
| Arena reuse | A delayed old finish/rejoin cannot free an arena now owned by a newer duel; two duels never overlap in one arena |
| Source check | `bun run check` passes; no modal symbols, balanced source, no stale docs flow |
| 30-minute soak | No queue leak, no duplicate notices or offers, no orphaned characters, memory stable |
| Uptime | >= 85% at 5 players; >= 90% at 16 and 32 players, from final `UPTIME ... event=leave` lines or the latest samples |

Use `stat unit` and the UEFN Spatial Profiler during the 32-player test. Test on the lowest supported platform, not just PC.

## 10. Risks and mitigations

| Risk | Mitigation |
|---|---|
| UEFN is not available to this workspace, so the level cannot be built/compiled here | Open the installed UEFN project, copy the Verse file, run Build Verse Code, then build from the kits |
| 32 players / 12 arenas may hitch on low-end devices | Cull distance volumes, modular kit, 24-player / 8-arena fallback; profile before publishing |
| Verse API drift | The code uses v41+ official patterns; compile checklist in `verse/README.md` |
| No display names | Party-group offer when `GetLocalParty()` works; open-lobby fallback; rematch is targeted from duel state; optional numbered player markers later |
| Social API reports solo outside Edit | Party audience is empty and the open fallback runs automatically; keep the fallback path tested and never add a modal workaround |
| Accepted pair loses a player to auto-pair during respawn | Pending state removes both from the queue for up to 5 s; timeout requeues both; test the race |
| Rematch offer holds both out of the queue | 15 s visible countdown; expiry immediately requeues both; measure rematch acceptance |
| SpawnPlayer does not move alive players | Set **Respawn Alive Player: On** on every spawner; test |
| Global spawn immunity covers every spawn | Set **Spawn Immunity Time** to **0** and grant the three windows with `SetVulnerability`; test the release, arena respawn and hub windows |
| Matchmaking creates empty sessions | Enable backfill/keep-full; Minimum Players 1; Overtime Player Target 1; both queue durations 0 s |
| Challenge UI captures input | Challenge and rematch use a text-only HUD notice and board accept; no `ui_input_mode`, `button_loud`, `widget_message` or input slot on either path. `bun run check` rejects reintroduction. |
| Arena entry bind stalls | Readiness handshake freezes each side on bind, aborts after 8 s, frees the arena and requeues both; no dead/unprotected entry and no elimination listener gap |
| Board accept is slower than a modal | 15 s window, central board, HUD countdown; measure acceptance at 8+ before tuning |
| One global offer can be monopolised | 5 s post-close cooldown; measure offers per player |
| Players prefer pure 1v1 over warmup FFA | The match loop pulls them out quickly; add a "duel-only" queue option later if data shows demand |
| Content gap vs Bullseye's 100 courses | Launch 12 strong arenas; ship variants every season |

## 11. Success metrics

- **Active uptime** (primary): >= 85% at 5 players and >= 90% at 16/32 players, measured by the in-game logger. Contract: [`product-spec.md`](product-spec.md).
- **Duel start latency:** average warmup time before a scheduled duel; target < 30 s at 24+ players.
- **Duel completion rate:** started duels that reach a winner; target > 95%.
- **Rematch acceptance:** percentage of duels followed by a rematch; target 15-25%.
- **Session length / retention:** Creator Portal; compare to a 2-player baseline.
- **Likes/favorites:** the market's top hubs sit at 92-95%; target 90%+.

## 12. Sources used for API decisions

- Island settings / max players / matchmaking: https://dev.epicgames.com/documentation/en-us/fortnite/island-settings-in-unreal-editor-for-fortnite
- Matchmaking queue controls: https://dev.epicgames.com/documentation/fortnite/matchmaking-queue-controls-in-fortnite-creative
- `GetPlayspace().GetPlayers()` and join/leave events: https://uefncentral.com/verse-api/getplayspace
- `player_spawner_device.SpawnPlayer` and `SpawnedEvent`: https://dev.epicgames.com/documentation/fortnite/verse-api/fortnitedotcom/devices/player_spawner_device
- `fort_character.EliminatedEvent` / `elimination_result`: https://dev.epicgames.com/documentation/fortnite/verse-api/fortnitedotcom/game/elimination_result
- `PutInStasis` / `stasis_args`: https://dev.epicgames.com/documentation/fortnite/verse-api/fortnitedotcom/characters/stasis_args
- `fort_character.SetVulnerability`: https://dev.epicgames.com/documentation/fortnite/verse-api/fortnitedotcom/characters/fort_character/setvulnerability
- Custom UI (`canvas`, `stack_box`, `button_loud`, `player_ui`): https://dev.epicgames.com/documentation/en-us/uefn/creating-and-removing-widgets-in-unreal-editor-for-fortnite
- Pop-up dialog device (used for design comparison; the implementation uses Verse UI so it can target players and render per-player buttons): https://dev.epicgames.com/documentation/en-us/fortnite/verse-api/fortnitedotcom/devices/popup_dialog_device
- `item_granter_device.GrantItem`: https://dev.epicgames.com/documentation/fortnite/verse-api/fortnitedotcom/devices/item_granter_device
- `item_remover_device.Remove`: https://dev.epicgames.com/documentation/fortnite/verse-api/fortnitedotcom/devices/item_remover_device
