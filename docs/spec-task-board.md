# Spec task board — Endless 1v1 ZB

Date: 11 December 2026. Sources: [`shipping-spec.md`](shipping-spec.md) §9,
[`tasklist.md`](tasklist.md), [`parallel-plan.md`](parallel-plan.md).
This board maps the acceptance criteria to existing task IDs and current
evidence. It is not new test evidence.

Status words: **DONE**, **PARTIAL**, **BLOCKED**, **OPEN**, **IN PROGRESS**.

## 1. Acceptance criteria

| ID | Criterion | Task IDs | Status | Evidence | Blocker / next action |
|---|---|---|---|---|---|
| SP-01 | Build | A-01, E-02 | **DONE** | `BuildAll` returned no diagnostics; live Verse build SUCCESS. | None. |
| SP-02 | Solo | A-02, E-03, A-11 | **PARTIAL** | **10 December build:** P1 spawns and queues; 100% UPTIME at 59 s; warmup HUD viewed live at 1280x720. | Duel/result HUD and a course line are not viewed. Review a duel with a second client. |
| SP-03 | Two humans | A-03, E-04 | **BLOCKED** | Only one human client. Test Players are not `player` agents (`participants=4 players=1`). | Second Epic account/client. Run [`two-human-test.md`](two-human-test.md). |
| SP-04 | Duel start | A-03, E-04 | **BLOCKED** | No two-human `DUEL event=start` line. | Second client; confirm bind, 1 s countdown and course name. |
| SP-05 | Duel end | A-04, E-05 | **BLOCKED** | No completed human duel; first-to-5 and cap end not observed. | Second client; play to 5 and a cap test. |
| SP-06 | Re-pair | A-05, E-06 | **BLOCKED** | Re-queue path coded; no two-human end-to-enqueue timing. | Second client; check both enqueue within 2 s. |
| SP-07 | Random course | A-06, E-07 | **BLOCKED** | Random free index coded; no consecutive human duels. | Second client; play at least two duels and compare `arena=`. |
| SP-08 | Season | A-12, E-08 | **BLOCKED** | Persistable season map coded; no human win or rejoin. | Second client; win, leave, rejoin, check points and wins. |
| SP-09 | Rank | A-12, A-14, E-08 | **BLOCKED** | `SeasonRank` coded; warmup showed `Rank 1/1` only. | Second client; compare rank after a scored duel. |
| SP-10 | Leave | A-07, E-09 | **BLOCKED** | Forfeit path coded; no live leave. | Second client; close it mid-duel; check opponent win and freed court. |
| SP-11 | 32 players | A-08, A-15, E-10, E-11 | **BLOCKED** | 10 courts and 32 lobby spawns exist; no 32-client run. | 32 clients or external testers; 10 courts busy, 12 warmup. |
| SP-12 | Uptime | A-15, E-13 | **BLOCKED** | Model predicts 93.5% at 32/10; no measured 5/16/32 samples. | Human sessions at 5, 16 and 32; read `UPTIME` lines. |
| SP-13 | Career | A-13, E-08 | **BLOCKED** | Career profile coded; no win, elim, fastest-win or rejoin observation. | Second client; win, rejoin, compare career fields. |
| SP-14 | Boards | A-14, C-04 | **BLOCKED** | BOARD line renders; 8-board rotation and P1/P2 ranking not viewed. | Multi-player session; check all eight boards. |
| SP-15 | Backend | D-01–D-10, E-15 | **DONE (tests)** | 78 tests pass, 480 expectations; 8 season/lifetime boards, verified cards, web upload and review queue; optional Discord bot (`/stats`, `/leaderboard`, `/claim`, role grant); smoke API and page 200; daily verified backup. | Temporary HTTPS tunnel from the dev PC; daily backup; no durable host. Bot payload-tested; no live token. |

## 2. Unblocked polish tasks

| Task | Status | Current evidence | Next action |
|---|---|---|---|
| B-07 Lighting and ambience | **PARTIAL** | 10 theme-tinted point lights placed and saved at each court centre (Z 2800, 100% intensity/size, shadows off; tints in [`court-dressing.md`](court-dressing.md)). The island **Time of Day** is fixed to **10:00 PM** (`Hour22`), saved and read back. Court 01 and court 02 spawn A were viewed live at 1920x1080 in blue night light with no dark spawn; courts 03–10 were viewed live at 800x450 on 10 Dec. All 10 are readable with no dark spawn under the original variable skies; the fixed-night recheck covers 03/10. Both 07 requests resolved to the centre with no separate B court view. The follow-up (court 03 A and 10 A) shows the same 10:00 PM sky; both are readable. The point tint is not isolated from the night ambient. | The time is fixed. Keep B-07 partial until the point tint is isolated or accepted. |
| B-09 Spawn safety | **PARTIAL** | Spawn-A and spawn-B editor renders viewed for all 10; the contact sheets show centre cover. No live countdown release check. | Run a live session; check both spawns at countdown release. |
| B-10 Screenshot spots | **DONE (plan)** | [`screenshot-spots.md`](screenshot-spots.md) has 10 court A/B spots, four hub shots and a 20 s trailer plan. Court 01 A, court 02 A and the hub warmup HUD are captured at 1920x1080; the other spots are unshot. | Use the spots in a live session; portal shots 3–5 need two humans. |
| A-11 / C-01 1080p HUD | **PARTIAL** | 1920x1080 hub warmup HUD and court views; title, score, record, season, career, board and rank readable, no crosshair overlap. Course and duel/result states not viewed. | Review the course line at both spawns with [`two-human-test.md` §3.1](two-human-test.md#31-hud-course-line-at-both-spawns); then the duel and result with a second client. |
| B-03a Court 01 review | **DONE** | Spawn-A and spawn-B editor renders reviewed with both diagonal arches; cover and spawn line read. Live release remains B-09. | None. |
| B-04a Court cover pass (50 pieces) | **DESCOPED** | Six hub pieces applied and checked separately. 50 court pieces: 14 court applies rolled back; 0 of 50 court pieces saved; the base 270 court props are unchanged. | The base level is final. The court plan is kept for a future human placement or reduced court pass; it is not a release gate. |
| B-04b Hub cover mini-pass | **DONE** | Six pieces saved 11 December 2026; hub check 6/6, 0 overlaps; all 12 mesh components at 9000; renders viewed. | Extra level design; not a release gate. |
| B-02 Enclosure | **DONE** | Walls are 900 uu (9 m) tall, Z 1000–1900. A trace at Z 1300 and Z 1600 hit a wall between every pair of courts and from every court to the hub; every spawn line is blocked at eye height by the base centre cover. | No live shot test yet; check both spawns in a live session. |
| F-04 Static images | **DONE** | All five viewed on white and black. The transparent logo now has a dark outline and is readable on both. | Use the files in the matching portal slots. |
| F-06 / F-07 Portal fields | **PARTIAL** | Field pack, content declarations, IARC rating path and aligned store copy are ready; portal entry, name check and rating label are external. | Paste after the claim gates pass; verify the live rating label. |
| C-08 Accessibility | **PARTIAL** | HUD code review: 0.68 black backing, text labels for every score/status and no HUD input. 1080p/16:10/live input not viewed. | Capture 1080p; check color-only cues and controller/touch input. |

## 3. This delivery pass

- [x] Spec board — this file.
- [x] Docs truth — shipping spec, release kit and portal pack updated to the current art evidence.
- [x] Screenshot spots — one camera spot per court.
- [x] HUD code review — dark backing, text cues and non-modal input confirmed; 1080p warmup HUD viewed. Course and duel/result views remain open.
- [x] Static image review — all five on white and black; the logo has a dark outline, so all five are ready as art. The two art-and-logo files are badge-free after the 11 Dec 2026 regeneration.
- [x] Live lighting — 10 lights placed; courts 01/02 were seen live at 1920×1080 and courts 03–10 at 800×450 on 10 Dec. Time of Day fixed to 10:00 PM; courts 03 and 10 checked again at night, readable and no dark spawn. Both 07 requests resolved to the centre with no separate B court view; the point tint is not isolated. See [`live-lighting-review.md`](live-lighting-review.md).
- [x] Live 1080p HUD — 1920x1080 hub warmup HUD and court views captured; course and duel/result states remain open.
- [x] Portal copy alignment — release kit copy and feature bullets match the gated portal pack, including the cap and warmup-reserve rows; no competitor name or "clone".
- [ ] 24/8 fallback — plan documented, not applied. `MaxActiveArenas` is `@editable`; set it to 8 and island max players to 24 if the 32/10 run misses; no code rewrite.
- [x] Cover pass split — six hub pieces are applied and checked; the 50 court pieces are descoped after 14 rolled-back court applies. 0 of 50 court pieces saved; the base 270 court props are final. The court plan is kept for a future human pass. See [`cover-variety-pass.md`](cover-variety-pass.md).
- [x] Name web check — no public use of "Endless 1v1 ZB" found on 11 Dec 2026; Creator Portal check still external.

## 4. Do not claim

- No two-human duel is verified.
- No season or career persistence is verified.
- No 32-player scale or uptime is measured.
- No **32 PLAYERS** claim is cleared; the badge was removed from the five images on 11 Dec 2026 and remains gated by SP-11.
- No durable backend host; the service runs on a temporary HTTPS tunnel from the dev PC.
- No six-shot set or trailer exists; three live 1920x1080 captures are available (court 01, court 02, hub HUD).
- No live sign review is complete. Court 01 and court 02 and courts 03–10 live lighting views exist; a live sign view and spawn release are open; all 10 sign faces were viewed in editor renders. Spawn-A and spawn-B editor renders are not a live review.
- No human art review or full live lighting sign-off exists; court 01 and court 02 lighting were viewed.
- Six hub cover pieces are in the live map and checked. The 50 court cover pieces are descoped after 14 rolled-back court applies; the base 270 court props are final.
- No global named board or automatic island-to-backend push exists.
