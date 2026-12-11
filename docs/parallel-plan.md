# Parallel delivery plan — Endless 1v1 ZB

Status: 9 December 2026. This is the original delivery plan, not the current
status source; [`tasklist.md`](tasklist.md) and [`spec-task-board.md`](spec-task-board.md)
are canonical. Reviewed against [`shipping-spec.md`](shipping-spec.md).
Purpose: cut the open release work into small tasks, run independent lanes at the
same time, and keep one owner per file.

## 1. Spec review

The contract is sound: 32 players, 10 courses, first to 5 / 3:00, instant
re-pair, live warmup, season and career records, eight session boards. The
acceptance criteria SP-01 to SP-15 are testable. The honesty rule is correct: no
global named board until an external submission path exists.

### 1.1 Claims that do not match the evidence

| # | Where | Wrong claim | Truth | Fix |
|---:|---|---|---|---|
| 1 | `README.md` "Not built" | "six distinct course art passes (courts 01 and 03-05 are dressed)" | Five passes remain (06-10). Courts 01-05 are dressed. | Rewrite the line. |
| 2 | `tasklist.md` blocker 7 | "Five course names claim art that is not there", then names four courts that now have props | The five shells are 06-10. The four named courts have props. | Name 06-10 and say which names are still unearned. |
| 3 | `release-kit.md` name check | "RapidHub is the working and submission name" | The product title is **Endless 1v1 ZB**. RapidHub is the internal project. | Use one public title. Keep RapidHub internal only. |
| 4 | `shipping-spec.md` §8 build row | "after the two practice targets were saved" | The map has **four** targets: East, West, North, South. | Say four. |
| 5 | `shipping-spec.md` §10 blocker 5 | Backend "has no bot/form" | The tested `/admin` match-entry form exists; only a bot is missing. | Say "no bot; manual `/admin` form exists". |
| 6 | `tasklist.md` F-02 | Docs truth pass marked **DONE** | `README.md` still had finding 1. | Fixed in this pass; F-02 stays DONE. |
| 7 | `README.md`, spec, tasklist | "28 tests" hard-coded | New backend tests will change the count. | Report the live count at release, not a frozen number. |
| 8 | `tasklist.md` feature matrix vs F-04 | Feature matrix called the five images **LIVE-VERIFIED**; F-04 called them **PARTIAL** | Production is verified; review is not. Three wordmark images were viewed; two art-only images were not. | Feature matrix now **PARTIAL**, with the split stated. |

These eight were the state at review. All are fixed in the working tree; the
quoted text is kept only as the review record.

### 1.2 Environment blockers (checked now)

| Blocker | Evidence | Effect |
|---|---|---|
| UEFN editor (resolved) | MCP at `127.0.0.1:8000/mcp` responded; 10 courts and 10 signs are live | Courts 06–10 and signs are done. Lighting, HUD review and art review remain. |
| Second Epic account/client | Not available in this workspace | SP-03 to SP-10, season persistence and 32-player scale cannot run. |
| Host credentials | No provider account or domain in the project | D-08 hosting cannot deploy. |
| Creator Portal login | External | F-01, F-06 to F-10 cannot be submitted. |

The editor is one shared resource. Do not run five court writers at once. Run
two at most; each call retries on "running a slow task".

## 2. Task board

Each task is small enough to finish and check in one pass. Status words match
[`tasklist.md`](tasklist.md) §0.

### Lane T — truth (docs only)

| ID | Task | Size | Check | Status |
|---|---|---|---|---|
| T-01 | Fix the README art-pass line | S | Says five remain, 06-10 | DONE |
| T-02 | Fix tasklist blocker 7 | S | Names 06-10, not four dressed courts | DONE |
| T-03 | Fix the public title in the release kit | S | One title: Endless 1v1 ZB | DONE |
| T-04 | Fix "two practice targets" in the spec | S | Says four | DONE |
| T-05 | Fix backend blocker wording | S | Names the `/admin` form | DONE |
| T-06 | Align the image status | S | Feature matrix and F-04 agree on PARTIAL | DONE |
| T-07 | Claim sweep | S | No "six", "01 and 03-05", "two targets", "no form" | DONE |

### Lane B — backend privacy (D-10)

| ID | Task | Size | Check | Status |
|---|---|---|---|---|
| B-01 | Add an admin removal request path | M | Auth required; player stats removed; matches kept as an audit trail with opaque tombstones | DONE |
| B-02 | Test removal | S | 401 without key, 404 for unknown key, 200 with counts, stats gone, other player unchanged | DONE |
| B-03 | Document removal and backup | S | `server/README.md` has the route, request example and restore rule | DONE |
| B-04 | Host runbook | S | Host, volume, TLS, health check, backup, key rotation | DONE |

### Lane V — verification kit

| ID | Task | Size | Check | Status |
|---|---|---|---|---|
| V-01 | Duel log checker | M | No false PASS: impossible scores fail, missing timing is SKIP, PARTIAL is explicit | DONE |
| V-02 | Self-test fixtures | S | Nine cases: good, missing re-queue, no timestamps, no live line, 0-0, 5-5, early 4-3, cap 4-3, 5-5 draw | DONE |
| V-03 | Two-human run sheet | S | Exact join, fight, leave and capture steps | DONE |
| V-04 | Verse logic review | M | Findings cite line numbers; no code edits; fixes are A-18 to A-22 | DONE |

### Lane R — release pack

| ID | Task | Size | Check | Status |
|---|---|---|---|---|
| R-01 | Creator Portal field pack | M | Title, copy EN/PL, tags, players, input, links, rating | DONE |
| R-02 | Screenshot shot list | S | Six shots with court, spawn and camera note | DONE |
| R-03 | Trailer sheet | S | 20 s beats and capture notes | DONE |
| R-04 | Name and IP check | S | No competitor name; title availability flagged external | DONE |

### Lane P — Polish

| ID | Task | Size | Check | Status |
|---|---|---|---|---|
| P-01 | Translate the eight board titles | S | POINTS/WINS/ELIMS/DEATHS/ELIM RUN/FASTEST/MATCHES/DRAWS | DONE |
| P-02 | UEFN-ready string table | M | CSV: English, Polish, placeholders exact | DONE |
| P-03 | Placeholder check | S | Every `{...}` pair survives; no missing row | DONE |

### Lane E — editor (UEFN open on 9 December 2026)

| ID | Task | Size | Depends | Status |
|---|---|---|---|---|
| E-00 | Open UEFN, confirm MCP at `127.0.0.1:8000/mcp` | S | — | DONE |
| E-01 | Court 06 Jungle Temple, 17 new props | L | E-00 | DONE |
| E-02 | Court 07 Bunker, 14 new props | L | E-00 | DONE |
| E-03 | Court 09 Rooftops, 17 new props | L | E-00 | DONE |
| E-04 | Court 08 Foundry, 14 new props | L | E-00 | DONE |
| E-05 | Court 10 The Pit, 16 new props | L | E-00 | DONE |
| E-06 | Signs for 02 and 06–10 | M | E-01..E-05 | DONE (10/10 live) |
| E-07 | Lighting palette per court (B-07) | M | E-01..E-05 | PARTIAL (10 point lights placed; per-court tints set; all 10 viewed live; time fixed to 10:00 PM; point tint not isolated) |
| E-08 | Screenshot spot per court (B-10) | S | E-01..E-05 | DONE (plan; court 01, court 02 and hub HUD captured) |
| E-09 | Final Verse build and solo session | S | E-00 | DONE (Running, 100% UPTIME, no filtered errors) |

### Lane H — human tests (blocked)

| ID | Task | Size | Depends | Status |
|---|---|---|---|---|
| H-01 | Two clients, three duels, save log | M | second account | BLOCKED |
| H-02 | Season and career rejoin | S | H-01 | BLOCKED |
| H-03 | Leave, forfeit, course free | S | H-01 | BLOCKED |
| H-04 | 4-player and 32-player runs | L | H-01, 32 clients | BLOCKED |

## 3. Execution waves

| Wave | Lanes | Runs now | Gate |
|---|---|---|---|
| 1 | T, B, V, R, P | **Ran 9 December: all five lanes returned** | Each delivered; the five Verse findings are A-18 to A-22 |
| 2 | T | **Ran:** test count moved 28 to 35 | `bun run check` passes |
| 3 | E | When UEFN is open, two courts at a time | `court-check.js` per court; human art review |
| 4 | H | When a second account is ready | `duel-log-check` on the saved log |

Wave 1 produced five new gameplay follow-ups. They are A-18 to A-22 in
[`tasklist.md`](tasklist.md): F1 and F2 are high, F3 to F5 are medium or low. They
need a UEFN compile, so they wait for the editor lane.

## 4. Lane ownership (no shared writes)

| Lane | Owner | Files |
|---|---|---|
| Plan + lane T | main | `docs/parallel-plan.md`, `README.md`, `docs/tasklist.md`, `docs/shipping-spec.md` |
| B | backend agent | `server/src/**`, `server/test/**`, `server/README.md`, `docs/hosting.md` (new) |
| V | verification agent | `tools/duel-log-check.js` (new), `docs/two-human-test.md` (new), `docs/verse-review.md` (new) |
| R | release agent | `docs/creator-portal.md` (new) |
| P | Polish agent | `docs/localization.md`, `docs/localization-pl.csv` (new) |
| E | editor agent(s) | live UEFN only, then `docs/court-dressing.md`, `docs/court-signs.md` |

## 5. Definition of done for wave 1

- Every lane check passes.
- `bun run check` passes after the doc fixes.
- No doc claims six open art passes, two targets, or a missing admin form.
- The backend can remove a player on request and keeps the match audit trail.
- A saved two-human log can be checked with one command.
- The Creator Portal pack is complete enough to paste.
- The Polish table covers every HUD string and block title.

Blocked work is listed, not hidden.

## 6. Audit follow-up (9 December)

The independent audit found these gaps and this pass fixed them:

- The first `duel-log-check` could pass impossible results. It now fails 0-0 and
  5-5 wins, a 4-3 win before the cap and a 5-5 draw; missing `at=` values make
  SP-06 SKIP; SP-04 needs a live 1 s countdown or is PARTIAL; SP-10 is PARTIAL
  when arena reuse cannot prove the free course. Nine self-test cases cover it.
- The task board above is current. Every wave-1 task is DONE except the five
  Verse findings A-18 to A-22.
- The two 70-prop claims are corrected: court 01 has its own pass; courts 02-05
  add 70 theme props.
- Removal is documented as a deletion, not a ban. A later submission with the
  same key creates a new profile.
- The SQLite backup fallback fails closed instead of copying only the main file.

Open release work is the editor lane and the human lane. No code fix replaces
them.
