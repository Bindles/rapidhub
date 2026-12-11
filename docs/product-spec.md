# RapidHub - product spec v1.0

> **Shipping build, 9 December 2026:** the live map uses **32 players / 10 courses**, **first to 5 / 3:00**, **instant re-pair** and a **personal season record**. This V1 document keeps the 2-player queue analysis and the original 12-arena plan. Where it disagrees with the live build, [`shipping-spec.md`](shipping-spec.md) wins.

The uptime contract, the measured levers behind it, and the acceptance criteria that gate publish.

Technical detail (map, devices, Verse architecture) lives in [`design.md`](design.md). This document is the product decision: what we ship, what number we promise, and what must be true before we hit Publish.

Status: **historical V1 plan.** The live build is 10 courses, first-to-5 and 180 s; see [`shipping-spec.md`](shipping-spec.md). `verse/RapidHub.verse` compiles, and a solo session booted the 10 December build on 10 December. The remaining gates are the two-human playtest, distinct course art, 32-player profiling and Creator Portal submission. Publishing copy and assets: [`release-kit.md`](release-kit.md).

## 0. Decisions locked

| # | Decision | Value | Why |
|---|---|---|---|
| 1 | Session shape | One 32-player island, 12 enclosed arenas, central warmup | Removes the 2-player session cap that causes the queue |
| 2 | Warmup | Pure FFA, instant respawn, full loadout every life | Genre standard, highest uptime, no extra systems |
| 3 | Arena build | 12 shells from one modular kit | One room design acts as twelve rooms |
| 4 | Duel rule | First to 3 eliminations, 120 s cap, draw on tie | Long enough to amortise overhead, short enough to rotate |
| 5 | Warmup reserve | Keep >= 3 players in the hub from 8 players up | Otherwise the hub and challenge board are dead at exactly 8-24 players |
| 6 | Uptime floor | Guaranteed at **5+** concurrent, best effort at 2-4 | 5 is the smallest population where the queue has a subject |
| 7 | Challenge | Party-aware offer when `GetLocalParty()` reports a present free party member; otherwise open broadcast | Party membership is readable via `GetLocalParty()`, but the v42.10 live-session bug is not proven fixed; the fallback must always work |
| 8 | Skill matching | None in V1 | Volume of reps is the product; MMR would grow waits |
| 9 | Teams | None, everyone FFA | Arenas are physically separated, so team swaps are unnecessary |
| 10 | Challenge acceptance | Non-modal HUD notice + accept at the Challenge Board; one live offer, 15 s, 5 s close cooldown | A social offer must never take a fighting player's input |
| 11 | Rematch acceptance | Same board, both players accept, 15 s; no modal prompt | The rematch used to be the last input-capturing widget; it now has the same safe input path |

## 1. What we are shipping

A **1v1v1 Reload-style practice map** that never puts you in a queue. You spawn into a live free-for-all warmup, and the matchmaker pulls two free players into a private arena for a first-to-3 duel. When it ends, you are back in the warmup. You can also challenge a party member and go straight to a duel.

```text
join -> warmup FFA (instant respawn, training range)
          |- two players free -> private arena -> first to 3 -> back to warmup
          |- party-aware or open board challenge -> accept at board -> arena
          |- otherwise keep fighting
        repeat
```

There is no waiting-room state. The waiting room **is** the practice map.

## 2. The problem this beats

Bullseye's *Rapid Zero Build 1v1* is capped at **2 players**. That is a session size, not a setting: every duel needs a fresh two-player server, so the player cycle is `queue -> create/join -> load -> 1v1 -> leave -> queue`. The observed split is about 50/50.

Modelling that cycle (3 min match, 30 s setup, Poisson arrivals) gives **54.5%** active at a realistic arrival rate, with a hard ceiling of **85.7%** even at instant pairing, because the 30 s of setup is paid every match. Faster matchmaking cannot fix a 2-player cap. Only the session shape can.

## 3. The uptime contract

### 3.1 Definition

A second is **active** if the player is alive and able to fight: in the warmup, or in a duel. Everything else is inactive:

| Inactive | Why it counts against us |
|---|---|
| Load-in | Joining an island is time you are not playing (~20 s, once) |
| Duel countdown | Frozen at the start of every duel |
| Respawning | Dead, waiting for the next life |
| Result beat | Post-duel pause before the arena releases you |
| Re-queue gap | Spawn latency between the result and standing in the hub |
| Solo hub | Warmup with nobody to fight, **unless** the training range is in use |

The player is not credited for being "in the game" during a loading screen, and not credited for standing in an empty hub. The number is only useful if it describes the player's experience rather than the server's.

### 3.2 The budget

Measured at 32 players / 12 arenas on the V1 settings (`bun tools/uptime-budget.js`). The shipped build is 10 arenas, first-to-5 and a 180 s cap; its budget is **93.5%** at 32 players:

| Bucket | Share | Note |
|---|---:|---|
| Fighting in a duel | 68.6% | 24 players in arenas |
| Fighting in the warmup | 21.6% | 8 players, this is the queue |
| **Active total** | **90.3%** | |
| Respawning | 3.3% | 1 s arena, 0.6 s lobby |
| Countdown | 1.9% | 1 s per duel |
| Result beat | 1.4% | 0.8 s per duel |
| Re-queue gap | 1.0% | spawn latency |
| Load-in | 2.2% | 20 s amortised over a 15 min session |

Columns are rounded independently, so the two active rows can sum to 0.1 below the total. Every inactive row is a knob, not a fact of life. That is the design.

### 3.3 The measured levers

Each row is one change from the original coded defaults, at 32 players:

| Change | Active |
|---|---:|
| Original model defaults (3 s countdown, 2 s beat, 2 s respawn) | 83.5% |
| Countdown 3 s -> 1.5 s | 85.6% |
| Result beat 2 s -> 1 s | 84.8% |
| Duel respawn 2 s -> 1.2 s | 84.9% |
| Lobby respawn 1.5 s -> 0.8 s | 84.0% |
| All four, moderately | 88.8% |
| **All four, tightened (shipping)** | **90.3%** |

No single knob is worth much; together they are worth 6.8 points. That is why the contract is a budget and not a setting: 85% cannot be bought with one change.

Shipping values: `CountdownSeconds 1.0`, `ResultBeat 0.8`, `RespawnDelay 1.0`, `LobbyRespawnDelay 0.6`. Instant respawn is also the genre standard — every top 1v1v1 Reload map advertises "instant respawns" — so the cheapest tuning is also the authentic one.

### 3.4 The population contract

| Concurrent | Active | What the player sees |
|---:|---:|---|
| 1 | 95.8% | Solo warmup + training range |
| 2 | 88.7% | One duel; hub empty |
| 3 | 91.0% | One duel + one warming up |
| 4 | 88.7% | Two duels; hub empty |
| **5** | **90.1%** | **2 duels + one player in the hub. Contract starts here.** |
| 6-7 | 88.4-89.7% | Same shape, reserve not yet active |
| 8 | 92.2% | Reserve on: 2 duels + 4 warming up |
| 12 | 91.1% | 4 duels + 4 warming up (the genre's standard lobby size) |
| 16 | 90.2% | 6 duels + 4 warming up |
| 24 | 89.8% | 10 duels + 4 warming up |
| 28 | 89.7% | 12 duels + 4 warming up |
| 32 | 90.3% | 12 duels + 8 warming up |

The curve is flat by design. Above 5 the island is never below **88.4%**, because the warmup absorbs overflow instead of a queue screen. It is highest at 8 (92.2%) and 32 (90.3%) because a larger share of player-time is warmup, which has no countdown or result beat.

### 3.5 Why the floor is 5

Four is the obvious answer and it is wrong. At 4 players the matchmaker fills both arenas and the hub is empty: uptime is fine (88.7%), but nothing in the design is exercised — there is no queue to make active, so the number says nothing about the feature being shipped. At 5, one player is always in the hub. That is the smallest population where "waiting is play" has a subject.

So: **guarantee 85%+ at 5 concurrent; treat 2-4 as best effort** (88.7-91.0%, but sold as "duel practice" rather than "the hub"). Island Settings keep Minimum Players at 1 and rely on backfill, so traffic is never gated waiting for a fifth player.

The genre supports this framing: the top 1v1v1 Reload maps run **12 players** (chhetz's original has 5.6B minutes and 94.7% likes at a 12 cap), with 14 and 16-player variants. Twelve is the population this product is designed to feel normal at.

### 3.6 Why the warmup reserve exists

Modelled without a reserve, the hub is **empty** at almost every population: the matcher fills arenas first, so 12 players become 6 duels and nobody is left warming up. Measured warmup share at 12 players: **0.1%**. At 8 players: 0.1%. The 1v1v1 waiting room — the thing this product is — does not exist below 27 players, and the challenge board has no targets to offer.

Reserving 3 hub players from 8 players upward fixes both, and it *raises* uptime because warmup time is more active than duel time:

| Players | Active, no reserve | Active, reserve 3 | Warmup share, no reserve | Warmup share, reserve |
|---:|---:|---:|---:|---:|
| 8 | 88.7% | **92.2%** | 0.1% | 48.0% |
| 12 | 88.7% | **91.1%** | 0.1% | 31.9% |
| 16 | 88.5% | **90.2%** | 0.1% | 23.9% |
| 24 | 88.6% | **89.8%** | 0.1% | 15.9% |
| 28 | 89.5% | 89.7% | 11.1% | 13.7% |
| 32 | 90.3% | 90.3% | 21.6% | 21.7% |

The cost is duel throughput: at 12 players the island runs 4 duels + 4 in the hub instead of 6 duels and an empty hub. That is the right trade for this product — the warmup is the waiting room, and a 1v1v1 needs three players. Below 8 players the reserve is off, because there are not enough people to run both halves.

### 3.7 The case that misses: stomps

Fast duels amortise fixed cost over less fighting. If every duel is a 3-0 stomp (a death every 12 s instead of 20 s):

| Tuning | Active |
|---|---:|
| As first coded | 76.6% |
| Moderate | 84.0% |
| **Shipping** | **86.1%** |

This is the worst measured case and it still clears 85%. It is the main reason the shipping set is tight rather than comfortable. If playtests say 1 s respawns feel abrupt, the maximum safe relaxation is `RespawnDelay 1.5` / `ResultBeat 1.0`, costing roughly 1.5 points.

### 3.8 What the model does not capture

- **Spawn protection.** The model does not add the Verse windows: 0.5 s in the hub, 1.0 s on an arena respawn, and arena entry until the countdown releases. They can only lengthen fights, so the simulation is slightly conservative; they add no inactive time.
- **Pre-session time.** Discover and matchmaking before the island loads are out of scope. They are not part of the contract, and they are not zero.
- **Backfill quality.** The model assumes the stated population is actually reached.
- **The model is not the gate.** AC-15 to AC-18 measure the in-game logger. If they disagree with the simulation, the logger wins.
- **Logger blind spot.** A bound player in the hub is credited as active; the logger cannot distinguish AFK from training-range use. The 16/32-player acceptance runs use a populated warmup, not a solo hub.

## 4. The warmup: a 1v1v1 Reload practice room

One open **90 x 90 m** hub: 8-pad ring, low cover, two platforms capped at 6 m, a south-wall training range, and the Challenge Board in the middle. Exact geometry: [`hub-kit.md`](hub-kit.md). Same game as the genre's top maps — instant respawn, full loadout every life, no building, infinite rounds.

- **Respawn 0.6 s.** Every life starts with the full loadout (AR, shotgun, heals, mobility).
- **Training range:** 4 target dummies plus a movement line. This is what makes a solo or odd lobby active instead of dead air: with targets, 1 player measures 95.8% active; without them, 0%. Non-negotiable V1 content.
- **1v1v1s form naturally.** The hub does not group players into threes; it is an FFA, so three players meet and fight. Grouping would need a second scoreboard and a result beat, and the genre does not do it either.
- **Never empty from 8 players up.** The reserve rule in 3.6 guarantees at least three warmup players, which is what makes the challenge board meaningful.
- **No siphon or reboot vans in V1.** Siphon distorts a first-to-3 scoreline and adds a mechanic to tune. The genre uses 200 siphon, but its format is endless FFA, not scored duels. Revisit with data.

## 5. The arenas: one room acting as twelve

Twelve enclosed **50 x 50 m** shells on one island, built from a single modular kit, so one room design produces twelve rooms. Two spawn pads per arena at opposite corners, 1 s protection on a mid-duel respawn, arena entry protected until the countdown releases, numbered billboard at the entrance.

- **Fully enclosed.** No sightline from one arena into another. Players in different duels must not be able to shoot each other. Hard requirement, not art direction.
- **Index-matched spawners.** Arena `i` uses `ArenaSpawnA[i]` and `ArenaSpawnB[i]`. Wiring order is the only thing that can break pairing.
- **Why 12 and not 16:** at 32 players, 12 arenas with the reserve leaves 8 in the hub. Sixteen arenas would consume the entire lobby — measured warmup share at 32 players with 16 arenas is 0.1% without the reserve — so 16 is the wrong shape for a product whose second half is the waiting room.
- Layout and the arena-by-arena brief: [`design.md`](design.md), [`map-layout.svg`](map-layout.svg).

## 6. Challenges

Verse cannot read display names, so a "challenge this player" list built from names is impossible. V1 uses one board with two audiences: a party-aware offer when `GetLocalParty()` reports a present free party member, and an open lobby offer when it does not. Rematch is targeted because the device already knows the opponent.

### 6.1 Decision: challenge offers never take input

The V1 board never uses a modal widget. The old `OPEN CHALLENGE - ACCEPT?` canvas and `player_ui_slot{InputMode := ui_input_mode.All}` are removed from the source: that slot captured movement, aim and fire for the life of the offer, freezing a player mid-fight. The warmup is supposed to be play, not a place where a social offer can take the controls.

| Option | Can the player keep fighting? | How acceptance works | Controller / touch | Verdict |
|---|---|---|---|---|
| Modal prompt (`ui_input_mode.All`) | **No.** All input is captured for the offer's life. | On-screen Accept / Decline buttons. | Works, but freezes play. | **Reject.** It is the bug this decision removes; it also adds per-player prompt state and decline/auto-pair races. |
| Non-modal HUD notice with buttons (`ui_input_mode.GameAndUI`) | **Unverified.** The mode may still take cursor/focus, and not every build exposes it. | On-screen buttons while the game continues. | Unverified; needs controller and touch testing. | **Reject for V1.** Do not put an unproven input mode on the critical path. |
| Non-modal HUD notice + accept at the board | **Yes.** The notice is text only and has no input slot. | First eligible player to use the Challenge Board. | Works; it is a world interaction, like the current board. | **Choose.** |

A HUD notice alone cannot accept: Verse has no general key-press API for a HUD line, and a widget button needs an input mode. The board is the input; the HUD is the announcement.

**Implemented board flow:**

1. A free player interacts with the Challenge Board. If a rematch is pending, that interaction accepts the rematch. If an offer is live, the challenger cancels it or an eligible player accepts it. Otherwise the interaction posts one offer for **15 s**.
2. On post, if `EnablePartyChallenges` is on and a present free party member exists, the offer is **party-only**. Otherwise it is open to the lobby. If the Social API reports every player as solo (the known live-session bug), the open fallback is automatic. Non-party players never see a party-only notice.
3. The challenger sees `CHALLENGE OPEN - WAITING`. Every eligible target sees a non-modal HUD line, `OPEN CHALLENGE - ACCEPT AT THE BOARD (Ns)`, with the seconds remaining. The HUD has no input slot; it never takes movement, aim or fire.
4. The first eligible player to interact with the board accepts. The offer clears, both leave the queue, and the duel starts immediately if both are alive. If either is respawning, both are held out of the queue for up to **5 s** until both have a live character, then the duel starts. If no arena is free, the offer clears and both stay queued.
5. There is no decline button. Ignoring the notice is the decline. The offer expires after 15 s; the challenger stays queued and can keep fighting. The challenger can cancel early by re-interacting with the board.
6. **One offer at a time, island-wide.** A challenger cannot post again until **5 s** after the previous offer closes. That keeps the single board unambiguous and stops one player monopolising it.
7. If the challenger is auto-paired or leaves, the offer cancels. If the last eligible target leaves or is pulled into a duel, the offer closes instead of waiting out the clock. A warmup death does not cancel it.
8. A player who joins or respawns during the window sees the notice if they are eligible. The challenge stays anonymous until the duel starts.

**Eligible** means present, alive, not in a duel, not in the result beat, not in a pending challenge, not holding a rematch offer, and not the challenger. A party-only offer additionally requires the same `GetLocalParty()` group.

**Why 15 s, not 10:** the board is central in a 90 x 90 m hub. The far corner is about 64 m away, roughly 10-11 s at sprint speed before reaction time and the button's 1 s hold. A 10 s window would exclude players at the edge of the hub. Fifteen seconds covers the run and still expires quickly enough that the notice does not feel stale. The challenger is not idle while waiting: they return to the warmup and remain queued.

**Party challenge (implemented, API-gated).** `GetLocalParty()` on a player returns the party group present in the session. When the challenger has at least one present free party member, the board creates a party-only offer: every eligible member of that party sees the notice, non-party players never do, and the first party member at the board accepts. This is how V1 targets without display names. If the API reports solo players outside Edit, no party audience exists and the open fallback runs instead.

> **Verify before building the UI around it:** there is an open Epic bug report (v42.10) that the Social Synergy API only works in Edit Session, not in Live, Playtest or Private sessions. Version 43.11 is installed here. AC-14 exists to test this in a real session. If it fails, ship the fallback and record the decision here.

**Open challenge (fallback, implemented).** When no eligible party member is present, the same board offer is visible to every eligible free player in the lobby. It uses the same queue removal, arena reservation, countdown, cooldown and expiry path. No separate mode or UI is required.

**Rematch (implemented, non-modal).** After a duel the device knows both players, so it offers a targeted board rematch without names. Both accept within 15 s, or both re-queue. The offer removes both from the queue so the match loop cannot steal one of them; ignoring it returns both to the queue. There is no decline button and no modal prompt.

## 7. Matchmaking rules

```text
every 0.5 s:
  if two present players are queued, an arena is free,
     and pairing would not drop the hub below the reserve:
        take the two oldest, reserve the arena, teleport both, start the duel
```

- FIFO by queue order. No skill-based matching in V1: MMR lengthens waits and fights the practice-map purpose.
- The queue is implicit. Lobby spawns enqueue after a short delay; duel spawns do not.
- A player can be queued while a challenge notice is live. Accepting at the board removes both from the queue; getting auto-paired first cancels the offer and clears the notice.
- An accepted challenge where either player is respawning removes both from the queue and reserves the pair for up to 5 s. Auto-pairing cannot take one of them during that window.
- A rematch offer removes both from the queue for 15 s. Accepting starts the duel; expiry returns both to the queue. This is what makes a mutual rematch possible without names or a modal.
- Dead players are not paired. A warmup death removes the player from the queue until the next character bind, then the normal lobby enqueue takes over.
- No same-opponent protection. Rematch is explicit.
- A player who leaves mid-duel awards the opponent the win and frees the arena immediately. A player who leaves an open offer or a pending challenge is cleaned up without leaving the other player reserved.

## 8. Scope

**V1 ships:** 12 arenas, one zero-build loadout, warmup FFA, training range, auto-pairing, warmup reserve, party + open challenges, rematch, win HUD, uptime logging.

**V1 does not ship:** skill matching, teams, siphon, persistent stats or leaderboards, custom UMG, a duel-only queue, spectator mode, seasonal content.

**V1.1:** 12 arena variants, per-arena stats, streak medals, "avoid last opponent" filter.

**V2:** persistent leaderboards, optional ranked queue, events.

## 9. Acceptance criteria that gate publish

Every row must pass before Publish.

### Build and configuration

| ID | Criterion | Pass condition | Method |
|---|---|---|---|
| AC-01 | Verse compiles | Zero errors in `Verse > Build Verse Code` on 43.11 | Build output |
| AC-02 | Devices wired | All 12 A + 12 B arena spawners, 8 lobby spawners, loadout granters, remover and challenge button assigned, in arena order | Device details panel |
| AC-03 | Island settings | Matches the table in `verse/README.md` exactly: 32 max players, FFA, respawn 600 s, building off, backfill on | Settings diff |

### Core flow

| ID | Criterion | Pass condition | Method |
|---|---|---|---|
| AC-04 | Solo | Spawns in hub with loadout and HUD, no errors, challenge board reports no targets | 1 player |
| AC-05 | Duel | Pairs within 1 s of both queued; neither countdown starts until both new characters are bound; first to 3 ends it; winner HUD; both back in hub; a client that fails to bind aborts back to the warmup within `ArenaBindTimeout` | 2 players, plus one throttled/loading client |
| AC-06 | Concurrent duels | Two duels at once, no arena double-booked, zero cross-arena damage | 4 players |
| AC-07 | Warmup exists | One duel running while a warmup player has a live target | 5 players |
| AC-08 | **Warmup reserve** | At least 3 players in the hub while duels run, and the challenge board has targets | 12 players |
| AC-09 | Arena saturation | All 12 arenas busy, 8 in warmup, no collision or stuck player | 32 players |
| AC-10 | Challenge accept | Board accept starts the duel when both are alive, or holds both for the respawn window, removes both from the queue, and never captures movement, aim or fire | 2+ free players; one keeps fighting while the notice is up |
| AC-11 | Challenge notice/expiry | HUD countdown clears at 15 s, challenger stays queued, board returns to idle, no ghost notice or offer | Ignore the notice, then wait |
| AC-12 | Rematch | Both board accepts -> new duel within 2 s; a visible 15 s countdown updates at least twice a second; ignore -> both re-queue after 15 s; no modal | After any duel |
| AC-13 | Disconnect | Leaver's opponent is credited the win, arena frees within 1 s, no queue leak | Kill a client mid-duel |
| AC-14 | **Party challenge** | Only party members receive the notice; non-party players never do, **in a live/private session, not Edit**; if the API reports solo, the open fallback is visible | 3 players, 2 in a party |

AC-08 gates the warmup reserve, implemented in `TryPair` by the `WarmupReserve` and `WarmupReserveFrom` editables. AC-14 gates the party challenge, which is coded as a party-only offer with an automatic open fallback. If AC-14 fails because the API reports solo outside Edit, keep `EnablePartyChallenges` on (the fallback still works), record the failure here, and ship the open broadcast. Do not add a modal workaround.

### Uptime

| ID | Criterion | Pass condition | Method |
|---|---|---|---|
| AC-15 | Uptime at floor | Every player >= 85% active over a 20 min session at 5 players | Final `RapidHub: UPTIME ... event=leave` lines, or latest `event=sample` if players remain |
| AC-16 | Uptime at scale | >= 90% at 16 players and >= 90% at 32 players over 20 min | Same lines (leave or latest sample) |
| AC-17 | No dead time | No single inactive stretch > 4 s in normal play. The documented slow-load arena entry may wait up to `ArenaBindTimeout` (8 s) for both characters to bind; that planned wait is the only exception and must end in a start or a clean abort | `QUEUE`/`DUEL` timestamps, `UPTIME` samples + watch |
| AC-18 | Turnaround | Duel end to both players back in the warmup <= 3 s (p95) | `DUEL event=end at` to matching `event=lobby at`, p95 |

### Robustness

| ID | Criterion | Pass condition | Method |
|---|---|---|---|
| AC-19 | Soak | 30 min at 16 players: no duplicate notices, offers or pending pairs; no orphaned characters; queue length equals eligible players | Observe + log |
| AC-20 | Rejoin | A player who leaves and rejoins gets clean state, no stale duel, offer, pending pair or arena reservation | Leave and rejoin |
| AC-21 | Clean log | Zero Verse runtime errors or warnings during the soak | Output log |

### Performance and content

| ID | Criterion | Pass condition | Method |
|---|---|---|---|
| AC-22 | Frame time | 32 players on the lowest target platform holds the frame budget; no hitch > 100 ms on arena spawn | `stat unit`, Spatial Profiler |
| AC-23 | Memory | Cooked island <= 300 MiB, in-session units <= 100k | Cook output |
| AC-24 | Arena enclosure | No sightline from any arena into another; all 12 playable | Screenshot from each spawn |
| AC-25 | Loadout | Every life starts with the same full loadout and no leftovers from the previous life | Play several lives |

### Publish readiness

| ID | Criterion | Pass condition | Method |
|---|---|---|---|
| AC-26 | Original IP | Own name, thumbnail, description and art. No Bullseye name, logo or copy | Creator Portal review |
| AC-27 | Backfill | Two fresh clients land in the *same* session, not two empty ones | Two accounts, join together |
| AC-28 | External test | 3+ people who did not build it play 15 min and reach at least 6 different arenas | Playtest notes |
| AC-29 | Metadata | Title, description, tags, age rating and links complete and accurate | Creator Portal |
| AC-30 | Release source check | `bun run check` passes: delimiter/state checks, no modal symbols, local docs links, no stale challenge-flow text | Shell |

## 10. Metrics after launch

| Metric | Target | Source |
|---|---|---|
| Active uptime | >= 88% median, >= 85% p10 | In-game logger |
| Duel start latency | < 15 s at 8+, < 5 s at 24+ | Logger |
| Duel completion rate | > 95% of started duels reach a winner | Logger |
| Rematch rate | 15-25% of duels | Logger |
| Session length | Beat the 2-player baseline | Creator Portal |
| Like rate | >= 92% (genre top maps sit at 94-95%) | Creator Portal |

## 11. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| Social Synergy broken outside Edit Session | Party challenge cannot ship | AC-14; fall back to open broadcast, already built |
| 32 players unproven in this genre (top maps run 12-16) | Performance, thin hub | AC-22; 24/8 then 12/6 fallback |
| Reserve halves duel throughput at low pop | Fewer duels than players want | Deliberate: warmup is the product. Raise `WarmupReserve` only with data |
| Stomps dominate a mixed lobby | Uptime 86.1%, fun drops | Tight shipping set; watch 3-0 rate, add "avoid last opponent" above 40% |
| Backfill creates empty sessions | Hub never fills | AC-27 is a hard gate; Minimum Players 1 |
| Solo hub with no targets | 0% active at 1 player | Training range is V1 content, not polish |
| Board accept is slower than a modal | Offers may expire before a player reaches the board | 15 s window, central board, HUD countdown; measure acceptance at 8+; prototype an input-trigger accept if it is too low, never a modal |
| One global offer can be monopolised | Other players cannot call out | 5 s post-close cooldown; measure offers per player; add a small offer queue if it happens |
| Rematch holds both players out of the queue for 15 s | Slower re-pairing if players ignore it | Short window, visible board notice; expiry immediately re-queues both. Measure rematch rate and tune only with data |
| Pending challenge waits up to 5 s for a respawn | Two players are briefly reserved if a bind fails | 0.6 s hub respawn makes the normal wait short; timeout requeues both, and leaving cleans the pair |
| A large party receives one party-only offer | First party member at the board accepts, not a specific person | No display names exist; the party group is the target. Keep the open fallback for parties with no free member |
| Verse display-name limit | No named challenge list | Party-first, open broadcast fallback |

## 12. Sources

- 2-player cap and Bullseye stats: [`market-research.md`](market-research.md)
- Genre player counts: [1v1v1 Reload (chhetz), 12 players, 5.6B min](https://fortnite.gg/island/8765-4125-9209), [1v1v1 Reload Code Arena, 14 players](https://fortnite.gg/island/8820-1397-1251), [1V1V1 Reload Zero Build, 16 players](https://fchq.io/map/2954-2967-9273/1v1v1-reload-1v1-ffa-zero-build)
- Social Synergy API: [Epic docs](https://dev.epicgames.com/documentation/fortnite/partybased-gameplay-using-the-social-synergy-api-in-fortnite), [`GetLocalParty` reference](https://dev.epicgames.com/documentation/fortnite/verse-api/unrealenginedotcom/social/getlocalparty)
- Social Synergy availability bug: [forum report, 42.10](https://forums.unrealengine.com/t/social-synergy-api-only-works-in-edit-session-42-10/2762957)
- Uptime model: [`uptime-model.md`](uptime-model.md), run `bun tools/uptime-budget.js`
