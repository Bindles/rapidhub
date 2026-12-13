# Logic & features kanban — Endless 1v1 ZB

Status: **status view, 11 December 2026.** This board is not new test evidence.
It maps the gameplay-logic and companion-feature work in
[`shipping-spec.md`](shipping-spec.md), [`tasklist.md`](tasklist.md) and
[`spec-task-board.md`](spec-task-board.md). The visual copy is
[`../site/logic-board.html`](../site/logic-board.html).

The board has **17 cards**: 1 in progress, 1 ready, 2 in review, 5 blocked and
8 done. Two items are **not planned** for this release.

## 1. How to read this

| Column | Meaning |
|---|---|
| **In Progress** | Work is active now. |
| **Ready** | The work can start with the current code and tools. A missing external service or client is named. |
| **Review** | The work exists. A live look or a second client is still open. |
| **Blocked** | A named dependency is missing: a second human, 32 clients, a host, or a portal action. |
| **Done** | The code, static check or document is complete and checked. It is not a live-duel or scale claim. |

A card marked **coded, not live-verified** has source and static checks, but the
player behaviour is not observed. Do not move it to Done on a build alone.

## 2. In Progress (1)

| ID | Card | Evidence | Next |
|---|---|---|---|
| F-12 | **HUD Polish** | The Verse board titles and the `no scores` line are now `<localizes>` constants; `BuildAll` returned 0 diagnostics. The table now covers all 38 localizable strings, including both last-season lines; `bun tools/localization-check.js` passes. The UEFN Localization Dashboard import and a Polish HUD check are open. | Import [`localization-pl.csv`](localization-pl.csv), then check win, loss and draw text on a Polish client. See [`localization.md`](localization.md). |

## 3. Ready (1)

| ID | Card | Evidence | Next |
|---|---|---|---|
| D-08 | **Host the tested backend** | The Bun + SQLite service passes **71 tests, 451 expectations**. It has 8 season/lifetime boards, verified web cards, a public `/submit` upload, a staff review queue and an optional Discord bot. It runs on a temporary HTTPS tunnel from the dev PC with a local database and a daily backup. `server/fly.toml`, the deploy workflow and [`hosting.md`](hosting.md) are ready for a durable host, which still needs a Fly account. | Create the Fly app and volume, set `API_KEY`, `FLY_API_TOKEN` and the optional `DISCORD_*` variables, then run the deploy workflow. See [`hosting.md`](hosting.md). |

## 4. Review (2)

| ID | Card | Evidence | Next |
|---|---|---|---|
| SP-02 | **Solo boot and HUD** | P1 spawned and queued; the session reached **100% UPTIME at 59 s**; no Verse errors; the warmup HUD was viewed at 1920×1080. | View the loadout, course line and duel/result HUD. Those need a second client. |
| A-11 | **Course, duel and result HUD** | The warmup HUD is readable. The course line, live score and win/loss/draw text are not viewed. | Capture them in a two-human session. Do not substitute an editor render. |

## 5. Blocked (5)

| ID | Card | Evidence | Blocker |
|---|---|---|---|
| A-03 | **Two-human duel start** | Pairing, the 1 s countdown and the arena bind are coded. No two-human `DUEL event=start` line exists. | Needs a second Epic account and client. Run [`two-human-test.md`](two-human-test.md). |
| A-12 | **Season and career persistence** | The two persistable profiles are coded. A win, leave and rejoin are not observed. | Needs a second client and a completed duel. |
| A-15 | **32-player scale and uptime** | 10 courts and 32 lobby spawns exist. The model predicts 93.5% active at 32/10; no measured 5/16/32 run exists. | Needs 32 clients or external testers, plus a full cook. See [`scale-test-runs.md`](scale-test-runs.md). |
| A-10 | **Party challenge API** | `GetLocalParty` and the open fallback are coded. The live/private-session path is not tested. | Needs 3 players, 2 in one party, in a live or private session. |
| F-05 / F-08 | **Portal media and preview** | Three live 1920×1080 captures exist. The six-shot set, trailer and preview build are not produced. | Needs a two-human session and Creator Portal access. See [`screenshot-spots.md`](screenshot-spots.md). |

## 6. Done (8)

| ID | Card | Evidence |
|---|---|---|
| SP-01 | **Verse build** | `BuildAll` returned no diagnostics; the live Verse build is SUCCESS. |
| A-02 | **Solo boot** | P1 spawns and queues; 100% `UPTIME` at 59 s; no Verse errors. |
| — | **Core loop code** | Pairing, 1 s countdown, first-to-5, 180 s cap, 0.2 s result beat, random free court and forfeit are coded. **Coded, not live-verified.** |
| — | **Season and career code** | The season profile, career profile, points, rank and last-season summary are coded. **Coded, not live-verified.** |
| — | **Eight session boards code** | POINTS, WINS, ELIMS, DEATHS, ELIM RUN, FASTEST, MATCHES and DRAWS rotate with P1/P2 labels. **Coded, not live-verified.** |
| — | **Warmup HUD** | 1920×1080 warmup view; readable with no crosshair overlap. The duel/result states remain in Review. |
| — | **Backend tests** | `bun test server`: 71 pass, 451 expectations; validation, duplicate matches, season/career totals, 8 boards, cards, uploads, review, the per-IP/upload limits, the backup loop and the bot payloads pass. The optional Discord bot (`/stats`, `/leaderboard`, `/claim`, role grant) is payload-tested and off without a token. Runs on a temporary HTTPS tunnel from the dev PC. |
| D-09 | **Result submission** | `/submit` takes both handles, score, course, duration and a private screenshot. `/admin` reviews the queue and records or rejects the result. Direct admin match entry remains. The island cannot push. |

## 7. Not planned (2)

| Item | Why not now |
|---|---|
| **Global named leaderboard inside Verse** | Verse cannot read display names, enumerate `weak_map` or make a supported public HTTP call. The honest product is a personal record, a live lobby rank and an external submission. |
| **100 courses** | Ten courses ship at launch. More courses are a content roadmap, not a logic feature. |

## 8. Start here

1. **Run the two-human test.** It unlocks the duel, record and HUD cards. Save
   the full `RapidHub:` log and run `bun tools/duel-log-check.js`. See
   [`two-human-test.md`](two-human-test.md). This is the first release gate.
2. **Host the backend.** Pick a host, set a long `API_KEY`, mount a volume and
   check `/api/health`. See [`hosting.md`](hosting.md). Do not call the site a
   live island feed.
3. **Finish HUD Polish.** Import [`localization-pl.csv`](localization-pl.csv) in
   the UEFN Localization Dashboard, compile, and check the Polish HUD. See
   [`localization.md`](localization.md).

## 9. Sources and limits

- [`shipping-spec.md`](shipping-spec.md) is the product contract.
- [`tasklist.md`](tasklist.md) has the task IDs and evidence log.
- [`spec-task-board.md`](spec-task-board.md) maps SP-01 to SP-15.
- [`two-human-test.md`](two-human-test.md) is the first live gate.
- [`scale-test-runs.md`](scale-test-runs.md) covers the 5/16/32-player runs.

This board does not claim a two-human duel, season or career persistence, a
32-player run, a hosted backend, a Polish live HUD, a global named board or a
finished portal submission. Update the evidence and the card when a gate passes;
do not move a card to Done on a plan alone.
