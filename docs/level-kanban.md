# Level design kanban — Endless 1v1 ZB

Status: **DESIGN FINAL (static), 13 December 2026.** The 20 required
level-design cards are **Done static** and frozen. **0 required cards are
open.** The 9 release gates are a separate track and are **0/9**. The optional
56-piece cover pass is split: **6 hub pieces are applied and checked**; the
**50 court pieces are Descoped**. The six final decisions are in
[`level-final.md`](level-final.md).

The board has **30 cards**: **20 Done**, **9 Release gates** and **1 Descoped**.
Level-design build completion: **20/20 (100%)**. Extra: **six hub cover pieces
and 21 detail pieces are saved and checked**; they are outside the 20 required
cards. The live detail layer is 84 props (70 court, 14 hub) and the court actor
total is 547.

The **ten-idea design layer** is **closed for design** (12 December 2026). It
is docs, maps and read-only tools, not level work. It adds no actor and passes
no gate. Its four live-blocked items now sit in the release gate track. See
[`level-next-layer.md`](level-next-layer.md).

The visual copy is [`../site/level-board.html`](../site/level-board.html).

## 1. How to read this

| Column | Meaning |
|---|---|
| **Done** | Required static level-design work is complete and checked. |
| **Release gate** | Not level-design build work. The card needs a named human, live-client or 32-client check. No gate is passed by this board. |
| **Descoped** | Planned work that is not required for the base build. It is kept for a future pass and is not counted as open level-design work. |

A Done card is not a claim that a live release gate has passed. The base level
is complete static; the live gates are in section 3.

## 2. Build complete

The required level-design build is complete:

- 10 court shells and 10 A/B spawner pairs.
- 32 lobby spawns: 8 start pads + 24 overflow pads.
- All 10 courts dressed, signed and bounds-checked.
- Hub, board, four training targets and warmup pads.
- 10 court point lights and the fixed 10:00 PM time.
- Spawn-A and spawn-B editor renders for all 10 courts.
- Court 01 arches and cover review.
- 1080p captures for court 01, court 02 and the hub; live views for all 10
  courts at 1080p/800x450.
- Memory read: **34.3 MiB of 300 MiB (11.4%)**.

The base **270 court props** are final. Six extra hub cover pieces, 21 detail
pieces and 14 exterior skyline landmarks (10 court, 4 hub) are saved; the 50
court pieces are descoped. The live detail layer is **84 props** (70 court, 14
hub) and the court actor total is **547**.

## 3. Release gates (9)

These are not open level-design tasks. They are release checks. None is claimed
as passed here.

| ID | Gate | Evidence now | What is still needed |
|---|---|---|---|
| B-04 | **Human art review of courts 02–10** | All 10 courts are dressed and bounds-checked; court 04's 5 uu pond plane is a ground-plane exception. The 50-piece court pass is descoped; six hub pieces are extra and checked. This gate covers the base level. | A human review of theme read, cover and spawn view. |
| B-07 | **Lighting and ambience sign-off** | 10 point lights are placed and saved at court centres, Z 2800; Time of Day is fixed to 10:00 PM. The point tint is not isolated from the night ambient. | Accept the night mix, or review the tint in a live session. |
| Live sign | **Live sign view** | All 10 sign faces and both gold shades were viewed in editor renders. | Check each sign in a live session at 1080p. |
| L-11 | **Live night lighting at 1080p** | All 10 courts viewed live: 01/02 at 1920×1080, 03–10 at 800×450. Readable with no dark spawn; the tint is not isolated. | A 1080p recheck of the base courts, or accept the mix. |
| L-14 / B-09 | **Spawn safety at countdown release** | A/B editor renders show centre cover. No live release check. | Two human clients at the countdown release. |
| L-15 | **Hub live visual, board use and training range** | Hub HUD viewed at 1080p. Editor renders show the board and one target. | Board use and all four targets in a live session. |
| L-16 | **1080p captures for portal and trailer** | Three 1920×1080 captures: court 01, court 02 and the hub warmup HUD. | Capture the remaining base courts and the hub range at 1080p; check the live signs in the same session. |
| L-17 | **Cooked size and 32-player performance** | Memory is 34.3 MiB of 300 MiB, within budget; the result predates 6 hub cover, 21 detail and 14 skyline actors. 32-player frame time is not measured. | A 32-client run and a full cook, or the 24/8 fallback. |
| L-18 | **Final level sign-off and evidence freeze** | Needs L-11, L-14/B-09 and L-17. | Close after those gates pass. Freeze the evidence. |

## 4. Descoped (1)

| ID | Card | Reason |
|---|---|---|
| L-17a / B-04a | **Court cover pass (50 pieces)** | 6 hub pieces were applied and checked separately. The 50 court pieces were not: 14 court applies rolled back, the new props overlap the base tree/rock bounds or hit unloadable asset paths, and **0 of 50 court pieces saved**; the base 270 court props are unchanged. The plan also cannot run as written: court 02 would go from 79 to 84 actors, over the 80 cap. The base courts are the shipping level. A future reduced pass can revisit the plan. |

## 4b. Extra applied

This work is not one of the 30 cards and is not part of the 20/20 required build.

| ID | Work | Evidence |
|---|---|---|
| L-17b | **Hub cover mini-pass** | Four crates and two benches were saved on 11 December 2026. `cover-pass --verify --court hub` passes 6/6: inside the floor, pad gap at least 150, 0 overlaps. All 12 mesh components read 9000 draw distance. South-facing and top-down editor renders were viewed. |

## 5. Done (20)

| ID | Card | Evidence |
|---|---|---|
| L-01 | 10 court shells, 10 A/B spawner pairs and 32 lobby spawns | 8 start pads + 24 overflow pads. |
| L-02 | Hub static layout: central board, 4 targets, warmup pads | Board, 4 target actors, 32 pads. |
| L-03 | Court 01 classic layout: 6 cover boxes, 2 ramps, rocks and pines | 72 actors; A/B spawn renders viewed. |
| L-04 | Court 01 diagonal landmark arches | Two arches; one in each spawn view; 2/2 focused check. |
| L-04a | Court 01 cover review | A/B editor renders; cover and spawn line read. |
| L-05 | Courts 02–05 theme passes | 44–79 actors per court; bounds pass. |
| L-06 | Courts 06–10 theme passes | 48–53 actors per court; bounds pass. |
| L-07 | Bounds, spawn clearance and spawn-line audit for 01–10 | 10/10 courts; court 04 pond plane is the ground exception. |
| L-08 | Entrance sign text and device values | 10/10 texts and settings match. |
| L-09 | Sign faces and both gold shades | All 10 faces and both shades viewed in editor renders. |
| L-10 | One point light per court | 10 lights, distinct tints, saved. |
| L-12 | Spawn-A and spawn-B render review | A/B contact sheets viewed for all 10. |
| L-13 | Court enclosure and cross-court sightlines | 900 uu walls; traces block every court pair and court-to-hub line. |
| B-01 | Ten courts and 32 lobby spawns | 10 courts; 8 start + 24 overflow pads. |
| B-02 | Enclosed courts | 900 uu walls; collision trace blocks every pair at eye height. |
| B-03 | Court 01 art pass | 72 actors; two arches and six detail props. |
| B-03a | Court 01 visual review | A/B renders; cover and spawn line read. |
| B-05 | Four training targets | East, West, North and South. |
| B-06 | Course entrance signs | 10 signs match `ArenaNames`. |
| B-10 | Screenshot spots | 10 court A/B spots, 4 hub spots and a 20 s trailer plan. |

## 6. Court lanes

Live actor totals follow [`court-dressing.md`](court-dressing.md). The 50-piece
court pass is **Descoped**; six hub cover pieces are extra and are not in the
270 court count. All ten are **Done static**. Human art review is a release
gate, not a build card.

| Court | Theme | Actors | Static | Note |
|---:|---|---:|---|---|
| 01 | Rapid Classic | 72 | Done | Two matching arches; A/B renders viewed. |
| 02 | Tilted Block | 79 | Done | Street façades and six windows; 51-of-51 check. |
| 03 | Container Yard | 46 | Done | Stacked containers; bounds pass. |
| 04 | Frozen Pond | 44 | Done | 5 uu pond plane is a ground-plane exception, not cover. |
| 05 | Desert Ruins | 48 | Done | Broken colonnade; bounds pass. |
| 06 | Jungle Temple | 52 | Done | Temple arch and columns; three detail props. |
| 07 | Bunker | 48 | Done | Cell-wall corridors; 48 live actors. |
| 08 | Foundry | 53 | Done | Shelves and wall pipe; 25-of-25 focused check. |
| 09 | Rooftops | 53 | Done | AC units and masts; 53 actors. |
| 10 | The Pit | 52 | Done | Arches and columns; 52 actors. |

## 7. Evidence and limits

- `bun run check`: **78 tests pass, 480 expectations**; every local Markdown
  link resolves.
- `court-check-all`: **10/10 courts 01–10 pass**; court 04 reports five 5 uu
  ground-plane overlaps from the pond plane.
- `detail-bounds`: **70/70 detail props** pass in all 10 courts.
- Detail read-back: **84 of 84** at 9000, shadows off and dynamic indirect off.
- Publish memory: **34.3 MiB of 300 MiB (11.4%)**, result 44, within budget.
  The 6 hub cover, 21 detail and 14 skyline actors are after that result.
- The 10 point lights are saved; all 10 sign texts match `ArenaNames`.
- The base 270 props are unchanged.

This board does **not** claim a two-human duel, a 32-player run, a full cook, a
human art review, a live sign view or a court-cover pass. Six hub cover pieces
are in the map; the 50 court cover pieces are descoped. The release gates in section 3 are
the remaining live checks.

## 8. Next actions (live only)

1. **Run the two-human release check.** Use the Unlisted test release or the
   playtest code for L-14 and B-09. Keep `WarmupReserveFrom = 8`.
2. **Capture L-16 and the live signs.** Take 1080p live views of the remaining
   base courts and the hub range; check the live sign faces in the same session.
3. **Read L-17.** Run 32 clients and a full cook, or apply the 24/8 fallback.
4. **Sign off L-18.** Close after L-11, L-14/B-09 and L-17 pass. Freeze the
   evidence.
5. **Do not reopen the design for launch.** The base level is final static;
   the 50 court pieces stay descoped. A future pass waits for the two-human and
   32-player results. See [`level-final.md`](level-final.md).

## 9. Design layer (closed 13 December 2026)

This layer is outside the 30 cards. It does not change the 20/20 build, the
six hub pieces or the 0/9 release gates. **The static design is closed.** The
four live-blocked rows are carried into section 3; no further design work is
planned. Final decisions: [`level-final.md`](level-final.md).

| # | Idea | Delivered | Status |
|---:|---|---|---|
| 1 | Two-human duel and route record | Six-waypoint sheet and heatmap schema | Live blocked |
| 2 | Free-space probe and 3-court subset | Probe read RapidHub: 6 of 6 cells free; 0 saved | Probe done |
| 3 | Lane and sightline map | Court atlas and lane table | Design done |
| 4 | Cover budget | 60 / 8 / 80 caps; all 10 pass, live audit 0 drift | Design done |
| 5 | One fight feature per court | Ten features on existing props | Design done |
| 6 | Hub first minute | Five beats and a distance model | Design done |
| 7 | Night cover readability | Tint model and 10-court scorecard | Live blocked |
| 8 | Court 01 base clutter | Four candidates; 0 actors changed | Design done |
| 9 | Playtest heatmap | CSV writer and summary | Live blocked |
| 10 | High ground and fall risk | Static table and live check | Design done |

Status split: **7 design/probe done**, **3 live blocked** and **0 live claims**.
The tint model is **4 pass / 6 review**; the scorecard is blank. The two-human
duel, live lane trace, night scores and playtest data are still open. Full
record: [`level-next-layer.md`](level-next-layer.md).

## 10. Sources

- [`level-final.md`](level-final.md) is the final static record and change freeze.
- [`level-spec.md`](level-spec.md) is the level-design contract.
- [`spec-task-board.md`](spec-task-board.md) maps the release criteria.
- [`court-dressing.md`](court-dressing.md) has the live actor counts and detail
  layer.
- [`cover-variety-pass.md`](cover-variety-pass.md) has the split: six hub pieces
  applied, 50 court pieces descoped, and the apply limits.
- [`tasklist.md`](tasklist.md) is the wider release board.
- [`logic-features-kanban.md`](logic-features-kanban.md) is the next logic and features board.
