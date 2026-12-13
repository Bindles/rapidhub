# Level design spec — Endless 1v1 ZB

Date: 13 December 2026. Scope: the hub and courts 01–10 in the live UEFN
project. This is a level-design status map, not new test evidence. The static
design is **final and frozen 20/20**; the decisions are in
[`level-final.md`](level-final.md). The ten-idea layer adds no actor and passes
no gate. See [`level-next-layer.md`](level-next-layer.md).
[`shipping-spec.md`](shipping-spec.md) is the contract; the 12-arena layouts in
[`design.md`](design.md) are historical, not the shipping layout.

## 1. Design goals

1. Every court reads as its own theme from both spawns.
2. Every fight is fair: cover is reachable from both sides; no prop sits on the
   centre box; no spawn is exposed at release.
3. The 10 courts are physically separate. No player can see or shoot from one
   court into another.
4. Every court has a readable entrance name, one night light, and a clear
   spawn-to-spawn line.
5. The hub is an active warmup: players can fight, reach the Challenge Board and
   use the training range while they wait.
6. All static checks pass before a live visual pass. The live pass is separate
   and is not claimed here.

## 2. Hub

| Item | Design | Current evidence |
|---|---|---|
| Size and role | 60 m × 60 m central FFA warmup | Live: `RH_Warmup_Floor` is 6000 × 6000 uu with its top at Z 1000; the four `RH_Warmup_Boundary` walls are 500 uu (5 m) tall at ±2960 |
| Lobby spawns | 8 start pads + 24 overflow pads = 32 | Wired |
| Challenge Board | One central physical board; board interaction only | Exists; HUD path reviewed |
| Training range | 4 targets: East, West, North and South | 4 actors |
| Warmup flow | Same zero-build loadout; instant respawns | Verse path exists; hub HUD view captured |
| Live visual | Board, pads and range checked in a session | Hub HUD viewed live; 1920x1080 editor renders show the Duel Board, cover and one target dummy; live board use and range open |

[`hub-kit.md`](hub-kit.md) is the original 90 m hub design, not as-built. The
live court shells also use 900 uu walls; [`arena-kit.md`](arena-kit.md) is the
2000 uu kit design.

The hub is the wait area. It must not feel empty when 8–12 players are in it.
The central board and the four-target range are the landmarks. The live visual
check is L-15.

## 3. Courts

Counts are actors in the live level. `Light` means one court-centre point light
at Z 2800. `Sign` means the entrance text matches `ArenaNames`.

| Court | Theme and layout | Landmark | Sign / light | Actors | Static status |
|---:|---|---|---|---:|---|
| 01 | **Rapid Classic**: flat, 6 cover boxes, 2 pre-built ramps, rocks and pines | Two matching diagonal arches, added 9 Dec; one in each spawn view | `RAPID CLASSIC` / yes | 72 | **DONE static**; editor cover review done |
| 02 | **Tilted Block**: two 3-storey street façades, wall panels, six façade windows and building signs; no enterable floors | Far-wall street front and gold building signs | `TILTED BLOCK` / yes | 79 | **DONE static** |
| 03 | **Container Yard**: stacked containers, tight lanes | Far-wall container stack | `CONTAINER YARD` / yes | 46 | **DONE static** |
| 04 | **Frozen Pond**: flat snow-covered pond, snow ridges, pines; no ice mesh in the project | Far snow ridge and pines | `FROZEN POND` / yes | 44 | **DONE static**; 5 ground-plane overlaps are the pond plane |
| 05 | **Desert Ruins**: sandstone walls, broken columns | Far colonnade of arches and columns | `DESERT RUINS` / yes | 48 | **DONE static** |
| 06 | **Jungle Temple**: stone, vines, plants; no water plane | Far temple arch and columns | `JUNGLE TEMPLE` / yes | 52 | **DONE static** |
| 07 | **Bunker**: cell-wall corridors and containers; single level | Far bunker wall, doorway and container | `BUNKER` / yes | 48 | **DONE static** |
| 08 | **Foundry**: shelves, floor-level catwalk plates, containers; no hazard strips | Central shelf, container and crates; wall pipe above spawn-B cover | `FOUNDRY` / yes | 53 | **DONE static**; spawn-B wall pipe added |
| 09 | **Rooftops**: roof deck and roof edge; antenna, AC units and signs; no second building | Antenna masts, AC units and roof signs | `ROOFTOPS` / yes | 53 | **DONE static** |
| 10 | **The Pit**: Pit-themed standard shell with arches, columns and containers | Pit arches and columns | `THE PIT` / yes | 52 | **DONE static** |

The live build uses the standard 10-court shell. The older 12-arena brief's
enterable 3-storey shells, a 30 m Pit box, a second rooftop building, hazard
strips and a shallow-water plane are not part of the shipping layout. These are
accepted adaptations, not missing meshes. Court 01 now has two matching far-wall
landmarks, so each spawn has one in view.

A separate [`cover-variety-pass.md`](cover-variety-pass.md) defines a **56-piece**
cover and variety plan: 20 cover pieces, 10 signatures, 20 accents and 6 hub
pieces. Six hub pieces are applied and checked; the 50 court pieces are
**descoped** after fourteen full and per-court applies were rolled back because
the new court props overlap the base tree/rock bounds or hit unloadable asset
paths. The base 270 court props are final. The apply script is
`tools/cover-pass.js`; the court plan is kept for a future human placement pass
or reduced pass.

## 4. Measurable acceptance

| Area | Acceptance |
|---|---|
| Bounds | Every theme prop is inside the court walls. Courts 01–10 pass `bun run court-check-all` 10/10. Court 04 reports 5 ground-plane overlaps, not cover. Court 01's cover review is DONE from A/B editor renders; its live release check is L-14. |
| Spawn clearance | Every prop is at least 150 uu from both spawn pads. Smallest reported gap is 186 uu; court 02 minimum is 1023 uu. |
| Spawn line | Every prop taller than 150 uu is at least 250 uu from the spawn-to-spawn line. Court 04's 5 uu pond plane is the only ground-plane exception. |
| Cover | No prop sits on the base centre box. Courts 02–10 report 0 cover overlaps and 0 strays. Court 01 has a rendered review only. |
| Signs | 10 of 10 sign texts match `ArenaNames`; sizes, colours, view distance and two-sided mode were read from the live devices. All 10 faces and both gold shades were viewed in 1920x1080 editor renders on 10 Dec; a live view is still open. See [`captures/level-review-2026-12-10/`](../captures/level-review-2026-12-10/README.md). |
| Lighting | 10 point lights are placed and saved at court centres, Z 2800, 100% intensity and size, shadows off, constant, always on, with distinct theme tints. Court 01 and court 02 live contrast was viewed at 1920x1080; courts 03–10 were viewed live at 800x450 on 10 Dec. All 10 are readable with no dark spawn; Time of Day is fixed to 10:00 PM and follow-up views of courts 03 and 10 show the same night sky; both 07 requests resolved to the centre with no separate B court view; the point tint is not isolated. See [`live-lighting-review.md`](live-lighting-review.md). |
| Spawn views | Spawn-A and spawn-B editor renders were viewed for all 10. No live countdown-release check exists. |
| Enclosure | Walls are 900 uu (9 m) tall, from Z 1000 to Z 1900. A collision trace on 10 Dec hit a wall from every court to every other court and to the hub at Z 1300 and Z 1600. Every spawn line is blocked at eye height by the base centre cover. No live bullet-path test exists. |
| Hub | 32 lobby pads, 1 board and 4 targets are present. The hub HUD was viewed; editor renders show the Duel Board and one target; live board use and range practice are open. |
| Performance | The latest publish memory is **34.3 MiB of 300 MiB (11.4%)**, result 44, within budget; the result predates the 6 hub cover, 21 detail and 14 skyline actors, and the 10:00 PM time setting is included. 270 court props (223 theme, 47 base natural) cull at 9000 uu. 87 small props (<= 200 uu) drop dynamic indirect light; 86 of them drop shadows (one Blueprint resets its flag). Tall cover keeps both. The 84 detail-layer props (70 court, 14 hub) have 9000 uu draw distance, no shadows and no dynamic indirect light; a 13 December read-back confirms 84 of 84. A separate 14-actor exterior skyline layer (10 court, 4 hub) is saved outside the floors at 9000 uu; its cook and memory are not measured. 32-player frame time is not measured. Five stored 100 uu probes: the four island spots have at most 18 of 30,074 frames over 16.67 ms; the 26.4% sample is a lobby probe at Z 50-150, not island play. See [`level-optimization.md`](level-optimization.md). |

## 5. Task list

Status words: **DONE** static work is complete; **DESCOPED** is planned but not
in the base build; **RELEASE GATE** is a live check, not build work; **PARTIAL**
has static evidence with a named gap; **LIVE-ONLY** needs a working play-in
client; **OPEN** has not started.

The required build is **20/20 Done**. L-11, L-14–L-18 are **RELEASE GATE** rows,
not build tasks, and are not counted in the 20/20 build.

| ID | Task | Status | Evidence or gate |
|---|---|---|---|
| L-01 | 10 court shells, 10 A/B spawner pairs and 32 lobby spawns | **DONE** | Live map wiring; 8 start + 24 overflow pads |
| L-02 | Hub static layout: central board, 4 targets, warmup pads | **DONE** | Board, 4 target actors, 32 pads |
| L-03 | Court 01 classic layout: 6 cover boxes, 2 ramps, rocks and pines | **DONE** | 72 actors; spawn-A/B renders viewed; 6 detail props pass |
| L-04 | Court 01 diagonal landmark arches | **DONE** | Two arches, each 835 uu from one spawn; 2/2 focused check passes; one in each A/B view. See [`court-01-pass.md`](court-01-pass.md) |
| L-04a | Court 01 cover review | **DONE** | A/B editor renders reviewed; live release remains L-14 |
| L-05 | Courts 02–05 theme passes | **DONE** | 79 / 46 / 44 / 48 actors; bounds pass; detail layers pass |
| L-06 | Courts 06–10 theme passes | **DONE** | 52 / 48 / 53 / 53 / 52 actors; bounds pass; court 06 gets one low flowerbed |
| L-07 | Bounds, spawn clearance and spawn-line audit for 01–10 | **DONE** | 10/10 courts pass; court 04 pond-plane exception is reported |
| L-08 | Entrance sign text and device values | **DONE** | 10 of 10 texts and settings match |
| L-09 | Sign faces and both gold shades | **DONE** | All 10 faces render the court name in 1920x1080 editor renders; both gold shades read. The 01, 03, 04 and 05 signs were raised to Z 1291 to match the rest. See [`captures/level-review-2026-12-10/`](../captures/level-review-2026-12-10/README.md). A live view remains L-16 |
| L-10 | One point light per court | **DONE** | 10 lights placed and saved; distinct tints |
| L-11 | Live night lighting and colour contrast | **RELEASE GATE** | Court 01 and court 02 spawn A viewed live at 1920x1080: blue night light, readable cover and no dark spawn. Courts 03–10 viewed live at 800x450: all readable under the original variable skies; the fixed-night recheck covers 03/10. The island Time of Day is fixed to 10:00 PM; follow-up views of court 03 A and 10 A show the same night sky, readable and no dark spawn. Both 07 requests resolved to the centre with no separate B court view; the point tint is not isolated from the night ambient. See [`live-lighting-review.md`](live-lighting-review.md). |
| L-12 | Spawn-A and spawn-B render review | **DONE** | Both 10-court contact sheets viewed |
| L-13 | Court enclosure and cross-court sightlines | **DONE** | 900 uu (9 m) walls. Traces at Z 1300 and Z 1600 hit a wall between every pair of courts and from every court to the hub; every spawn line is blocked at eye height by the base centre cover. A collision trace, not a live shot |
| L-14 | Spawn safety at countdown release | **RELEASE GATE** | A/B renders show centre cover; no live release check |
| L-15 | Hub live visual, board use and training range | **RELEASE GATE** | Hub HUD view captured at 1920x1080. Editor renders show the Duel Board and one target dummy; board use and range practice not tried |
| L-16 | 1080p level captures for portal and trailer | **RELEASE GATE** | Three 1920x1080 captures: court 01, court 02 and hub warmup HUD. No other court, portal or trailer set. See [`captures/live-2026-12-10/`](../captures/live-2026-12-10/README.md). |
| L-17a | Court cover pass (50 pieces, descoped) | **DESCOPED** | Six hub pieces applied and checked separately. 56 pieces planned with a 56-path manifest; 14 court applies rolled back. New court props overlap the base tree/rock bounds or hit unloadable asset paths; 0 of 50 court pieces saved; base 270 court props unchanged. Court 02 would reach 84 actors, over the 80 cap. The base level is final; the court plan is kept for a future human pass or reduced pass. See [`cover-variety-pass.md`](cover-variety-pass.md) |
| L-17b | Hub cover mini-pass | **DONE** | Four crates and two benches saved 11 December 2026; hub check 6/6, 0 overlaps; all 12 mesh components at 9000; south-facing and top-down renders viewed. Extra; not counted in the 20/20 required build. |
| L-17 | Cooked size and 32-player level performance | **RELEASE GATE** | The latest publish memory is **34.3 MiB of 300 MiB (11.4%)**, result 44, within budget; the result predates the 6 hub cover, 21 detail and 14 skyline actors, and the 10:00 PM time setting is included. 270 court props cull at 9000 uu; 87 small props drop dynamic indirect light and 86 of them drop shadows, read back after a reload. The 84 detail props (70 court, 14 hub) cull at 9000 with shadows and dynamic indirect off; the old 270-prop counts are unchanged. Five stored 100 uu probes; the four island spots have at most 18 of 30,074 frames over 16.67 ms, and the 26.4% sample is a lobby probe at Z 50-150. No post-cut, fight or 32-player frame run; no full cook. See [`level-optimization.md`](level-optimization.md). |
| L-18 | Final level sign-off and evidence freeze | **RELEASE GATE** | Needs L-11, L-14–L-17; L-17a court part is descoped and L-17b is done. This is a release gate, not build work |

## 6. Parallel delivery lanes

One lane owns each file. Level actor writes are serialized through one editor
lane so two lanes cannot add or move props at the same time.

| Lane | Owns | Work |
|---|---|---|
| Spec and status | `docs/level-spec.md` | Keep this contract current; no gameplay claims |
| Court 01 | Court 01 level actors only | Add one far-wall landmark; run the court 01 checks and renders |
| Courts 02–05 | `docs/court-art-02-05.md` | Keep per-court art tables and check results |
| Courts 06–10 | `docs/court-art-06-10.md` | Keep per-court art tables and check results |
| Evidence and QA | `docs/tasklist.md`, `docs/spec-task-board.md` | Update statuses and run `bun run check`, `bun run court-check-all` and `bun run detail-bounds` |
| Live visual | No file | Run L-09, L-11 and L-13–L-16 when a client works |

## 7. Evidence

- `bun run check`: **78 tests pass, 480 expectations**. This covers static docs
  and the companion server, not the live level.
- `bun run court-check-all`: **10/10 courts 01–10 pass** the live bounds check.
  Court 04 reports five 5 uu ground-plane overlaps from the pond plane. Its
  second stage, `bun run detail-bounds`, checks **70 of 70 detail props in all
  10 courts**, including court 06's three detail props, and fails on a count
  change. All are inside, clear of both pads and the spawn line. The per-court
  detail check also reports 0 cover overlaps. The detail
cull read back 84 of 84 at 9000. A hub view shows the two flags; a closer south
view shows the new pot and an east view shows the new bench. The other pots and
four flowerbeds are small or low. Hub detail sits 238–1119 uu from the nearest
pad.
- 10 point lights were placed and saved. One light per court is at the centre,
  Z 2800, with a distinct tint, 100% intensity and size, shadows off.
- 10 of 10 entrance signs match the court names. All 10 faces and both gold
  shades were viewed in 1920x1080 editor renders on 10 Dec. The four low signs
  (01, 03, 04, 05) were raised to Z 1291 and moved to the south wall.
- Enclosure traces: every court pair and every court-to-hub line hit a wall at
  Z 1300 and Z 1600. The live court walls are 900 uu tall (Z 1000–1900), not
  2000 uu. Each spawn line is blocked at eye height by the base centre cover.
- Spawn-A and spawn-B editor renders were viewed for all 10 courts. They use
  editor daylight, not live game lighting.
- The hub has 8 start pads, 24 overflow pads, one Challenge Board and four
  training targets. A hub HUD view exists; the board and training range are not
  reviewed.
- The play-in client connected on 10 December 2026 after the local install
  service was restored on port 35783. Three 1920x1080 captures show court 01,
  court 02 and the hub warmup HUD; the client patch finished with
  `NumFailedDownloads: 0` and the new log has no `localhost:35783` errors.
  Courts 03–10 live views now exist (800x450, 10 Dec); a live sign view and the spawn release are unviewed. See [`live-lighting-review.md`](live-lighting-review.md).

## 8. Design layer, closed 13 December

The 12 December layer is outside the 20/20 build and the nine gates. It adds
no actor and makes no live claim. **The static design is frozen.** The six
final decisions cover court 01 clutter, the 3 × 2 subset, the night palette,
high ground, the hub path and lanes, and the cover caps. See
[`level-final.md`](level-final.md).

| Idea | Result | Status |
|---|---|---|
| Two-human route record | Six-waypoint sheet and heatmap schema | Live blocked |
| Free-space probe | Read-only probe; 3 courts × 2 low props; 0 saved | Live blocked |
| Lane and sightline map | Court atlas and per-court table | Design done; live measure open |
| Cover budget | 60 / 8 / 80 caps; all 10 pass the saved record | Design done |
| Fight feature per court | Ten features on existing props | Design done |
| Hub first minute | Five beats and a distance model | Design done; live walk open |
| Night cover | Tint model 4 pass / 6 review; scorecard blank | Live blocked |
| Court 01 cleanup | Four candidates reviewed; all kept; 0 actors changed | Final static; closed |
| Playtest heatmap | CSV writer and summary; 0 samples | Live blocked |
| High ground and fall risk | Static table; live top check open | Design done |

The measured tools are read-only and need RapidHub. The six hub pieces are
The 21 detail props are the newest extra actors; the six hub pieces remain.
The 50 court cover pieces stay descoped. Full
record: [`level-next-layer.md`](level-next-layer.md).

## 9. Do not claim

- No live sign view and no spawn-release view. Court 01 and court 02 1080p lighting, courts 03–10 800x450 lighting and the hub HUD were viewed. The per-court point tint is not isolated in live views. See [`live-lighting-review.md`](live-lighting-review.md).
- No two-human duel, season or career persistence, or 32-player performance.
- No measured full cook, post-cut frame time or uptime. The latest publish memory is 34.3 MiB of 300 MiB; it predates the 6 hub cover, 21 detail and 14 skyline actors. The stored frame samples are not a post-cut result.
- No six-shot screenshot set, trailer or Creator Portal submission; three live captures exist.
- No human art review, and no cross-court bullet-path test.
- Court 01 and court 02 static designs and editor cover reviews are complete; their live release checks are not.
