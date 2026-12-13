# Feature parity with Rapid Zero Build 1v1

Live build snapshot: **9 December 2026**. This page now describes the compiled build, not the old V1 plan.
Research sources and unconfirmed facts: [`parity-research.md`](parity-research.md). Ranked-system record:
[`ranking.md`](ranking.md). Shipping contract: [`shipping-spec.md`](shipping-spec.md). Work
remaining: [`tasklist.md`](tasklist.md).

## The original, confirmed

| Feature | Original | Notes |
|---|---|---|
| Session size | **2 players** | The structural queue this project removes |
| Content | **100 courses** | The real content moat |
| Mode | Zero build, seasonal loot and weekly LTMs | Current listing, v349 on 6 Dec 2026 |
| Leaderboards | **Season + lifetime**, 8 in-game boards | Entries are submitted; Discord roles and `/stats` |
| Skill matching | **None** | No public ELO, MMR or placements |
| Cosmetics | None in-game | Discord community roles |

The original's exact win condition, time limit, course selection, respawn delay and rematch behavior are
**not published**. Do not claim those are copied 1:1 without an in-game check.

## Live Endless 1v1 ZB

| Feature | Original | Live build | Status |
|---|---|---|---|
| Players per island | 2 | **32** | Live; 32-player run not measured |
| Concurrent duels | 1 | **10 courses** | Live; no multi-duel run yet |
| Queue screen | Required by 2-player sessions | **None**; warmup FFA is the queue | Solo queue verified; duel not |
| Match format | Unconfirmed | First to 5, 3:00 cap, draw at an exact tie | Code and defaults; not observed |
| Instant re-pair | Unconfirmed | 0.2 s result beat, then both re-queue | Code path; not observed |
| Course choice | Unconfirmed | Random free course | Code path; not observed |
| Respawn | Unconfirmed | Full loadout, 0.3 s hub re-queue, 1 s arena protection | Code path; not observed |
| Challenge board | No public evidence | Party-aware or open offer, 15 s, 5 s cooldown | Code compiled; not tested live |
| Season record | Season board | Per-player season wins, losses, draws, points, matches | Code; season line renders in the warmup HUD; persistence not observed |
| Lifetime record | Lifetime board | Career wins, losses, draws, points, eliminations, deaths, best streak, fastest win | Code; career line renders in the warmup HUD; persistence not observed |
| Session boards | 8 in-game boards | 8 rotating boards: points, wins, elims, deaths, best elim run, fastest, matches, draws | Code; BOARD line renders in the warmup HUD; rotation not viewed |
| Live rank | Season board | Rank among present players | Code; warmup HUD shows `Rank 1/1`; update not viewed |
| Streaks, best streak, fastest win, clean sweeps | Published stats | Session record and HUD | Code; not viewed |
| Combat stats | Session HUD | Duel/warmup elims and deaths, damage dealt/taken | Code; not viewed |
| Training range | Practice map | **4 targets** and a movement line | 4 target actors verified in the map |
| Course count | **100** | **10** | 10 courses; all 10 have a theme pass and a sign |
| Distinct course art | 100 themed courses | 10 named layouts | **Partial**; 10 theme passes placed and bounds-checked (court 04's pond plane is a ground exception), not viewed |
| Weekly LTMs and item wall | Yes | Fixed loadout | **Not built**; later content layer |
| Global named top 10 | Yes, submitted | Personal record + live lobby rank; backend top 50 | **Blocked in Verse**; the companion site is the global board |
| Season/lifetime site | Discord bot and cards | Bun + SQLite service with 8 boards, verified cards, a web upload and an optional bot | **Built, tested; temporary HTTPS tunnel** |
| Card upload | Submitted card, verified | Web screenshot at `/submit`, pending, staff review, verified SVG card | **Built**; no Discord screenshot needed |
| Discord `/stats`, `/leaderboard`, role grant | Yes | Optional bot: `/stats`, `/leaderboard`, `/claim`, role on verify | **Built, payload-tested**; no live token |
| Skill matching / MMR | None | None | Parity; no queue inflation |
| Teams, spectator, cosmetics | Separate 2v2; no public spectator | Not built | Out of scope for this 1v1 product |

## What is stronger than the original

- **32 players and 10 concurrent duels** in one persistent island, instead of 2 players and 1 duel.
- **No queue screen.** The warmup is live FFA, not a lobby timer.
- **Instant re-pair.** No result screen and no 15 s rematch hold.
- **Challenge Board.** A directed fight without a modal that captures input.
- **Personal season and lifetime records** that survive sessions.
- **Eight rotating session boards.** No display names; labels are `P1`, `P2` and so on.
- **Companion backend** with season and career stats, eight boards, verified web cards and a
  modern screenshot upload with staff review. The island cannot push to it automatically; a player
  or moderator submits a result.

## What is still missing for a full 1:1 clone

1. **Course volume and quality.** 100 courses is the original's moat. Ten courses is a launch floor; all 10 have theme passes, but the art is not visually reviewed.
2. **Weekly LTMs, item wall and seasonal loot.** The live loadout is fixed.
3. **Global named boards, Discord roles and `/stats`.** The backend has the data model, the web
   upload, the player cards and the optional bot; the public site runs on a temporary HTTPS tunnel from the dev PC, and the bot payloads are tested without a live token. Only Season Score is confirmed on the current 1v1 board; the other names and the score formula remain unconfirmed.
4. **Match-rule check against the original.** The win condition, time limit, course flow, respawn and
   rematch are unconfirmed.
5. **Two-human, 32-player and season-persistence tests.** These are release blockers, not code gaps.

## Uptime

| Scenario | Active |
|---|---:|
| 2-player island queue, 0.5 arrivals/min | 54.5% |
| **32 players / 10 courses** | **93.5%** |
| Worst case (every duel a stomp) | 91.1% |
| 8 players with reserve | 94.3% |

`bun tools/uptime-budget.js` is a model. The in-game `UPTIME` logger is the evidence. Full method:
[`uptime-model.md`](uptime-model.md).

## Hard UEFN limits

- Verse cannot read player display names.
- A `weak_map` is readable only for present players and cannot be enumerated.
- There is no supported public HTTP path from an independent island.
- There is no stable public player id for a companion site.

So the island ships a **personal season record, career record and live lobby rank**, not a fake global
named board. The backend ranks submitted results and is honest about the submission step. See
[`../server/README.md`](../server/README.md).

## Bottom line

The live build beats the original on **uptime, concurrency and instant re-pair**. It matches the
zero-build 1v1 loop and adds season/lifetime records and a backend. It does **not** match the original's
100-course library or weekly content cadence yet, and the duel loop still needs two human clients.
