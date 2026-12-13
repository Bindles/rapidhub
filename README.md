![Endless 1v1 ZB key art](assets/rapidhub-thumbnail.png)

# Endless 1v1 ZB

A zero-build 1v1 practice island with **no queue screen**. You spawn into a live warmup FFA. The
island puts you into a private course for a first-to-5 duel, then puts you straight into the next
duel. Waiting is fighting.

**Status: in development.** The Verse device compiles. A solo session on the shipping 5/180 build
runs. All 10 courts are dressed and signed, and the level design is **final static (20/20)**. The
two-human duel test is not run, the 5/16/32-player runs are not run, and there is no public island
code.

The UEFN project source is in [`map/`](map/README.md). The static site is in
[`site/`](site/index.html).

## Website, devlog and map

- [`site/index.html`](site/index.html) — landing page: the loop, live solo captures, the ten-court atlas and current status.
- [`site/how-it-was-made.html`](site/how-it-was-made.html) — long build write-up: design, map, Verse and the open tests.
- [`site/blog/index.html`](site/blog/index.html) — four devlog posts: the design freeze, the warmup queue, the ten-court pass and the two-human gate.
- [`docs/level-final.md`](docs/level-final.md) — the final static level record: six decisions, the final counts and the change freeze. The site copy is [`site/level-final.html`](site/level-final.html).
- [`map/README.md`](map/README.md) — the UEFN project source and how to open it.
- [`docs/site-deploy.md`](docs/site-deploy.md) — local preview, the live site and the deploy notes.
- [`docs/cover-variety-pass.md`](docs/cover-variety-pass.md) — the split cover pass: six hub pieces applied and checked; 50 court pieces descoped.

The ten-idea design layer is closed in
[`docs/level-next-layer.md`](docs/level-next-layer.md); the final static record
and change freeze are in [`docs/level-final.md`](docs/level-final.md). The layer
adds no actor and passes no gate; the live tests are still open.

GitHub Pages is not available for this private repository on the current plan,
so the site is published on Freebuff Sites at
<https://endless-1v1-zb-py4qoc.freebuff.site> ([deploy notes](deploy/sites/README.md)).
The Pages workflow is [`.github/workflows/pages.yml`](.github/workflows/pages.yml)
and stays ready for a plan that includes Pages.

## The problem

Bullseye's *Rapid Zero Build 1v1* is capped at **2 players**. Every duel needs a fresh two-player
session, so the player cycle is `queue -> create/join -> load -> 1v1 -> leave -> queue`. A large
part of the player's time is queue time.

Endless 1v1 ZB puts **32 players in one persistent island** with **10 private courses** and a live
warmup. "Waiting for a 1v1" becomes "fighting in the warmup".

## What the build is designed to do

These are the coded rules. The two-human duel, first-to-5 end, random course and instant re-pair are
not observed yet; see [Honest scope](#honest-scope).

- **32-player design, 10 courses.** The live map has 10 course spawner pairs and 32 lobby spawns.
- **First to 5, 3:00 cap.** A win is 3 season points, a draw is 1.
- **Instant re-pair.** A 0.2 s result beat, then both players return to the warmup and re-enter the
  queue as soon as the character binds. There is no 15 s rematch hold.
- **Random course every duel.** The matcher picks a random free course index.
- **Warmup FFA.** Full loadout every life, 0.3 s re-queue, 0.5 s hub protection.
- **Challenge board.** A non-modal call-out. The board is the only input; the HUD never takes
  movement, aim or fire.
- **Season and lifetime records.** A persistable season record and a second career record
  (wins, losses, draws, points, eliminations, deaths, best streak, fastest win). The HUD shows
  both, plus a live rank among the players in the session.
- **Eight session boards.** Points, wins, eliminations, deaths, streak, fastest win, matches and
  draws rotate on the HUD. Labels are P1/P2; no fake names.
- **Four training targets.** East, West, North and South dummies in the hub.
- **Companion ranked service.** A tested Bun + SQLite service with season and lifetime stats,
  eight boards, verified player cards, a web screenshot upload at `/submit`, a review queue at
  `/admin` and a staff match-entry page. It is not a live island feed. The companion site has an
  EN/PL switch and the store copy has a Polish version; the island HUD is still English only.
- **Test Players on Start.** Debug settings on, 3 test players, random movement.

## Verified on 9–10 December 2026

| Check | Result |
|---|---|
| UEFN project source | In [`map/`](map/README.md); the live project opens on the build machine |
| Verse build | **SUCCESS**, no diagnostics on 10 December after the dead rematch path removal |
| Map wiring | 10 course pairs, 32 lobby spawns, **4 training targets** |
| Court art | **10 passes**, 219 new theme props (221 labels); bounds checks pass; court 04's 5 uu pond plane is a ground-plane exception; spawn-A and spawn-B editor renders viewed; 10 point lights placed; court 08 wall pipe added above spawn-B cover; live views for all 10 courts captured (01/02 at 1920x1080, 03–10 at 800x450); island time fixed to 10:00 PM; fixed-night check on courts 03 and 10; human art review open |
| Court performance | **270 court props** (223 theme, 47 base natural) at 9000 uu max draw distance, saved; **87 small props** have dynamic indirect lighting off and **86 of them** drop shadows; publish memory **34.3 MiB of 300 MiB (11.4%)**, result 44, the newest completed calculation; the level includes the earlier detail and polish layers and the 10:00 PM time setting; the 6 hub cover pieces, the 21 detail props added on 13 December and a 14-actor exterior skyline layer (10 court, 4 hub, draw 9000) are saved after that result, so their cook and memory are not measured; no fight or 32-player frame measurement |
| Court signs | **10 of 10** texts match the court names; all 10 faces and both gold shades viewed in 1920x1080 editor renders; live view open |
| Runtime rules | Final-build log confirms first-to-5, 180 s, 0.2 s result, 0.3 s relobby, season 1, 10 courses |
| Solo session | **10 December build:** Running; P1 spawns and queues; **100% UPTIME at 59 s**; warmup HUD viewed at 1280x720; no Verse errors |
| Companion backend | `bun test server`: **78 pass**; 8 season/lifetime boards; verified web cards; public upload + staff review; per-IP and upload limits; daily verified backup; optional Discord bot (`/stats`, `/leaderboard`, `/claim`, role grant); live on a temporary HTTPS tunnel from the dev PC |
| HUD visuals | Warmup view at **1920x1080**: top-left, no crosshair overlap. Duel and result states not viewed |
| Test Players | Spawn, but **not** in Verse `GetPlayers()` |
| Two-human duel | **Not run** |
| Season persistence | **Not observed** |

The test player result is definitive: `participants=4 players=1`. UEFN Test Players are agents, not
`player` agents, so the player-based matchmaker cannot use them. A duel test needs two human
clients, one per Epic account.

## Uptime

`bun tools/uptime-budget.js` (full session, load-in included):

| Scenario | Active |
|---|---:|
| 2-player island queue, 0.5 arrivals/min | 54.5% |
| **Endless 1v1 ZB, 32 players / 10 courses** | **93.5%** |
| Endless 1v1 ZB, worst case (every duel a stomp) | 91.1% |
| Endless 1v1 ZB, 8 players with reserve | 94.3% |
| Endless 1v1 ZB, 12 players with reserve | 93.3% |

The number is a model, not a playtest. AC-15 to AC-18 measure the in-game logger. The logger wins
if the two disagree. Full contract: [docs/shipping-spec.md](docs/shipping-spec.md).

## The leaderboard limit

The island cannot show a global named leaderboard. These are UEFN limits:

- Verse cannot read display names.
- `weak_map` is readable only for players in the session and cannot be enumerated.
- A published island has no supported public HTTP path for independent creators.
- There is no stable public player id for a companion site.

So the shipping build shows a **personal season record and live lobby rank**. A global named board
needs an external submission, the same model Bullseye uses. The companion service now ranks
submitted results with eight season/lifetime boards and verified player cards, but the island cannot
push to it automatically today. Details:
[docs/ranking.md](docs/ranking.md) and
[docs/shipping-spec.md](docs/shipping-spec.md#6-season-record-and-the-backend-limit).

## Project map

| Path | What it is |
|---|---|
| `map/Content/RapidHub.verse` | Verse device source in the UEFN project |
| `verse/RapidHub.verse` | Working copy of the same file |
| `map/` | UEFN project source: `.uefnproject`, `Content`, `Resources` |
| `site/` | Static landing page, build write-up, devlog, level board and logic board |
| `LICENSE`, `NOTICE.md` | MIT license and Epic Games trademark notice |
| `docs/shipping-spec.md` | **Authoritative shipping spec** |
| `docs/tasklist.md` | **Detailed tasklist, status and definition of done** |
| `docs/level-spec.md` | **Level design spec, 10-court status and L-01–L-18 tasks** |
| `docs/level-kanban.md` | **Level design build: 20/20 static done, 9 release gates, 1 descoped pass** |
| `docs/logic-features-kanban.md` | **Logic and features kanban: code done, live gates and backend work** |
| `docs/level-optimization.md` | **Draw-distance pass, evidence and unmeasured limits** |
| `docs/cover-variety-pass.md` | **Cover pass: 6 hub pieces applied; 50 court pieces descoped after 14 rolled-back applies** |
| `docs/level-final.md` | **Final static level record: 20/20, six decisions, final counts and change freeze** |
| `docs/level-next-layer.md` | **Ten-idea level-design layer, closed: lanes, budget, features, hub flow, night, cleanup, heatmap and high ground** |
| `docs/parallel-plan.md` | **Spec review, parallel task board and lane ownership** |
| `docs/two-human-test.md` | Two-human run sheet and `duel-log-check` usage |
| `docs/publish-unlisted.md` | Unlisted test release: private version, Creator Portal fields and join steps |
| `docs/scale-test-runs.md` | 5/16/32-player run sheet: settings, logs and pass criteria |
| `docs/verse-review.md` | Static gameplay review and the fix status for F1-F5 |
| `docs/creator-portal.md` | Paste-ready Creator Portal fields and media shot list |
| `docs/hosting.md` | Provider-agnostic backend deploy runbook |
| `docs/parity.md` | Current feature parity and the honest gaps |
| `docs/ranking.md` | **Ranked system record: 8 boards, card fields, modern web upload, confirmed vs unconfirmed Bullseye facts** |
| `docs/localization.md` | Polish site text and the in-game HUD translation table |
| `server/` | Bun + SQLite companion leaderboard, API, site and tests |
| `docs/product-spec.md` | V1 queue analysis and 12-arena plan (historical) |
| `docs/design.md` | Full design and device plan (historical where it says 12/3) |
| `docs/arena-kit.md`, `docs/hub-kit.md` | Course and hub geometry |
| `docs/release-kit.md` | Store copy, media inventory, publish checklist |
| `tools/uptime-budget.js` | Full-session uptime model |
| `tools/verse-check.js` | Static release checks |
| `tools/court-inventory.js`, `tools/sign-check.js`, `tools/capture-game.js` | Live court counts, sign options and a game-viewport capture |
| `assets/` | Five mandatory Creator Portal images |

## Build and test

1. Open `map/RapidHub.uefnproject` in UEFN.
2. Open the RapidHub map.
3. `Verse > Build Verse Code`. The last build on the build machine is **SUCCESS**.
4. Start a session. The solo player should spawn with a loadout and queue.
5. Set `WarmupReserveFrom` to 8, then publish an unlisted or private test version. A local UEFN play-in session cannot be joined from PC2. For a private code, add PC2 to the team or playtest group. For a normal island code that works with a party invite, follow [`docs/publish-unlisted.md`](docs/publish-unlisted.md).
6. Enter the same code on a **second human client**.
7. Confirm two `UPTIME player=P...` lines, the startup `rules ... reserve=8` line, a `DUEL event=start`, first to 5, and a re-pair within 2 s.

Run `bun run check` before publishing. It checks the Verse source, docs links and release assets.
Run `bun test server` for the companion backend. It starts on `127.0.0.1:8787` with an `API_KEY`; see
[`server/README.md`](server/README.md). `bun run check` does not replace the Verse compiler.

## Honest scope

- **Built:** the map source in `map/` with 10 courses and 4 targets, the Verse loop, first-to-5,
  random course, instant re-pair, warmup reserve, challenge board, season record, last-season summary,
  lifetime record, eight session boards, HUD, test player settings, and a tested companion backend.
- **Not verified:** a two-human duel; the first-to-5 end, random course and instant re-pair (coded,
  not observed with two humans); season or career persistence across sessions; the last-season
  summary after a real reset; the live rank; the eight-board rotation; live board use and
  training-range practice; 32-player frame time; the 1080p duel/result HUD; a live sign view; and a
  human art review. The 10 courts have live lighting views.
- **Not built:** an in-island global named leaderboard, a hosted backend URL, a Discord bot, 100 courses,
  weekly LTMs or an item wall. The optional court cover pass (50 pieces) is descoped; six hub cover pieces are in. The court plan is kept for a
  future human pass.
- **Not published:** the Creator Portal fields, screenshots and trailer remain.

See [docs/shipping-spec.md](docs/shipping-spec.md) for the acceptance criteria and release
blockers.

## License

Original Verse code, documentation, site and original art are MIT-licensed; see [LICENSE](LICENSE).
The UEFN map references Epic Games assets and is not affiliated with Epic; see [NOTICE.md](NOTICE.md).
