# Endless 1v1 ZB - shipping tasklist and spec

Status: **gameplay code compiles on 10 December and a solo session booted the 10 December build on 10 December: P1 spawned and queued, 100% UPTIME at 59 s, the warmup HUD was viewed at 1280x720, and Verse reported no errors. The map has 10 wired courts, all 10 have a theme pass, spawn-A and spawn-B editor renders and an entrance sign, and 4 training targets. Live lighting was viewed for all 10 courts on 10 December (01/02 at 1920x1080, 03–10 at 800x450); a 1080p hub warmup HUD and all 10 sign faces in editor renders were viewed. A live sign view and a human art review are open. A two-human duel, season/career persistence and 32-player scale are not verified. The companion backend tests pass and it runs on a temporary HTTPS tunnel from the dev PC. The static level design is final at 20/20; the live gates are open. Do not publish yet.**

This document is the working plan. [`shipping-spec.md`](shipping-spec.md) is the product contract. This file turns that contract into tasks, owners, dependencies and pass conditions. If the two disagree, `shipping-spec.md` wins. The level-design contract and per-court tasks are in [`level-spec.md`](level-spec.md).

Last evidence update: 10 December 2026, live UEFN project at `C:\Project\uefn\fortnite\RapidHub`.
Last doc pass: 13 December 2026. The static level design is final and frozen at 20/20; the six decisions and change freeze are in [`level-final.md`](level-final.md). The store copy, Creator Portal field pack and rating path are done; the 24/8 fallback plan is documented. The optional 56-piece cover pass is split: six hub pieces are applied and checked; the 50 court pieces are descoped after 14 rolled-back applies. The base 270 court props are final. A separate 14-piece exterior skyline layer (10 court, 4 hub) is saved outside every playable floor; it is extra to the frozen 20/20 base, and the 50-piece court cover pass remains descoped. A 21-piece second detail pass (17 court, 4 hub) is applied and saved on 13 December; the live pass check and the 70-prop court bounds check pass. See [`detail-pass-2.md`](detail-pass-2.md). The GitHub push is done on `main`; the two-human test, 32-player run and backend host are still blocked.

## 0. Status words used here

| Status | Meaning |
|---|---|
| **LIVE-VERIFIED** | Seen in the live project, a live session, or a passing static check. |
| **LIVE-UNVERIFIED** | Code and defaults are in the live build, but the required player behavior has not been seen. |
| **NOT TESTED** | No run exists; there is not even a partial live observation. |
| **PARTIAL** | Some of the feature exists; the shipping version does not. |
| **IN PROGRESS** | Work exists, but the acceptance criterion has not been met. |
| **NOT BUILT** | No implementation yet. |
| **BLOCKED** | Cannot be built with the current UEFN or platform limits. |
| **EXTERNAL** | Needs a service, a manual submission or an action outside the island. |

A compiled build is not a working duel. A modelled uptime number is not a measured playtest. Do not move a row to **LIVE-VERIFIED** without the evidence named in its acceptance criterion.

## 1. Product definition

**Endless 1v1 ZB is a 32-player, 10-course, zero-build 1v1 practice island. The warmup is the queue.**

Bullseye's *Rapid Zero Build 1v1* is a 2-player island. Every duel needs a fresh two-player session, so a large part of player time is session setup. Endless 1v1 ZB puts many players in one persistent island, pairs two free players into a private course, and returns both to the live warmup after the result. Waiting is fighting.

### 1.1 The loop

```text
join
  -> warmup FFA: full loadout, instant respawn, 0.3 s lobby re-queue
      -> two free players + one free course -> private duel
          -> first to 5 or 3:00
          -> 0.2 s result beat
          -> both spawn into the warmup
          -> both re-queue as soon as their character binds
      -> challenge board: party-aware or open call-out
          -> accepted at the board -> private duel
      -> no duel yet -> keep fighting in the warmup
  -> repeat until leave
```

### 1.2 Locked decisions

| # | Decision | Value |
|---|---|---|
| 1 | Session | One 32-player island |
| 2 | Courses | 10 enclosed courses at launch |
| 3 | Match format | First to 5 eliminations, 3:00 cap |
| 4 | Match end | 0.2 s result beat, then instant re-pair; no result screen and no 15 s rematch hold |
| 5 | Course choice | Random free course every duel |
| 6 | Warmup | Live FFA, full loadout every life, 0.3 s re-queue |
| 7 | Warmup reserve | Keep 3 in the hub from 8 players up |
| 8 | Skill matching | None |
| 9 | Season scoring | Win 3 points, draw 1, loss 0 |
| 10 | Stats | Per-player season record and live rank among present players |
| 11 | Social | One Challenge Board, non-modal HUD notice, board accept only |
| 12 | Name | Endless 1v1 ZB |

Current code defaults that implement this: `ElimsToWin=5`, `DuelSeconds=180.0`, `CountdownSeconds=1.0`, `ResultBeat=0.2`, `LobbyRespawnDelay=0.3`, `RespawnDelay=1.0`, `WarmupReserve=3`, `WarmupReserveFrom=8`, `MaxActiveArenas=10`, `Season=1`.

### 1.3 Non-goals for this release

These are deliberate exclusions, not forgotten tasks:

- **100 courses.** Ten courses at launch. The original's 100-course library is a content moat, not a launch requirement. More courses come after the ten are distinct.
- **Ranked MMR or ELO.** The original has no skill matching. Season points are a record, not a hidden matchmaking rating.
- **Teams, siphon, spectator mode, custom UMG.** The original is a zero-build 1v1/FFA practice product. These add systems without improving the core loop.
- **Global named leaderboard inside Verse.** UEFN cannot read display names or enumerate a global `weak_map`. A named season board needs an external submission path.
- **Automatic island-to-backend result push.** Verse has no supported public HTTP path for independent creators. A companion backend is manual or bot-fed until Epic provides an approved path.
- **Seasonal loot and weekly LTMs.** The launch loadout is fixed. Seasonal variants are a later content layer.
- **Cosmetics and Discord roles in-game.** The original has no in-game cosmetics; Discord roles are a community feature, not a Verse feature.

### 1.4 The uptime claim

The full-session model predicts **93.5% active at 32 players / 10 courses**, **91.1%** in the worst case where every duel is a quick stomp, and **94.3% at 8 players** with the reserve on. The 2-player Bullseye cycle models at **54.5%** active. These are model outputs, not playtests. The gate is SP-12: 20 minutes of real `UPTIME` lines at 5, 16 and 32 players. If the model and the logger disagree, the logger wins.

## 2. Feature matrix

Status is for the shipping build, not the original.

| Area | Feature | Bullseye original | Endless 1v1 ZB | Status | Evidence or remaining work |
|---|---|---|---|---|---|
| Session | Players per island | 2 | 32 | **LIVE-UNVERIFIED** | Max players set; 32 lobby spawns and 10 courts exist. No 32-player run yet. |
| Session | Concurrent 1v1s | 1 | 10 | **LIVE-UNVERIFIED** | 10 course spawner pairs wired. No multi-duel run. |
| Session | Queue screen | Required by 2-player sessions | None; warmup is the queue | **LIVE-UNVERIFIED** | Solo queue log exists. No human-vs-human duel. |
| Rules | First to 5, 3:00 cap | Not published | Yes | **LIVE-UNVERIFIED** | Runtime log from the final build confirms `first-to-5 cap=180.000000s`; the end was not observed. |
| Rules | Draw at cap | Not published | Exact tie is a draw | **LIVE-UNVERIFIED** | Code path exists. Not observed. |
| Rules | Instant re-pair | Not published | 0.2 s result, then re-queue | **LIVE-UNVERIFIED** | Code path exists. Not observed with two humans. |
| Rules | Random free course | Not published | Random index every duel | **LIVE-UNVERIFIED** | `FindFreeArena` picks a random free index. Not observed. |
| Rules | Leave mid-duel | Not published | Opponent wins, course frees | **LIVE-UNVERIFIED** | Code path exists. Not tested. |
| Content | Course count | 100 | 10 | **LIVE-VERIFIED** | 10 courts wired; all 10 have a theme pass and a sign. |
| Content | Distinct course art | 100 courses | 10 distinct themes | **PARTIAL** | All 10 have theme props; bounds checks pass (court 04's pond plane is a ground exception). Spawn-A and spawn-B editor renders were viewed for all 10; 10 point lights are placed; live lighting views exist for all 10 courts (01/02 at 1920x1080, 03–10 at 800x450); a live sign view and a human art review are open. See [`court-dressing.md`](court-dressing.md) and [`live-lighting-review.md`](live-lighting-review.md). |
| Content | Course names | Yes | 10 names in `ArenaNames` | **LIVE-VERIFIED** | Names compile; the warmup HUD title was viewed; the course name in a duel was not viewed. |
| Content | Zero-build loadout | Yes | Full loadout every life | **LIVE-UNVERIFIED** | Item granters assigned. Loadout not visually checked. |
| Content | Training range | Practice map | 4 targets + movement line | **LIVE-VERIFIED** | Four target actors exist: East, West, North and South. Placement is not visually reviewed. |
| Matchmaking | Warmup reserve | None | 3 from 8 players up | **LIVE-UNVERIFIED** | `WarmupReserve=3`, `WarmupReserveFrom=8`. No 8+ run. |
| Matchmaking | No SBMM | Yes | None | **LIVE-VERIFIED** | No rating is used in pairing. |
| Social | Challenge board | No | Party-aware or open board offer, 15 s, 5 s cooldown | **LIVE-UNVERIFIED** | Code compiles. No live board test. |
| Social | Party targeting | No | Party-only offer when readable, open fallback | **LIVE-UNVERIFIED** | `GetLocalParty` path exists. API live-session bug remains. |
| Social | Directed rematch | Not confirmed | Board challenge; no queue hold | **LIVE-UNVERIFIED** | The unused 15 s rematch path is removed. Shipping path is the board; not tested live. |
| Stats | Season record | Season board via submission | Per-player season wins, losses, draws, points, matches | **LIVE-UNVERIFIED** | Persistable `weak_map`. Draws and matches are stored, but the HUD line shows W/L, points and rank only. Persistence not observed. |
| Stats | Live rank | Season board | Rank among present players | **LIVE-UNVERIFIED** | `SeasonRank` code; the warmup HUD showed `Rank 1/1`. Rank update after a duel not observed. |
| Stats | Lifetime stats | Lifetime board via submission | Career wins, losses, draws, points, eliminations, deaths, best streak, fastest win | **LIVE-UNVERIFIED** | Career line renders in the warmup HUD; persistence and fastest win not observed. |
| Stats | Session leaderboards | 8 boards | 8 rotating in-session boards using P1/P2 labels | **LIVE-UNVERIFIED** | BOARD line renders in the warmup HUD; 8-board rotation and P1/P2 labels not observed. |
| Stats | Streaks, best streak, fastest win, clean sweeps | Not published | Yes | **LIVE-UNVERIFIED** | Per-session fields and HUD path exist. Not viewed. |
| Stats | Combat stats: duel/warmup elims and deaths, damage dealt/taken | Session HUD | Yes | **LIVE-UNVERIFIED** | Damage, elim and death lines render in the warmup HUD; a live duel not observed. |
| Rules | Spawn protection | Not published | 0.5 s hub, 1.0 s arena respawn, protected entry | **LIVE-UNVERIFIED** | Code paths exist. Not observed in a duel. |
| Stats | Global named board | Season + lifetime, submitted | None in-island | **BLOCKED** | No display names, no `weak_map` enumeration, no supported public HTTP. |
| HUD | Non-modal combat HUD | Yes | Status, score, stats, course, season, rank | **PARTIAL** | Warmup HUD viewed live at 1920x1080 on court 01: title, score, record, season, career, board and rank readable; no crosshair overlap. Duel/course/result states not viewed. |
| HUD | Season reset | Seasonal | Bump `Season` to reset | **LIVE-UNVERIFIED** | Code replaces an old-season profile on join. Not tested. |
| Uptime | Active-time logger | Not published | `UPTIME` samples and leave lines | **LIVE-VERIFIED** | Final solo P1 at 100% (59 s sample). |
| Uptime | Target at 5+ | — | 85%+ | **LIVE-UNVERIFIED** | Model only. No 5-player session. |
| Uptime | Target at 16/32 | — | 90%+ | **LIVE-UNVERIFIED** | Model says 93.5% at 32/10; not measured. |
| Scale | 32-player performance | 2-player sessions | 32 players, 10 courses | **NOT TESTED** | No 32-client run. |
| Scale | Backfill | — | Two fresh clients share one session | **NOT TESTED** | Needs two accounts. |
| Backend | Companion API and database | Discord submissions | Season, career, 8 boards, verified cards, web upload, match history | **LIVE-VERIFIED (tests)** | Bun + SQLite; 78 tests pass; season/lifetime boards; daily verified backup; screenshot upload and staff review; SVG cards; per-IP write and upload limits (IPv6 /64, proxy opt-in); player removal; smoke API/page run passes. Temporary HTTPS tunnel from the dev PC; no durable host. Optional Discord bot (payload tests). UEFN cannot push automatically. |
| Backend | Discord roles and `/stats` | Yes | Optional Discord bot: `/stats`, `/leaderboard`, `/claim`, role on verify | **BUILT (payload tests)** | Off without a token. Needs a bot token, guild, role, hosting and moderation. No live run here. |
| Content | 100 courses | Yes | 10 at launch | **NOT BUILT** | Roadmap after the ten are distinct. |
| Content | Seasonal loot and LTMs | Yes | Fixed loadout | **NOT BUILT** | Later content layer. |
| Content | Cosmetics | None | None | **NOT BUILT** | No in-game cosmetics in the original. |
| Mode | Spectator mode | Not confirmed | None | **OUT OF SCOPE** | Not required for the clone loop. |
| Mode | Teams | No | FFA only | **OUT OF SCOPE** | Every player is an enemy. |
| Mode | Siphon | Not in our spec | None | **OUT OF SCOPE** | Changes duel balance; revisit with data. |
| Test | Test Players as opponents | — | Not usable as `player` agents | **BLOCKED** | Live log: `participants=4 players=1`. Use two human clients. |
| Media | Five static images | — | Produced, new wordmark | **DONE** | All five files exist at correct sizes and were viewed on white and black; the transparent logo has a dark outline, so all five are ready. |
| Media | Screenshots and trailer | — | Needed | **NOT BUILT** | All 10 courts are dressed; still needs a two-human session and real captures. |
| Publish | Creator Portal submission | Published | Needed | **NOT BUILT** | Title, copy, tags, rating, screenshots, island code. |

## 3. Workstreams

### A. Gameplay code

| ID | Task | Depends | Acceptance | Status |
|---|---|---|---|---|
| A-01 | Compile the live Verse device | — | `Verse > Build Verse Code` returns SUCCESS with zero diagnostics | **DONE** |
| A-02 | Boot solo and enqueue | A-01 | P1 spawns, `UPTIME player=P1 event=start`, `QUEUE event=enqueue`, no Verse errors | **DONE** | 10 December build: `GetGameState` Running, P1 spawned and queued, 100% `UPTIME` at 59 s, warmup HUD viewed at 1280x720, 0 Verse errors. |
| A-03 | Two-human duel start | A-02, two accounts | Two `UPTIME` lines, `DUEL event=start`, both characters bind, 1 s countdown, course name shown | **OPEN** |
| A-04 | First-to-5 end and cap | A-03 | First to 5 ends the duel; at 3:00 the higher score wins; exact tie is a draw | **OPEN** |
| A-05 | Instant re-pair | A-03 | `DUEL event=end` to two `QUEUE event=enqueue` within 2 s; no rematch hold | **OPEN** |
| A-06 | Random free course | A-03 | Consecutive duels do not always use the same course; no busy course is reused | **OPEN** |
| A-07 | Leave and forfeit cleanup | A-03 | Leaver's opponent gets the win, course frees, no stuck queue entry | **OPEN** |
| A-08 | Warmup reserve | A-03, 12 players | At least 3 players stay in the hub from 8 players up; board has targets | **OPEN** |
| A-09 | Challenge board | A-03 | Post, accept, cancel and expire all work; HUD notice never takes input; 5 s cooldown | **OPEN** |
| A-10 | Party targeting | A-09, live party | Party-only notice reaches only the party; solo fallback is open; no silent offer | **OPEN** |
| A-11 | HUD visual review | A-02 | Status, score, course, season and rank are readable at 1080p and do not cover the crosshair | **PARTIAL** | Live 1920x1080 hub warmup HUD and court views: title, score, record, season, career, board and rank readable; no crosshair overlap. No course line, duel or result state is viewed. See [`captures/live-2026-12-10/`](../captures/live-2026-12-10/README.md). |
| A-12 | Season persistence | A-03 | A win adds 3 points and 1 win; the record survives leave and rejoin | **OPEN** |
| A-13 | Lifetime profile | A-12 | Career wins, losses, eliminations, best streak and fastest win survive sessions | **LIVE-UNVERIFIED** |
| A-14 | Eight session boards | A-13 | Top present players by points, wins, eliminations, deaths, best elimination run, fastest win, matches and draws | **LIVE-UNVERIFIED** |
| A-15 | Uptime logger at scale | A-03 | 20 min at 5/16/32 players; final or latest `UPTIME` samples meet 85/90/90% | **OPEN** |
| A-16 | Dead rematch path | — | The 15 s targeted rematch is removed from the code; the board is the rematch path; no queue hold returns | **DONE** | Removed on 10 December; `BuildAll` returned no diagnostics. |
| A-17 | Test Player limit | A-02 | Log shows `participants=4 players=1`; test plan uses two human clients | **DONE** |
| A-18 | Forfeit career loss (review F1) | A-07 | A leaver's career loss, match and duel deaths are applied on rejoin, matching the season loss | **LIVE-UNVERIFIED** |
| A-19 | Fast-rejoin result race (review F2) | A-07 | A rejoin inside the 0.2 s beat cannot clear `LastDuelId` before `FinishDuel` awards | **LIVE-UNVERIFIED** | `JoinPlayer` now waits when the duel is active or claimed; `verse-check` asserts the gate; 0 diagnostics; booted 14:57 UTC. A fast rejoin is not observed yet. |
| A-20 | Session board scope (review F3) | A-14 | POINTS and MATCHES use session totals; all eight boards use one scope | **LIVE-UNVERIFIED** |
| A-21 | Abort spawn recovery (review F4) | A-03 | `bind_timeout` and `entry_lost` verify the player is bound and queued | **LIVE-UNVERIFIED** |
| A-22 | Result text timing (review F5) | A-04 | Win/lose text clears at the 0.2 s beat, not 0.5 s later | **LIVE-UNVERIFIED** |

**A-11 evidence:** the live 1920x1080 hub warmup and court captures show the HUD in the top-left with the title, score, record, season, career, board and rank lines. It does not cover the crosshair. The warmup HUD has no course line; a course-line, duel-state and result-text review is still open. The course line has a two-human check in [`two-human-test.md` §3.1](two-human-test.md#31-hud-course-line-at-both-spawns); it is **not viewed**.

**A-18 to A-22 evidence:** all five fixes are in `verse/RapidHub.verse`. The static check passes with 38 player-state fields, and `BuildAll` returns no diagnostics. F3 also removed the unused season-profile guard, so all eight boards need only the session state. F2 waits on either `Active` or `ResultClaimed`; a finish delayed past 5 s can still reach the reset, so that narrow case remains a risk. The 10 December rebuild booted at 14:57 UTC with P1 queued and no Verse errors. The leaver, fast-rejoin, abort and result-text behavior is not observed yet; these rows stay live-unverified until a two-human run.

### B. Map and ten courses

| ID | Task | Depends | Acceptance | Status |
|---|---|---|---|---|
| B-01 | Ten courts and 32 lobby spawns | — | 10 `Spawn_A`/`Spawn_B` pairs; 8 start pads + 24 overflow pads | **DONE** |
| B-02 | Enclosed courts | B-01 | No sightline or bullet path from one court into another | **DONE** | Walls are 900 uu (9 m) tall, Z 1000–1900. A collision trace at Z 1300 and Z 1600 hit a wall between every pair of courts and from every court to the hub; every spawn line is blocked at eye height by the base centre cover. No live shot test yet. |
| B-03 | Court 01 art pass | B-01 | Court 01 has its full detail pass and reads as Rapid Classic | **DONE** | Two matching diagonal arches at -11700,15950 and -13800,11050; 72 actors; focused landmark check 2/2 passes; each spawn view has one arch; 6 detail props pass. See [`court-01-pass.md`](court-01-pass.md). |
| B-03a | Court 01 visual review | B-03 | The non-shell actors form readable cover and a clear spawn-to-spawn sightline | **DONE** | Spawn-A and spawn-B editor renders reviewed with both arches; cover and spawn line read. The live release check is B-09. |
| B-04 | Courts 02-10 art passes | B-03 | Each of the nine shells has its named theme, cover, color and landmark; no two are copies | **PARTIAL** | All 10 courts have theme props: 106 in 02-05 and 113 new in 06-10 (221 labels including two existing Pit arches). Court 08 gained a 10 December wall pipe above its spawn-B cover; its focused check passes **25 of 25**. Court 02 gained six façade windows; its focused check passes **51 of 51** with 79 actors. A 10 December detail layer adds 53 court labels and 10 hub labels: flags, dishes, pottery, sandbags, flowerbeds, potted flowers, a bench, a snow mound and campfires at open wall centres and in near-field grass; a court 01 open pot and two hub pots complete the earlier set; a later hub polish adds a low bench and a third pot. A final polish adds one near-spawn accent in courts 02-05 and 07-10. Every detail check passes in 01–10; court 06 kept its dense jungle base and its one low flowerbed now sits in the near field, visible from spawn A. Bounds checks pass; court 04's 5 uu pond plane is reported as a ground-plane exception, not cover. Spawn-A and spawn-B editor renders were viewed for all 10; all 10 sign faces were viewed in editor renders; live lighting views exist for all 10 (01/02 at 1920x1080, 03–10 at 800x450); a live sign view and a human art review are still open. A 13 December second pass adds 17 court props and 4 hub props; the live detail layer is 84 (70 court, 14 hub). See [`court-dressing.md`](court-dressing.md). |
| B-04a | Court cover pass (50 pieces, descoped) | B-04 | A 56-piece pass is planned: 20 cover, 10 signatures, 20 accents, 6 hub | **DESCOPED** | 56 pieces planned; 56-path manifest. Six hub pieces were applied and checked separately. The 50 court pieces were not: 14 court applies rolled back; 0 of 50 court pieces saved; the base 270 court props are unchanged. The base level is final; the court plan is kept for a future human placement or reduced court pass. See [`cover-variety-pass.md`](cover-variety-pass.md). |
| B-04b | Hub cover mini-pass | B-04a | Four warmup crates and two benches are in the hub and checked | **DONE** | Six actors saved 11 December 2026; hub check passes 6/6; minimum pad gap 370 for crates and 470 for benches; 0 overlaps; all 12 mesh components at 9000 after `cover-pass --fix-draw --court hub`; south-facing and top-down renders viewed. See [`cover-variety-pass.md`](cover-variety-pass.md). |
| B-05 | Four training targets | — | Four target dummies plus a movement line in the hub | **DONE** |
| B-06 | Course entrance signs | B-04 | A physical name sign at each court entrance matches `ArenaNames` | **DONE** | Ten signs read `RAPID CLASSIC`, `TILTED BLOCK`, `CONTAINER YARD`, `FROZEN POND`, `DESERT RUINS`, `JUNGLE TEMPLE`, `BUNKER`, `FOUNDRY`, `ROOFTOPS` and `THE PIT`. All 10 faces and both gold shades were viewed in 1920x1080 editor renders; the four low signs were raised to Z 1291. See [`court-signs.md`](court-signs.md). |
| B-07 | Lighting and ambience | B-04 | Each court has a distinct light palette and safe contrast; no dark spawn | **PARTIAL** | One theme-tinted point light per court placed at centre (Z 2800, 100% intensity/size, shadows off) and saved. The island **Time of Day** is fixed to **10:00 PM** (`Hour22`), saved and read back. Court 01 and court 02 spawn A were viewed live at 1920x1080 in blue night light with readable cover and no dark spawn. Courts 03–10 were viewed live at 800x450 on 10 December (both request points; both 07 requests resolved to the centre with no separate B court view). All 10 are readable with no dark spawn under the original variable skies; the fixed-night recheck covers 03/10, and both show the same 10:00 PM sky. The point tint is not isolated from the night ambient. B-07 stays partial for that reason. See [`live-lighting-review.md`](live-lighting-review.md). |
| B-08 | Occlusion and performance | B-04 | Cooked island <= 300 MiB; 32-player frame budget on the lowest target platform | **PARTIAL** | The latest publish memory is **34.3 MiB of 300 MiB (11.4%)**, result 44, within budget; the result predates the 6 hub cover, 21 detail and 14 skyline actors, and the 10:00 PM time setting is included. 270 court props (223 theme, 47 base natural) have a 9000 uu max draw distance and are saved. 87 small props (<= 200 uu) have dynamic indirect lighting off; 86 of them also drop shadows (one Blueprint resets its flag at load). The 84 detail props (70 court, 14 hub) have 9000 uu draw distance, no shadows and no dynamic indirect light; the old 270-prop counts are unchanged. A 13 December read-back found all 84 at 9000 with shadows and dynamic indirect off. Tall cover keeps both. All values read back after a level reload. Five stored 100 uu probes: the four island spots have 18 of 30,074, 4 of 1,746, 9 of 32,768 and 2 of 6,752 frames over 16.67 ms; the 26.4% sample is a lobby probe at Z 50-150, not island play. No post-cut, fight or 32-player frame run. See [`level-optimization.md`](level-optimization.md). |
| B-09 | Spawn safety | B-03 | Neither spawn is exposed to the other spawn without cover at the countdown release | **PARTIAL** | Spawn-A and spawn-B editor renders were viewed for all 10. No live countdown-release check yet. |
| B-10 | Screenshot spots | B-04 | One clean camera spot per course for the trailer and Creator Portal | **DONE** | 10 court A/B spots, four hub spots and a 20 s trailer plan in [`screenshot-spots.md`](screenshot-spots.md). Court 01 A, court 02 A and the hub warmup HUD are captured at 1920x1080; the other spots are unshot. |

Current map evidence:

| Item | Count | Note |
|---|---:|---|
| Courts | 10 | `RH_Court_01` through `RH_Court_10` |
| Court 01 actors | 72 | 50 non-shell actors, including the entrance sign, point light, two far-wall arches and six detail props; dressed |
| Challenge board | 1 | `RH_Challenge_Board` button exists in the hub |
| Court 02 actors | 79 | 51 Tilted Block props (six façade windows), one sign, one point light, eight detail props; 4 base pines/grass removed |
| Courts 03-05 actors | 46 / 44 / 48 | 18 / 17 / 20 theme props, plus one sign and one point light each; 4 base props removed each |
| Courts 06-10 actors | 52 / 48 / 53 / 53 / 52 | 23 / 20 / 24 / 23 / 24 labels (court 10 includes 2 existing arches), plus one point light each; 07-10 removed 4 forest props each |
| Warmup start pads | 8 | `RH_Warmup_Start_01` to `08` |
| Warmup overflow pads | 24 | `RH_Warmup_Overflow_01` to `24` |
| Training targets | 4 | East, West, North and South |
| Court point lights | 10 | One per court, centre, Z 2800, distinct tint; saved; all 10 viewed live; time fixed to 10:00 PM |

### C. HUD, stats and leaderboards

| ID | Task | Depends | Acceptance | Status |
|---|---|---|---|---|
| C-01 | HUD layout and readability | A-11 | No crosshair overlap; works at 16:9 and 16:10; text fits | **PARTIAL** |
| C-02 | Season line and live rank | A-12 | Season line shows W/L/D, points, matches and rank; updates after a duel | **OPEN** |
| C-03 | Career profile | A-13 | Second persistable profile; two-map limit verified in UEFN | **LIVE-UNVERIFIED** |
| C-04 | Session board view | A-14 | Top 3 present players for 8 stats; labels are P1/P2, never fake names | **LIVE-UNVERIFIED** |
| C-05 | Season reset | A-12 | Bump `Season`; old season is replaced on join; site keeps prior seasons | **LIVE-UNVERIFIED** | `EnsureSeasonProfile` replaces an old-season record on join; the server keeps prior seasons. A season bump and a leave/rejoin are not observed. |
| C-06 | Personal bests | A-12 | Fastest win, clean sweeps and best streak survive the session | **LIVE-UNVERIFIED** |
| C-07 | Season summary | C-03 | A player can see the final season rank and record after a reset | **LIVE-UNVERIFIED** | `EnsureSeasonProfile` copies an older record and its last result-time rank into the career profile before it starts the new season; the HUD shows a `LAST SEASON` line. `BuildAll` returned 0 diagnostics on 10 December. A record made before this build has no stored rank, so the line says `rank not recorded`. A season bump and a player with a prior-season record were not viewed. |
| C-08 | Accessibility | C-01 | Color is not the only score cue; text has a dark backing; no input capture | **PARTIAL** | HUD code has a 0.68 black backing, text labels for every score/status and no HUD input. 1080p, 16:10 and live controller/touch input not viewed. |

### D. Companion backend

This is the "database and backend" layer. It is outside the island. It cannot receive live results from Verse automatically. The build, tests, match-entry page, web upload, review queue, smoke run and optional bot payloads are complete; hosting is open and the bot needs a live token.

| ID | Task | Depends | Acceptance | Status |
|---|---|---|---|---|
| D-01 | Pick the stack | — | Bun + SQLite for the first deploy; one process; no paid service required | **DONE** |
| D-02 | Schema | D-01 | `seasons`, `players`, `matches`, `season_stats`, `career_stats`, `submissions`, `submission_images`; no display name required | **DONE** |
| D-03 | Read API | D-02 | `GET /api/health`, `/api/seasons`, `/api/leaderboard`, `/api/players/:key`, `/api/players/:key/card.svg`, `/api/submissions/:id` | **DONE** |
| D-04 | Result submission | D-02 | Public `POST /api/submissions` with screenshot; staff verify/reject; `POST /api/matches` with API key still validates 0-5, duplicate id, winner and draw | **DONE** |
| D-05 | Eight boards | D-03 | Four stat families (score, wins, eliminations, win streak) in season and lifetime scopes; six names sourced, two follow the pattern; formula is ours | **DONE** |
| D-06 | Web leaderboard | D-03 | Season / Lifetime switch, 8 tabs, responsive dark table, no login for viewing | **DONE** |
| D-07 | Tests | D-03, D-04 | `bun test server` passes auth, validation, duplicate, leaderboard, card, upload and review cases | **DONE** |
| D-08 | Hosting | D-07 | One cheap host, HTTPS, SQLite volume, health check, backups | **PARTIAL** | Dockerfile and the [`hosting.md`](hosting.md) runbook are ready; the image is not built here (no Docker) and there is no host or HTTPS yet. |
| D-09 | Submission path | D-04 | Public web form with screenshot; staff review; no automatic island push is claimed | **DONE** | `/submit` takes both handles, score, course, duration and screenshot. `/admin` has a pending queue with the screenshot, approve and reject. A verified result records the match and updates the card. Direct `/admin` match entry remains. |
| D-10 | Privacy and moderation | D-05 | Opaque player keys, private screenshots, removal request path, abuse limit | **DONE** | Opaque keys; screenshots are staff-only; a per-IP write limit, a 5/min upload limit, 2 MB screenshot cap and `DELETE /api/players/:key` are in place. Removal deletes the profile and stats, tombstones match rows and hides the handle on submissions; backups can retain old data until they expire. It is not a ban: a later submission with the same key creates a new profile. See [`hosting.md`](hosting.md). |

### E. Testing

| ID | Task | Depends | Acceptance | Status |
|---|---|---|---|---|
| E-01 | Static release checks | — | `bun run check` passes | **DONE** |
| E-02 | Live Verse build | — | Build SUCCESS, no diagnostics | **DONE** |
| E-03 | Solo boot | A-02 | P1 spawn, queue, uptime line, no runtime error | **DONE** |
| E-04 | Two-human duel | E-03 | SP-03 to SP-07 pass with two accounts | **OPEN** |
| E-05 | Format | E-04 | First to 5, 3:00 cap, draw, win/lose HUD | **OPEN** |
| E-06 | Re-pair | E-04 | Both re-queue within 2 s; no 15 s hold | **OPEN** |
| E-07 | Random course | E-04 | At least 6 different courses over 10 duels; no double-booking | **OPEN** |
| E-08 | Season persistence | E-04 | Win, leave, rejoin; record and rank are correct | **OPEN** |
| E-09 | Disconnect and rejoin | E-04 | No stale duel, offer, pending pair or arena reservation | **OPEN** |
| E-10 | Four-player concurrency | E-04 | Two duels at once; zero cross-court damage | **OPEN** |
| E-11 | 32-player scale | E-10 | 10 courts busy, 12 warmup, no stuck player, frame budget holds | **OPEN** |
| E-12 | 30-minute soak | E-10 | No duplicate offers, orphaned characters or queue leaks; clean log | **OPEN** |
| E-13 | Uptime | E-11 | 20 min at 5/16/32; 85/90/90% from `UPTIME` lines | **OPEN** |
| E-14 | Map and art | B-04 | 10 distinct, enclosed courses; 4 targets; screenshots from each spawn | **OPEN** |
| E-15 | Backend | D-07 | API tests pass; seed data ranks correctly on all 8 boards | **DONE** |
| E-16 | Party API | E-04 | Party-only notice works in a live/private session, or the open fallback is recorded | **OPEN** |

**Scale run sheet:** [`scale-test-runs.md`](scale-test-runs.md) covers the 5, 16
and 32-player runs, with settings, logs and pass criteria.

**E-14 evidence:** spawn-A and spawn-B editor renders for all 10 courts were viewed on 9 December 2026. Live game screenshots and a human art review are still open.

### F. Publishing

| ID | Task | Depends | Acceptance | Status |
|---|---|---|---|---|
| F-01 | Name check | — | Endless 1v1 ZB is available in Creator Portal; no Bullseye IP | **PARTIAL** | A public web check on 11 December 2026 found no other use of the exact title; Creator Portal availability is still external. |
| F-02 | Docs truth pass | — | Parity, release kit and spec no longer say 12 arenas, first-to-3 or "no persistent stats" | **DONE** |
| F-03 | Store copy and tags | F-01 | Copy from the release kit; no competitor name or "clone" | **DONE (copy)** | The release kit copy and feature bullets match the gated portal pack, including the 3-minute cap and warmup-reserve rows; no competitor name or "clone". Launch use waits on F-01 and the claim gates. |
| F-04 | Five static images | — | Correct sizes; new wordmark; reviewed on light and dark backgrounds | **DONE** | All five viewed on white and black; the transparent logo has a dark outline and is readable on both. The two art-and-logo files were regenerated without the **32 PLAYERS** and **NO QUEUE** badges on 11 December 2026; those claims remain gated by SP-11 and L-10. |
| F-05 | Screenshots and trailer | B-10, E-04 | Six real screenshots and a 20 s trailer; no fake island code | **NOT STARTED** |
| F-06 | Creator Portal fields | F-03, F-04 | Title, description, tags, input, players, links, rating complete | **PARTIAL** | The field pack in [`creator-portal.md`](creator-portal.md) has every field; portal entry and the rating label are external. |
| F-07 | Age rating and content | F-06 | Lowest rating that covers cartoon PvP; no gore, gambling or external chat | **PARTIAL** | The content declarations and IARC rating path are in [`creator-portal.md`](creator-portal.md); the portal-assigned label is external. |
| F-08 | Preview build | E-11, F-06 | Private preview passes two fresh clients in the same session | **NOT STARTED** |
| F-09 | External testers | F-08 | 3+ outside testers play 15 min and reach 6+ courses | **NOT STARTED** |
| F-10 | Launch monitoring | F-08 | Watch uptime, duel completion, crashes, likes for 24 h | **NOT STARTED** |
| F-11 | 24/8 fallback | E-11 | If 32/10 misses frame time, ship 24 players / 8 courses without a code rewrite | **DONE (plan)** | Plan documented, not applied. `MaxActiveArenas` is `@editable`; set it to 8 and island max players to 24. No code rewrite; see [`../map/README.md`](../map/README.md). The 32/10 run is still needed. |
| F-12 | Polish | — | Site is EN/PL; store copy is EN/PL; in-game HUD strings have a Polish table | **PARTIAL** | Site and copy done and tested. The Verse board titles and `no scores` are now `<localizes>` constants; `BuildAll` returned 0 diagnostics. The table now covers all 38 localizable strings, including both last-season lines; `bun tools/localization-check.js` passes. The UEFN Localization Dashboard import and a Polish HUD check remain; see [`localization.md`](localization.md). |

## 4. Test plan

### 4.1 Solo

1. Open the live project and start a session.
2. Expect `RapidHub: starting`, `10 arenas / 32 lobby spawns wired`, `rules first-to-5 cap=180.000000s ... courses=10`, `UPTIME player=P1 event=start`, `QUEUE event=enqueue`.
3. Check the HUD is readable. Check the loadout is complete. Check the training range.
4. Pass: no Verse error, P1 can move and fight, queue depth is 1, uptime samples stay near 100%.
5. Current result: **PASS for boot and queue, and the warmup HUD was viewed at 1920x1080. Court 01 and court 02 spawn views are captured; loadout, duel HUD and result text are not visually checked.**

### 4.2 Two human clients

1. Set `WarmupReserveFrom` to 8 on the device. Do not set it to 2.
2. Build and publish an unlisted or private test version. A local UEFN play-in session cannot be joined from PC2. For a private code, add PC2 to the team or playtest group.
3. Start the code on PC1, then enter the same code on PC2 with a second Epic account.
4. Confirm two `UPTIME player=P... event=start` lines, two `QUEUE event=enqueue` lines and the startup `rules ... reserve=8` line.
5. Wait for `DUEL event=start id=... arena=... p1=P... p2=P...`.
6. Confirm both characters bind, both freeze, the 1 s countdown runs, and the course name appears.
7. Play to 5 eliminations. Confirm `DUEL event=end`, the score, the win/lose HUD and `DUEL event=lobby`.
8. Confirm both `QUEUE event=enqueue` lines within 2 s of the result beat.
9. Repeat three duels. Confirm at least two different courses.
10. Pass: SP-03 to SP-07 all pass. Any failure is a release blocker.

### 4.3 32 players

1. Use 32 clients or 32 external testers. This cannot be done on one account.
2. Run 20 minutes. Expect 10 courts busy and 12 players in the warmup.
3. Check no course is double-booked, no player is stuck in stasis, and no cross-court damage occurs.
4. Capture `UPTIME` samples and final lines.
5. Pass: 90%+ active at 32, frame budget on the lowest target platform, no runtime errors.
6. Current result: **NOT RUN.**

### 4.4 Soak

1. Run 16 players for 30 minutes.
2. Watch for duplicate challenge notices, pending pairs, orphaned characters and queue leaks.
3. Check `bun run check` before and after.
4. Pass: no duplicate offers, no queue leak, clean Verse log.

### 4.5 Disconnect and rejoin

1. Start a duel. Kill one client mid-duel.
2. Confirm the opponent gets the win and the court frees.
3. Rejoin the same account. Confirm no stale duel, offer or pending pair.
4. Pass: SP-10 and the rejoin acceptance in the shipping spec.

### 4.6 Season and career persistence

1. Win a duel. Note the season wins, points, career wins, eliminations and fastest win.
2. Leave the island. Rejoin.
3. Confirm the season record, rank and career record are still correct.
4. Bump `Season` in a test build; confirm the old season record is replaced, not merged, and the career record is kept.
5. Current result: **NOT OBSERVED.**

### 4.7 Uptime

1. Measure 20 minutes at 5, 16 and 32 players.
2. Compute active share from `UPTIME` lines, not from the model.
3. Pass: 85%+ at 5, 90%+ at 16 and 32.
4. The model says 93.5% at 32/10, 91.1% worst case, 94.3% at 8 with reserve. Treat that as a prediction until measured.

### 4.8 Map and art

1. Count 10 A/B spawner pairs and 32 lobby spawns.
2. Stand at each spawn and look across the court. No sightline into another court.
3. Check each court has its named theme, cover and landmark.
4. Check 4 training targets and a movement line.
5. Capture one screenshot per course.
6. Current result: 10 pairs, 32 spawns and 4 targets **PASS**. Art passes **PARTIAL**: all 10 are dressed, bounds-checked and have spawn-A and spawn-B editor renders (court 04's pond plane is a ground-plane exception); all 10 were viewed live (01/02 at 1920x1080, 03–10 at 800x450); a live sign view and a human art review are open; all 10 sign faces were viewed in editor renders.

### 4.9 Backend

1. Run the server on `127.0.0.1`.
2. Submit a valid duel, a draw, an invalid score and a duplicate match id.
3. Check all 8 boards and a player profile.
4. Run `bun test server`.
5. Send more than `RATE_LIMIT_POST_PER_MINUTE` writes in a minute; the extra ones return `429`.
6. Pass: auth rejects bad keys, validation rejects bad scores, totals match hand calculations, and normal writes still pass.

## 5. Release blockers

1. **Two-human duel is not verified.** SP-03 to SP-07 need two accounts. This is the first blocker.
2. **Season persistence is not observed.** The record must survive a rejoin.
3. **32-player performance is not measured.** 10 courts and 32 spawns exist; the frame budget is unproven.
4. **Art and signs need a live visual review.** All 10 courts have theme props and signs; bounds checks pass, spawn-A and spawn-B editor renders were viewed and 10 point lights are placed. Courts 01/02 were viewed at 1920x1080 and 03–10 at 800x450; a live sign view and a human art review are open; all 10 sign faces were viewed in editor renders. See [`court-dressing.md`](court-dressing.md), [`court-signs.md`](court-signs.md) and [`captures/live-2026-12-10/`](../captures/live-2026-12-10/README.md).
5. **Spawn safety is not fully reviewed.** All 10 entrance signs exist and match the court names. Spawn-A and spawn-B editor renders were viewed, but no live sightline, spawn-pad or sign-face check was done by eye.
6. **Party API is unproven in a live session.** The open fallback must be verified too.
7. **The ten course names need a live visual confirmation.** All 10 have theme props and signs; the bounds checks pass and spawn-A and spawn-B editor renders were viewed. All 10 courts were viewed live; a live sign view and a human art review are not signed off by eye. All 10 sign faces were viewed in editor renders.
8. **Companion backend has no durable host.** The tests pass, and the public URL serves `/api/health`, `/submit` and a verified SVG card with a daily database copy. It runs from the dev PC behind a Cloudflare tunnel, so there is no uptime promise; a Fly account is still needed. The `/admin` review queue and match entry pass. The optional bot is built and payload-tested; it is off without a token. The island alone cannot serve global named boards.
9. **Global named board is blocked in Verse.** Decide: ship personal record + live rank, or add an external submission path. Do not fake a global board.
10. **Screenshots and trailer are not produced.** Three live court/hub captures exist; the six-shot set and trailer need the remaining courts and a two-human session.
11. **Creator Portal is not submitted.** Name, copy, tags, rating, code and media remain.
12. **The V1 documents still show the 12-arena plan.** `docs/product-spec.md`, `docs/design.md` and section B of `docs/uptime-model.md` are historical and carry banners; the shipping spec, parity and release kit are current. Keep the banners when you edit them.
13. **The five review findings are fixed in code but not observed.** F1 adds the pending career loss, F2 waits for an active or claimed finish, F3 uses session board totals, F4 retries an aborted lobby spawn and F5 clears the result text on spawn. The 10 December build compiles and booted solo on 10 December (P1 queued, 100% UPTIME at 59 s, no Verse errors). A two-human run must confirm the behavior. See [`verse-review.md`](verse-review.md).

## 6. Definition of done

The build is done when all of these are true:

- Two human clients complete three duels in one session.
- First to 5, the 3:00 cap and the draw path all work.
- Both players re-queue within 2 s of the result beat. No 15 s hold returns.
- At least 6 different courses appear over 10 duels. No court is double-booked.
- A season win adds 3 points and survives a leave and rejoin.
- 32 players run for 20 minutes at 90%+ active, with no stuck player or cross-court damage.
- Ten courses are visually distinct and enclosed. Four training targets exist and are placed safely.
- No Verse runtime errors in a 30-minute soak.
- `bun run check` passes.
- The backend ships: its tests pass, it is hosted, it serves 8 boards, and the submission path is documented as manual or bot-fed.
- Five static images, six screenshots and the trailer are in the Creator Portal.
- The release statement only claims what was observed.

## 7. Next ten actions

1. Run the two-human test and save the full `RapidHub:` log. This is the highest-value action.
2. Fix any duel, scoring or re-pair bug the log exposes.
3. Review the duel/result HUD and a course line at 1080p; check the eight boards. The warmup HUD was viewed at 1920x1080.
4. Review all signs in a live session. All 10 courts were viewed; a live sign view and spawn release are open.
5. Test the fast-rejoin, forfeit, abort and result-text fixes with two humans.
6. Host the tested Bun + SQLite backend (the Dockerfile is ready), then set the bot variables and invite the optional Discord bot.
7. Profile 32 players and prepare the 24/8 fallback.
8. Test season and career persistence across a rejoin.
9. Test the party notice in a live/private session, including the open fallback.
10. Capture screenshots and the trailer once the art review passes.

## 8. Evidence log

| Evidence | Result |
|---|---|
| Live Verse build | SUCCESS, 10 December 2026 after the dead rematch path removal; `BuildAll` returned no diagnostics; the 10 December build booted solo on 10 December: Running, P1 queued, 100% `UPTIME` at 59 s, no Verse errors |
| Runtime rules | `first-to-5 cap=180.000000s result=0.200000s relobby=0.300000s reserve=8 season=1 courses=10` |
| Play-in install service | Port 35783 is listening; the client patch finished with `NumFailedDownloads: 0` and the new client log has no `localhost:35783` errors. |
| Solo session | **10 December build:** P1 `UPTIME` start and `QUEUE` enqueue; 100% active at 59 s; `participants=1 players=1`; no Verse errors |
| Map wiring | 10 courts, 10 A/B spawner pairs, 8 start pads + 24 overflow pads = 32 lobby spawns |
| Court detail | Court 01: 72 actors; court 02: 79 (51 props, a sign and a light); courts 03-05: 46 / 44 / 48; courts 06-10: 52 / 48 / 53 / 53 / 52; 219 new theme props (221 labels), 70 detail labels and 10 point lights; 84 detail props with the hub |
| Court signs | 10 of 10 found; all 10 texts match `ArenaNames`; 01/03-05 use size 24 gold, 02/06-10 use size 21 warm gold; all view 6, border off, two-sided |
| Static closure | `court-check-all`: 10/10 courts 01-10, including the six court 02 windows; `court-check-all` also runs `detail-bounds`: 70/70 in all 10 courts, with a count guard; per-court detail checks also pass in 01-10; `sign-check`: 10 signs, correct text/settings; `level-cull --verify`: 270/270 at 9000 for `lDMaxDrawDistance` and `cachedMaxDrawDistance`, with 223/223 theme propagation flags off; separate `detail-cull`: 84/84 at 9000 in the final state |
| Live court check | `bun run court-check-all`: 9 of 9 courts (02-10) pass; court 04 reports 5 ground-plane overlaps (pond plane) |
| HUD 1080p view | 1920x1080 hub warmup capture: title, score, record, season, career, board and rank render top-left; no crosshair overlap; no course line and no duel/result state |
| HUD course line | **Not viewed.** See [`two-human-test.md` §3.1](two-human-test.md#31-hud-course-line-at-both-spawns) for the spawn A/B check. |
| Live court captures | 1920x1080 court 01 and court 02 spawn-A views, plus 800x450 views for courts 03–10 (both request points; both 07 requests resolved to the centre with no separate B court view): readable cover and HUD; no dark spawn seen. |
| Live hub HUD | 1920x1080 hub north-pad view with the warmup HUD; the board and training range are not reviewed in this frame. |
| Training range | 4 target dummies: East, West, North and South |
| Test Players | `participants=4 players=1`; not usable as `player` agents |
| Static checks | `bun run check` passes |
| Publish memory | **34.3 MiB of 300 MiB (11.4%)**, result 44, 1 sample; predates the 6 hub cover, 21 detail and 14 skyline actors; the 10:00 PM time setting is included |
| Stored frame samples | Five dead Spatial Profiler probes, each a 100 uu cell: four island spots (frame medians 8.33-9.82 ms, GPU 4.36-7.89 ms) and one lobby spot at Z 50-150. Island spots have at most 18 of 30,074 frames over 16.67 ms; the lobby spot has 26.4%. Not gameplay and not a post-cut result |
| Lifetime + 8 boards | Career and BOARD lines render in the warmup HUD; persistence and 8-board rotation not observed |
| Training targets | 4 actors: East, West, North and South |
| Court point lights | 10 placed and saved: one per court centre, Z 2800, distinct theme tints, shadows off |
| Static images | All five viewed on white and black; all five ready; logo has a dark outline |
| Backend | `bun test server` 78 pass; smoke API, upload, review, card and page 200; optional bot payload tests; live on a temporary HTTPS tunnel |
| Verse validation + cook | PASS after fixing the board read effect; session reached Running |
| Two-human duel | **Not observed** |
| Season persistence | **Not observed** |
| 32-player performance | **Not measured** |
| Portal copy and fallback | Store copy aligned with the gated portal pack; no competitor name or "clone"; `MaxActiveArenas` is `@editable`, so the 24/8 fallback is a setting change; no portal submission |
| Name web check | 11 December 2026: no public use of "Endless 1v1 ZB" found; Creator Portal availability not checked |

The next person to update this file must add the new evidence, not just change a status word.
