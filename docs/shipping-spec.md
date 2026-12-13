# Endless 1v1 ZB - shipping spec

Status: **gameplay build is live in UEFN and compiles on 10 December. A solo session booted the 10 December build on 10 December: Running, P1 queued, 100% UPTIME at 59 s, no Verse errors. Duel play, season/career persistence and 32-player scale are not verified with human clients.**
Owner: Boundless / RapidHub project. Last updated: 13 December 2026 (ranked service). Gameplay evidence: 10 December 2026.

This is the authoritative spec for the shipping build. It replaces the V1 queue plan in
[`product-spec.md`](product-spec.md) where the two disagree. The old document is kept for the
2-player queue analysis and the original 12-arena plan.

## 1. The product

**Endless 1v1 ZB** is a zero-build 1v1 practice island with no queue screen. You spawn into a live
warmup FFA. The island puts you into a private course for a first-to-5 duel, then puts you straight
back into the next duel. Waiting is fighting, not a lobby timer.

It copies the **loop** of Bullseye's *Rapid Zero Build 1v1*, not its name, art, copy or creator
identity. The original is a 2-player island: every duel needs a fresh two-player session, so a
large part of the player's time is spent queueing. Endless 1v1 ZB removes that structural wait.

## 2. Decisions locked

| # | Decision | Value |
|---|---|---|
| 1 | Session | One 32-player island |
| 2 | Courses | 10 enclosed courses |
| 3 | Match format | First to 5 eliminations, 3-minute cap |
| 4 | Match end | Immediate re-pair; no result screen and no 15 s rematch hold |
| 5 | Course choice | Random free course every duel |
| 6 | Warmup | Live FFA, instant respawn, full loadout every life |
| 7 | Warmup reserve | Keep 3 players in the hub from 8 players up |
| 8 | Skill matching | None |
| 9 | Stats | Persistent season wins, losses, draws, points and live lobby rank |
| 10 | Lifetime | Career wins, losses, draws, points, eliminations, deaths, best streak and fastest win |
| 11 | Session boards | Eight rotating boards for the present players |
| 12 | Companion backend | Bun + SQLite submission service; not an automatic island feed |
| 13 | Name | Endless 1v1 ZB |

## 3. The loop

```text
join -> warmup FFA (full loadout, 0.3 s re-queue after a life)
          |- two free players and a free course -> private duel
          |     first to 5 or 3:00 -> 0.2 s result beat -> warmup -> queue
          |- challenge board -> accepted challenge -> private duel
          |- otherwise keep fighting
        repeat
```

There is no waiting-room state. The warmup **is** the waiting room.

### 3.1 Duel rules

- First to **5** eliminations. The 3-minute cap decides a tie: the higher score wins, an exact tie
  is a draw.
- Any death counts for the opponent, including fall or self-damage.
- A win is **3 season points**; a draw is **1**; a loss is **0**.
- Both players are frozen at arena entry until both characters bind. The countdown is 1 s.
- Arena entry is invulnerable until the countdown releases. A mid-duel respawn gets 1 s of
  protection. A hub respawn gets 0.5 s.
- After the winning point, a 0.2 s result beat plays. Both players then spawn into the warmup and
  re-enter the queue as soon as the character binds. There is no 15 s rematch hold.
- A player who leaves mid-duel gives the opponent the win and frees the course immediately.

### 3.2 Matchmaking

```text
every 0.5 s:
  if two present players are queued, a course is free,
     and pairing would not drop the hub below the reserve:
        take the two oldest, reserve a random free course,
        teleport both, start the duel
```

- FIFO by queue order. No MMR.
- Random free course, not the lowest index.
- The reserve switches on at 8 players. Below 8, small tests can fill every course.
- A player can be queued while a challenge notice is live. Accepting at the board removes both
  from the queue.
- A rematch is not a special queue hold. Players can use the open challenge board for a directed
  rematch. If they are paired first, the next duel starts. That is the price of zero downtime.

## 4. The 10 courses

| # | Name | Layout intent |
|---:|---|---|
| 1 | Rapid Classic | Flat, six cover boxes, two pre-built ramps |
| 2 | Tilted Block | Two three-storey street facades, six windows and building signs; no enterable floors |
| 3 | Container Yard | Stacked containers, tight lanes |
| 4 | Frozen Pond | Snow-covered pond, snow ridges and pines; no ice mesh |
| 5 | Desert Ruins | Sandstone walls, broken pillars |
| 6 | Jungle Temple | Stone temple, vines and plants; no water plane |
| 7 | Bunker | Single-level cell-wall corridors and containers |
| 8 | Foundry | Shelves, floor-level catwalk plates and containers; no hazard strips |
| 9 | Rooftops | One roof deck and roof edge; antenna, AC units and signs |
| 10 | The Pit | Pit-themed standard shell with arches, columns and containers |

These are the as-built layouts. The older 12-arena brief's enterable shells, second rooftop building,
hazard strips, water plane and 30 m Pit box are accepted adaptations, not missing assets.

The live map has 10 course shells wired. The Verse `ArenaNames` array uses these names and shows the
current course on the HUD. Visual differentiation of all ten is map work, not Verse work. All ten
now have theme props; spawn-A and spawn-B editor renders were viewed, but a human art review is still open.

All 10 courts have art passes. Court 01 has its own pass; courts 02–10 add 219 new theme props (221
labels including the two existing Pit arches), listed in [`court-dressing.md`](court-dressing.md).
Bounds and spawn clearances pass for all nine dressed courts 02–10; court 04's 5 uu pond plane is a
ground-plane exception. Spawn-A and spawn-B editor renders were viewed for all 10; one point light per court was
placed for the night map. The island Time of Day is fixed to **10:00 PM**, so
the sky no longer changes between sessions. Court 01 and court 02 live 1920x1080
views were captured; courts 03–10 live views at 800x450 now exist; fixed-night
follow-up views of courts 03 and 10 are readable with no dark spawn. A live sign
view and a human art review are still open. See [`live-lighting-review.md`](live-lighting-review.md).
All 10 sign faces and both gold shades were viewed in editor renders. All 10
entrance signs match the court names in
[`court-signs.md`](court-signs.md).

## 5. HUD

The HUD is a non-modal Verse canvas. It never takes movement, aim or fire.

- Status: warmup, challenge, countdown, live score, result.
- Course name during a duel.
- Combat stats: score, duel eliminations/deaths, warmup eliminations/deaths.
- Session record: wins, losses, draws, elimination streak, best streak.
- Damage dealt and taken.
- Season record: season number, wins, losses, draws, points, live rank among the players in this session.
- Career record: wins, losses, draws, eliminations, deaths, best streak and fastest win.
- Eight rotating boards: points, wins, eliminations, deaths, best elimination run, fastest win, matches and draws.
- Personal bests when a fastest win exists.

## 6. Season record and the backend limit

### 6.1 What ships now

The island stores a persistable `weak_map(player, season_profile)` with season, wins, losses, draws,
points and matches. It also stores a second persistable `weak_map(player, career_profile)` with
career wins, losses, draws, points, matches, eliminations, deaths, best streak and fastest win. Both
survive sessions for each player, per island. The HUD shows the season record, career record, the live
rank and eight rotating session boards.

This is a real season and lifetime record. It is not a global named leaderboard.

The companion service in [`../server/`](../server/README.md) stores submitted results in SQLite and
serves eight boards with a Season / Lifetime switch, verified player cards, a web screenshot upload
at `/submit` and a staff review queue at `/admin`. A player can upload a result; staff approve it;
the card and boards update. A moderator or bot can still post a match directly. The island cannot
push automatically. Only Season Score is confirmed on the current 1v1 board; the other names and the
score formula remain unconfirmed. See [`ranking.md`](ranking.md).

### 6.2 Why a global named board is not in this build

These are UEFN limits, not missing work:

1. **No display names.** Verse cannot read a player's display name. A board of other players would
   show `P1`, `P2`, not names.
2. **`weak_map` cannot be enumerated.** It is readable only while that player is in the session,
   has no length, and cannot be iterated. There is no way to rank players who are offline.
3. **No public HTTP from an island.** Verse has no supported, generally available
   `fetch`/HTTP API for independent creators. The experimental `external{}` path is
   domain-whitelisted and not proven for this use. Do not put the shipping loop on it.
4. **No stable public player id in Verse.** A companion site cannot map a displayed code to an
   account without a trusted submission step.

So the honest product is: **personal season record + live lobby rank in-game**. A global named
season board needs an external submission, the same model Bullseye uses. The companion backend now
holds and ranks submitted results with verified web cards, but the island cannot push to it
automatically today.

If Epic grants Web API access, the next step is a signed `POST /v1/duel` from the island with a
season id, two opaque player ids and the score. Until then, do not promise live global rankings.

## 7. Test players: verified limit

UEFN **Test Players on Start** is enabled in the live map: 3 players, random movement, debug
settings on. They do spawn. The client log shows three test player states.

They are **not** `player` agents in Verse:

```text
RapidHub: participants=4 players=1
```

`GetParticipants()` returns 4 agents. `GetPlayers()` returns only the human. A `player[agent]` cast
fails for all three test players. The player-based spawner, HUD, scoring and matchmaker therefore
cannot use them.

This is the known risk from the UEFN forum: Test Players behave as idle players in the world but do
not enter the Verse player list. Do not design a test plan around them.

**To verify a duel, use two human clients.** One PC can run one Fortnite client per Epic account. Use a second account or a second machine. Use an unlisted or private island code; a local UEFN play-in session cannot be joined from PC2, and a private code needs PC2 in the team or playtest group. Keep `WarmupReserveFrom` at 8; at two players the reserve is off. The session must show two `UPTIME player=P...` lines and a `DUEL event=start` line.

## 8. What is verified

| Check | Result |
|---|---|
| Live project opens at `C:\Project\uefn\fortnite\RapidHub` | Yes |
| Live map has 10 course spawner pairs and 32 lobby spawns | Yes, runtime log |
| Verse build | **SUCCESS**, 10 December 2026 after the dead 15 s rematch path removal; no diagnostics |
| Runtime rules | Final-build log: `first-to-5 cap=180.000000s result=0.200000s relobby=0.300000s reserve=8 season=1 courses=10` |
| Island settings debug + 3 test players | Set and saved |
| Solo session starts | **10 December build:** `GetGameState` Running; P1 queued; 100% `UPTIME` at 59 s; no Verse errors |
| Player spawn, loadout, HUD, queue | **10 December build:** P1 spawns and queues; runtime config matches. 100% `UPTIME` at 59 s; no Verse errors. Warmup HUD viewed at 1280x720; court 01 and court 02 live views captured; duel HUD not viewed |
| Lifetime and 8 boards | Career and BOARD lines render in the warmup HUD; persistence and 8-board rotation not viewed |
| Court art | 10 passes (court 01 own pass; 219 new theme props in 02–10, 221 labels); bounds checks pass; court 04's 5 uu pond plane is a ground-plane exception; spawn-A and spawn-B editor renders viewed; 10 point lights placed; all 10 courts live views captured (01/02 at 1920x1080, 03–10 at 800x450); human review open |
| Court signs | 10 of 10 texts match the names; all 10 faces and both gold shades viewed in 1920x1080 editor renders; live view open |
| Publish memory | **34.3 MiB of 300 MiB (11.4%)**, result 44, 2026-12-10T20:39:52Z; within budget. The result predates the 6 hub cover, 21 detail and 14 skyline actors. The current level has the 84 detail props, the hub polish and the 10:00 PM time setting |
| Training targets | **4** actors: East, West, North and South |
| Companion backend | **78 tests pass** (incl. per-IP `429` burst, upload limit, player removal, season/lifetime boards, SVG cards, verified web submissions, review queue, backups and the optional Discord bot payloads); smoke API, `/submit` and a verified card 200 on the public URL; temporary HTTPS tunnel from the dev PC |
| Language | Site and store copy: English + Polish. In-game HUD: English until the localization table is loaded |
| Test Players in Verse | **No** (participants 4, players 1) |
| Two-human duel | **Not run** |
| First-to-5 end, random course, instant re-pair | **Not observed** |
| Season persistence across sessions | **Not observed** |
| 32-player performance | **Not run**; five stored 100 uu probes (four island, one lobby). The island spots have at most 18 of 30,074 frames over 16.67 ms; the 26.4% sample is a lobby probe at Z 50-150 |

The gameplay code compiles. It is not correct to call the duel loop playable until a second human
client completes a duel.

## 9. Acceptance criteria for this iteration

| ID | Criterion | Pass condition |
|---|---|---|
| SP-01 | Build | `Verse > Build Verse Code` returns SUCCESS |
| SP-02 | Solo | One human spawns, gets a loadout, sees the HUD, queues, no Verse errors |
| SP-03 | Two humans | Two clients enter the same session and both get `UPTIME` lines |
| SP-04 | Duel start | Both are paired within 1 s, both bind, 1 s countdown, course name is shown |
| SP-05 | Duel end | First to 5 ends the duel; 3:00 cap resolves a tie correctly |
| SP-06 | Re-pair | Both return to the warmup and are paired again within 2 s; no 15 s hold |
| SP-07 | Random course | Consecutive duels do not always use the same course |
| SP-08 | Season | A win adds 3 points and a win to the season record; the record survives a rejoin |
| SP-09 | Rank | The HUD rank matches the points of the players in the session |
| SP-10 | Leave | A leaver's opponent gets the win and the course frees |
| SP-11 | 32 players | 10 courses busy, 12 in the warmup, no course double-booked |
| SP-12 | Uptime | `UPTIME` samples show at least 85% active at 5+ and 90% at 16/32 |
| SP-13 | Career | A win updates career wins, eliminations and fastest win; the record survives a rejoin |
| SP-14 | Boards | The eight HUD boards rotate, rank present players and use P1/P2 labels |
| SP-15 | Backend | `bun test server` passes; a submitted match ranks correctly on all eight boards |

SP-01, SP-02, the runtime rules, the participant limit, the four targets, the court placement checks and the backend tests are verified. A warmup HUD capture was viewed at 1920x1080; all 10 courts were viewed live (01/02 at 1920x1080, 03–10 at 800x450). The duel HUD was not viewed. SP-13 to SP-15 are code/test verified but not viewed in the game. The duel rows need a second client. After that gate, run 5, 16 and 32 players with
[`scale-test-runs.md`](scale-test-runs.md).

## 10. Release blockers

1. **Two-human duel test.** No substitute. Run SP-03 to SP-07.
2. **Art and sign live review.** All 10 courts are dressed and all 10 signs
   match the names. Spawn-A and spawn-B editor renders were viewed and one point light per
   court was placed and saved. All 10 courts were viewed live (01/02 at 1920x1080,
   03–10 at 800x450); a live sign view and a human art review are still open; all 10
   sign faces were viewed in editor renders.
3. **Season and career persistence test.** Join, win, leave, rejoin, confirm both records.
4. **32-player performance.** Frame time and memory on the lowest supported platform.
5. **Backend host and public URL.** The service is tested and has a modern `/submit` upload, staff review at `/admin`, verified cards and an optional Discord bot (`/stats`, `/leaderboard`, `/claim`, role grant; payload tests only); it runs on a temporary HTTPS tunnel from the dev PC. A durable host and a live bot token are still open.
6. **Creator Portal media.** Screenshots, trailer, title, description, tags.
7. **Global leaderboard decision.** Ship the personal record, live rank and submitted backend; do not
   claim a live global feed. Do not ship a fake global board.

## 11. What this beats, honestly

| Claim | Status |
|---|---|
| No queue screen | **Yes**, the warmup is live |
| 10 concurrent 1v1 courses | **Yes**, 10 arenas in the live map |
| First to 5 / 3 min | **Yes**, code and defaults |
| Instant re-pair | **Coded**, not observed with two humans |
| Personal season record | **Coded**, persistence not observed |
| Lifetime record and 8 session boards | **Coded**; career and BOARD lines render in the warmup HUD; persistence and rotation not viewed |
| Companion season/lifetime site | **Built and tested**, with verified web cards; live on a temporary HTTPS tunnel |
| 100 courses | **No**, 10 at launch |
| Global named leaderboard | **No**, UEFN limits; personal record + live rank instead |
| 32-player scale | **Designed**, not profiled |

Do not use "everything Bullseye has" in store copy. Use the claims that are verified.
