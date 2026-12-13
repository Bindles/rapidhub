# Bullseye Rapid Zero Build 1v1 - parity research

Snapshot: **9 December 2026**. Research dated 9 December; implementation update added **13 December 2026**.

> **Implementation update, 13 December 2026.** The companion service now has season and lifetime
> boards, eight boards, verified player cards and a modern web screenshot upload. It does **not**
> make the original's exact board names or score formula confirmed. See
> [`ranking.md`](ranking.md) for the implemented rules and the confirmed/unconfirmed split.
> The island itself still shows a personal record and live lobby rank; a global named board inside
> Verse remains impossible.

Scope: Bullseye's **Rapid Zero Build 1v1** (island `9672-8216-8367`), not the separate 2v2,
Realistics, Boxfights or Piece Control islands. Compared with the live Endless 1v1 ZB build in
[`shipping-spec.md`](shipping-spec.md), [`parity.md`](parity.md) and
[`../verse/RapidHub.verse`](../verse/RapidHub.verse).

Method: current Fortnite listing, Fortnite.GG, FCHQ, the Epic community channel, the Bullseye X
account, and the public update posts. Where a fact is not published, it is marked **unconfirmed**
instead of guessed. The original's exact in-game rules are not documented in any source found.

## 1. Short answer

The original is a **2-player, 100-course, zero-build practice island** with **season and lifetime
leaderboards**, **8 in-game boards**, **Discord roles and stats**, and **weekly LTM loadouts**. It
has been updated continuously since April 2024; the current listing is version 349, updated
6 December 2026.

The live clone already beats the original on the structural problem: **32 players, 10 courses,
instant re-pair, no queue screen**. It matches the zero-build 1v1 loop, but it is not yet a full
content or progression clone. The largest gaps are:

1. **Course volume and quality** - 10 shells vs 100 courses, and no confirmed piece-control or
   biome pass.
2. **Weekly LTM and item-wall content** - the original rotates loadouts and lets players choose
   items; the clone has one fixed loadout.
3. **Global season and lifetime boards** - the original has 8 boards, submitted cards, Discord
   roles and `/stats`; the clone has a personal season record and a live lobby rank.
4. **Match-rule parity is unconfirmed** - the original's win condition, course selection, respawn
   and rematch behavior are not published. The clone's first-to-5, random course and instant
   re-pair are design choices, not verified copies.

## 2. Confirmed facts about the original

| Fact | Value | Source |
|---|---|---|
| Island code | `9672-8216-8367` | [Fortnite listing](https://www.fortnite.com/@bullseye/9672-8216-8367) |
| Creator | bullseye, with @RodeyBros | Same listing |
| Mode | Zero-build 1v1 practice, solo | Same listing |
| Max players | **2** | [Fortnite.GG](https://fortnite.gg/island/9672-8216-8367), [FCHQ](https://fchq.io/map/9672-8216-8367/rapid-zero-build-1v1) |
| Map type | UEFN | Fortnite.GG, FCHQ |
| Released | 8 April 2024 | FCHQ |
| Last update | **6 December 2026, version 349** | Fortnite.GG |
| Content | **100 different courses** | Current listing |
| Course style | "Intense piece control scenarios" | Current listing |
| Loot | "Updated items"; weekly LTM loadouts | Current listing and update posts |
| Progression | **Season and lifetime leaderboards** | Current listing |
| Leaderboard system | **8 in-game boards instead of 2**, easier submissions, automatic Discord roles, instant Discord updates, `/stats`, `/leaderboard` | [Leaderboard announcement](https://communities.epicgames.com/thread/new-leaderboards/vetH), [X post](https://x.com/BullseyeFNC/status/2110803222063411672) |
| Leaderboard display | A "Season Score Leaderboard" top 10 with player names is shown in Fortnite; a Discord bot card shows stats | Announcement image in the thread above |
| Content cadence | Weekly LTMs, seasonal items, map/biome updates | Community highlights on the island page |
| Current popularity | About 88-268 active at snapshots; 285.6M minutes; 93-94% likes | Fortnite.GG, FCHQ (third-party snapshots) |

The 2024 third-party description said **"25 Realistic Scenarios"** and **"No Wait Time Between
Rounds"** ([June 2024 FCHQ archive](https://www.fortnitecreativehq.com/rapid-zero-build-1v1-%F0%9F%8E%AF)).
The current listing has grown to 100 courses and does not repeat the "no wait" line. Treat the old
line as a historical marketing claim, not a measured respawn time.

## 3. Parity matrix

Status key:

- **Live** - in the compiled clone; verified only where noted.
- **Verse-buildable** - can be built in Verse without a new backend.
- **Map/art** - needs UEFN level or asset work.
- **Backend** - needs an external service or Discord bot.
- **Impossible** - UEFN cannot do it live.
- **Unconfirmed** - the original's behavior is not published.
- **Skip** - not part of the 1v1 product, or not worth copying.

| Feature | Original | Live Endless 1v1 ZB | Status | Work needed |
|---|---|---|---|---|
| Session size | 2 players | **32 players** | **Live** | none; this is the differentiator |
| Concurrent 1v1s | 1 | **10 courses** | **Live** | none |
| Zero-build 1v1 loop | Yes | Yes | **Live** | none |
| No queue screen | Advertised as "no wait" in 2024 | Warmup FFA is the queue | **Live** | none; measure with two humans |
| Course count | **100** | **10** | **Map/art** | add 90 courses, or a modular variant plan; 10 is not parity |
| Course quality | Piece-control scenarios | 10 theme passes placed; not visually reviewed | **Map/art** | piece-control props, visual review of the ten passes |
| New biome | "Reality's Reign" POI added | None confirmed | **Map/art** | build a biome pass |
| Match win condition | **Unconfirmed** | First to 5, 3:00 cap | **Unconfirmed** | verify in-game; adjust if the original is endless or first-to-3 |
| Course selection | **Unconfirmed** | Random free course | **Unconfirmed** | verify; add a pre-duel course wall if the original lets players pick |
| Respawn | "No wait" advertised in 2024; exact behavior unconfirmed | Instant warmup respawn; 0.3 s re-queue; 1 s arena protection | **Live / unconfirmed** | verify; current is at least as fast |
| Rematch | **Unconfirmed** | Instant re-pair; no rematch hold; board challenge for directed fights | **Live / unconfirmed** | verify; current is a differentiator, not proven parity |
| Skill matching | No public evidence; likely none | None | **Likely parity** | do not add MMR; it would lengthen waits |
| Season leaderboard | Yes | Personal season record + live lobby rank + backend season board | **Partial / backend** | in-session top-10 remains open; global names need the backend |
| Lifetime leaderboard | Yes | Career record in HUD + backend lifetime board | **Backend done** | keep the two records in sync; host the service |
| 8 in-game boards | Yes | 8 session boards + 8 backend boards | **Backend done / in-game partial** | global named board inside Verse is still impossible |
| Leaderboard submission | "Easier submissions", card verification, Discord roles | Web screenshot upload, pending review, verified SVG card, optional `/claim` link and role grant | **Backend done** | Role grant needs a live token; exact original flow unconfirmed |
| Named global top 10 | Yes, in Fortnite | Backend top 50; no in-game named top 10 | **Impossible live in Verse** | the site is the global board |
| Discord `/stats` and `/leaderboard` | Yes | Optional bot reads the same database; web pages stay the main path | **Backend done** | payload tests pass; run with a live token |
| Automatic Discord roles | Yes | `/claim` links a user, verification grants the role; webhook stays optional | **Backend done** | needs guild, role and Manage Roles |
| Seasons | Season boards; seasonal items | `Season = 1`, manual reset; backend season scope | **Partial** | season reset flow, season label, archive |
| Lifetime stats | Yes | Career record in HUD + backend lifetime board | **Backend done** | persistence on the island still needs a human run |
| Weekly LTM loadouts | Yes, many | One fixed loadout | **Verse-buildable + map/art** | item wall, loadout presets, weekly rotation |
| Choose your items | Yes (Early Game LTM, 5th item) | No | **Verse-buildable + map/art** | pre-duel item wall, no input-capturing HUD |
| Loot pool updates | Seasonal | Static | **Map/art + content ops** | update item granters each season |
| Piece-control scenarios | Yes | Not confirmed | **Map/art** | dedicated props and layouts |
| Party challenge board | No public evidence; 2-player map | Party-aware + open fallback, board accept | **Live (unverified)** | test with a real party |
| Rematch button | Unconfirmed | No special hold; instant re-pair | **Live / differentiator** | none |
| Teams / 2v2 | Separate 2v2 island | No teams | **Skip for this product** | do not add; 2v2 is another island |
| Spectator | Unconfirmed | No | **Skip / unconfirmed** | not core |
| In-game cosmetics | No evidence; Discord roles only | None | **Skip** | Discord role is the reward |
| MMR / ELO / ranked | No public evidence | None | **Skip** | not in the original; hurts uptime |
| Custom UMG | No evidence | Verse canvas HUD | **Skip** | current HUD is enough |

## 4. Detailed findings

### 4.1 Session and loop

Confirmed: **2 players maximum**, one duel at a time. This is the structural queue the clone
removes. The clone's 32-player island and 10 concurrent courses are a real 16x player and 10x duel
change, not a cosmetic difference.

The clone's warmup FFA, training targets, instant re-pair and 0.3 s lobby re-queue are live in the
compiled Verse. They have not been observed with two human clients. The original's "no wait time
between rounds" claim is about its own round loop, not about queue time.

### 4.2 Courses and map

Confirmed: **100 different courses** and **intense piece control scenarios**. The current update
history also includes a new **"Reality's Reign" biome** and seasonal map updates. The original's
moat is course quality and volume, not the match rules.

The clone has **10 wired course pairs** and a compiled `ArenaNames` array of ten names. The live
map has ten shells; distinct art passes are not verified. Ten courses is a launch floor, not a 1:1
copy. The tasklist must treat course content as a separate workstream with its own cadence.

### 4.3 Match rules

**Unconfirmed.** The public listing, third-party pages, community posts and the leaderboard
announcement do not state:

- the number of eliminations needed to win a round;
- whether there is a time limit;
- whether a round ends on a score or players simply keep fighting;
- whether players choose a course or get a random one;
- the exact respawn delay;
- whether a rematch is offered.

The clone uses **first to 5, 3:00 cap, random free course, 0.2 s result beat, instant re-pair**.
These are reasonable product choices, but they must not be described as confirmed parity. The
first in-game check should record the original's win screen and course flow.

### 4.4 Leaderboards and progression

Confirmed: **season and lifetime leaderboards**, upgraded in October 2026 from 2 boards to **8
in-game leaderboards**. The announcement also confirms:

- easier submissions;
- automatic Discord roles when a player submits;
- instant leaderboard updates in Discord;
- `/stats` for player stats;
- `/leaderboard` for any board.

The announcement image shows a **Season Score Leaderboard top 10 with player names** in Fortnite,
and a **Bullseye Leaderboard Bot** card with:

- card verified;
- season placement;
- lifetime score;
- wins;
- matches;
- total eliminations;
- K/D;
- best streak;
- win assists;
- total time played.

Only **Season Score** is printed on a current in-game board. The announcement image also shows an
older "Lifetime Eliminations" board, and Bullseye's walkthrough clip on Piece Control names Season
Eliminations, Lifetime Wins and Lifetime Win Streak. Season Wins and Season Win Streak follow the
two-scope pattern but are printed nowhere found. The score formula is not published. See
[`ranking.md`](ranking.md).

How entries are submitted: the public wording is **card-based and verified**. The image says
"Card verified - stats updated" and "Recorded as [name] (kept from your earlier card)". A separate
Bullseye map says "submit your leaderboard card" for its board
([Deathrun post](https://communities.epicgames.com/thread/leaderboards/0aAC)). The exact Rapid 1v1
submission flow (Discord command, website, screenshot, or in-game card) is **unconfirmed**, but it
is external to the island.

The clone's companion service now has a **verified web card**, **season and lifetime stats**, and
**eight boards** (score, wins, eliminations and win streak, each in a season and a lifetime scope). A
submission starts pending, staff review the screenshot at `/admin`, and only a verified result
updates the boards. The service also returns a shareable SVG card and has an optional Discord
webhook. It runs on a temporary HTTPS tunnel from the dev PC, with a daily
backup.

The island still has only a **personal season record and live lobby rank**. A global named board
inside Verse remains impossible. The optional Discord bot (`/stats`, `/leaderboard`, role grants) is
built and payload-tested, but no live token ran here. Season persistence across a rejoin has not
been observed.

### 4.5 Seasons and lifetime

Confirmed: season and lifetime boards, seasonal item updates, and a new season/biome cadence. The
exact season reset date is **unconfirmed**. The clone has a `Season` constant and a manual reset
path, but no archive, no lifetime profile and no seasonal content rotation.

### 4.6 LTMs and loot

Confirmed weekly LTM history in the Rapid 1v1 channel. Examples:

- [Early Game LTM](https://communities.epicgames.com/thread/new-early-game-ltm/SRip): choose your
  shotgun and secondary instead of a random grey loadout.
- [Double Pump LTM](https://communities.epicgames.com/thread/double-pump-ltm/Kebn): Gold Super
  Shredder plus Exotic Wrecker Revolver.
- [Random Season Loot](https://communities.epicgames.com/thread/random-season-loot/w0hN): both
  players get a random chapter/season loot pool.
- [Developer Picks](https://communities.epicgames.com/thread/developer-picks-mode/hmOe): choose one
  of three mythic shotguns, or a random mythic/exotic AR/SMG.
- [Random Sniper](https://communities.epicgames.com/thread/random-sniper-ltm/ZrTd) and
  [Random Pistol](https://communities.epicgames.com/thread/random-pistol-ltm/47ay): any weapon in
  the class.
- [Guaranteed Mythic Goldfish](https://communities.epicgames.com/thread/guaranteed-mythic-goldfish/DQoX):
  Gold Pump, Blue AR and a guaranteed Mythic Goldfish.
- [Pick your 5th item](https://communities.epicgames.com/thread/pick-your-5th-item/wC76).
- [Loot pool changes](https://communities.epicgames.com/thread/new-loot-pool-changes/mU7g) and
  [Chapter 5 loot](https://communities.epicgames.com/thread/its-finally-back/Cgbv).

The clone has one fixed loadout from item granters. It has no item wall, no loadout presets, no
weekly rotation and no seasonal loot update. This is a content gap, not just a code gap: it needs
an item wall and a map flow that does not capture combat input.

### 4.7 Party, challenge and rematch

No public evidence of a party/challenge system in the original. It is a 2-player island; players
join a session and fight. The clone's **Challenge Board** (party-aware offer, open fallback, board
accept, 15 s window, 5 s cooldown) is a differentiator, not a parity item. It is compiled but not
tested with a real party.

The original's rematch behavior is **unconfirmed**. The clone has no rematch hold; both players
re-queue immediately after the 0.2 s result beat. A directed rematch uses the board. Do not claim
the original has this; it is a deliberate improvement.

### 4.8 Teams, spectator, cosmetics, skill matching

- **Teams:** the original 1v1 is 2 players. Bullseye's 2v2 is a separate island
  ([Rapid Zero Build 2v2](https://www.fortnite.com/@bullseye/9546-9918-8917)). Teams are out of
  scope for the 1v1 clone.
- **Spectator:** no public evidence. Do not build it for parity.
- **Cosmetics:** no in-game cosmetic evidence. The reward layer is Discord roles. The clone has no
  in-game cosmetics, which is consistent with the original.
- **Skill matching:** no public evidence of SBMM, MMR or ELO. The clone uses none. This is likely
  parity; confirm in-game before making a claim.

### 4.9 Recent updates

- 15 October 2026: 8 in-game leaderboards, easier submissions, automatic Discord roles, instant
  Discord updates, `/stats`, `/leaderboard`.
- About 3 months ago: new "Reality's Reign" biome and new season items.
- About 5 months ago: large Season 3 island update and new items.
- About 6-10 months ago: weekly LTMs and loot pool changes.
- 6 December 2026: version 349. The listing is still actively updated.

The clone's update cadence is not yet defined. The tasklist needs a seasonal/LTM calendar, not only
a one-time code drop.

## 5. What is unconfirmed

Do not put these in store copy or a parity claim without an in-game check:

1. Eliminations to win a round.
2. Time limit.
3. Course selection method (random, vote, picker, or fixed rotation).
4. Exact respawn delay.
5. Rematch behavior.
6. Skill matching.
7. Spectator.
8. The exact eight leaderboard categories.
9. The exact Rapid 1v1 submission flow.
10. Season reset cadence.
11. In-game cosmetic rewards.

## 6. Ranked gap list

### Must-have for a credible 1:1 clone

1. **Course library scale and quality.** 100 courses is the original's moat. Ten shells is a
   launch floor. Build ten distinct art passes first, then a modular variant roadmap toward 100.
   Owner: map/art. This cannot be closed in Verse.
2. **Weekly LTM/loadout rotation and item wall.** Confirmed original content. Build an item wall
   with 4-6 presets, a weekly rotation, and the Early Game "choose your items" flow. Owner:
   map/art + Verse. Do not use a modal that captures combat input.
3. **Season + lifetime progression and eight boards.** The backend now has lifetime stats, eight
   boards and verified cards. The island still needs an in-session eight-board view. The global
   named top 10 needs the external site; Discord roles and `/stats` still need a bot. The island
   cannot fetch them live.
4. **Match-rule parity check.** Record the original's win condition, course flow, respawn and
   rematch. Adjust the clone if the original is not first-to-5/random/instant. Owner: playtest.
5. **Piece-control and biome content.** Add piece-control props and a "Reality's Reign"-style
   biome pass to the ten launch courses. Owner: map/art.
6. **Seasonal content cadence.** Update items and at least one map area each Fortnite season, with
   a public changelog. Owner: content ops.
7. **In-game leaderboard display.** A session top-10 board is Verse-buildable. A global named board
   needs a backend or a manually updated display. Do not fake a live global feed.
8. **Leaderboard submission and Discord roles.** The web card upload, staff verification and the
   bot (`/stats`, `/leaderboard`, `/claim`, role grant) are built; the bot needs a live token, guild
   and role to run. Owner: backend.

### Strong differentiators (keep, do not trade away)

- **32 players / 10 concurrent duels** in one island. The original has 2 players and 1 duel.
- **No queue screen.** Warmup FFA is the waiting room.
- **Instant re-pair.** No result screen, no rematch hold.
- **Challenge Board.** Party-aware and open calls, accepted at the board, never a modal.
- **Personal season record + live lobby rank.** The in-island part works without names.
- **Training range.** Keeps a solo or odd lobby active.
- **Measured uptime model.** 93.5% at 32/10, 91.1% worst-case stomp; verify with the in-game
  logger before quoting it.
- **Companion backend.** Built: public site, 8 season/lifetime boards, verified web cards, handles,
  match history and an optional Discord webhook, without pretending the island can HTTP. Role grants
  and slash commands remain external.

### Skip or defer

- **Teams / 2v2.** Bullseye ships a separate 2v2 island with 75 courses. Do not bolt teams onto
  the 1v1 product.
- **Spectator.** No confirmed original feature; not core to the loop.
- **In-game cosmetics.** The original's reward layer is Discord roles. Do not add a cosmetic
  economy for parity.
- **MMR / ELO / ranked.** No public evidence in the original, and it would lengthen waits, which
  is the opposite of this product.
- **100 unique art passes at launch.** Use ten strong courses plus modular variants; a 100-course
  art pass is a multi-month map project.
- **Copying Bullseye's name, art, copy or creator identity.** Legal/IP risk; the clone must stay
  original.
- **A live global named board inside Verse.** UEFN cannot read display names or enumerate offline
  players, and independent islands have no supported public HTTP fetch. Use the backend or a
  manual display.

## 7. Tasklist seeds

These are the concrete tasks the main tasklist should carry. They are not a substitute for the
tasklist itself.

| Priority | Task | Status | Work type |
|---|---|---|---|
| P0 | Record the original's win condition, course flow, respawn and rematch | Not started | Playtest |
| P0 | Two-human duel test in the clone (pair, first to 5, re-pair) | Blocked on second client | Playtest |
| P0 | Ten distinct course art passes and piece-control props | Not started | Map/art |
| P1 | Lifetime profile (wins, losses, draws, elims, deaths, best streak, fastest win) | Not started | Verse |
| P1 | In-session 8-board view | Not started | Verse |
| P1 | Item wall + 4 weekly loadout presets | Not started | Map/art + Verse |
| P1 | Season reset + archive | Partially coded | Verse |
| P1 | Backend: players, matches, season/lifetime stats, 8 boards, submission API | **Done 13 Dec; 71 tests** | Backend |
| P1 | Discord bot: `/stats`, `/leaderboard`, role grant | **Done; payload tests, no live token** | Backend |
| P2 | Public site: season/lifetime boards, player pages | **Done in the companion service; temporary HTTPS tunnel** | Backend/frontend |
| P2 | Seasonal map/biome update and changelog | Not started | Content ops |
| P2 | Course variants toward 100 | Not started | Map/art |
| P2 | In-game session top-10 board | Not started | Verse |
| P3 | Spectator, teams, cosmetics, MMR | Skip for 1v1 | Out of scope |

## 8. Sources

Primary:

- Fortnite island listing: https://www.fortnite.com/@bullseye/9672-8216-8367
- Fortnite.GG listing (2 players, 100 courses, v349, 6 Dec 2026):
  https://fortnite.gg/island/9672-8216-8367
- FCHQ listing (2 players, 93.3% likes, release date):
  https://fchq.io/map/9672-8216-8367/rapid-zero-build-1v1
- 2024 FCHQ archive ("25 Realistic Scenarios", "No Wait Time Between Rounds"):
  https://www.fortnitecreativehq.com/rapid-zero-build-1v1-%F0%9F%8E%AF
- Leaderboard announcement (8 boards, submissions, Discord roles, `/stats`):
  https://communities.epicgames.com/thread/new-leaderboards/vetH
- Bullseye X post with the same leaderboard announcement:
  https://x.com/BullseyeFNC/status/2110803222063411672
- Bullseye community hub: https://communities.epicgames.com/community/5Uni/bullseye
- Bullseye Discord: https://discord.gg/teambullseye

Content updates:

- New biome: https://communities.epicgames.com/thread/new-biome/4rrH
- New season items: https://communities.epicgames.com/thread/new-season-items/IP0K
- Island update: https://communities.epicgames.com/thread/island-update/vu4y
- New items: https://communities.epicgames.com/thread/new-items/Jswm
- Early Game LTM: https://communities.epicgames.com/thread/new-early-game-ltm/SRip
- Double Pump LTM: https://communities.epicgames.com/thread/double-pump-ltm/Kebn
- Random Season Loot: https://communities.epicgames.com/thread/random-season-loot/w0hN
- Developer Picks: https://communities.epicgames.com/thread/developer-picks-mode/hmOe
- Random Sniper: https://communities.epicgames.com/thread/random-sniper-ltm/ZrTd
- Random Pistol: https://communities.epicgames.com/thread/random-pistol-ltm/47ay
- Mythic Goldfish: https://communities.epicgames.com/thread/guaranteed-mythic-goldfish/DQoX
- Pick your 5th item: https://communities.epicgames.com/thread/pick-your-5th-item/wC76
- Loot pool changes: https://communities.epicgames.com/thread/new-loot-pool-changes/mU7g
- Chapter 5 loot: https://communities.epicgames.com/thread/its-finally-back/Cgbv
- Deathrun card submission note: https://communities.epicgames.com/thread/leaderboards/0aAC

Separate 2v2 island (not part of this parity target):
https://www.fortnite.com/@bullseye/9546-9918-8917
