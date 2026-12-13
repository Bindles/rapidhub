# Court dressing — courts 02–10

Added in the live UEFN project on 9 December 2026 with
`EditorToolset.LevelToolset.AddToSceneFromAsset`. All props come from assets
already in the project. The prefab paths are under `/CR_Legacy`; the spawned
classes resolve under `/Game`. The level was saved actor by actor.

Courts 02–05 and 06–10 each had a first pass. A second pass added six far-wall
landmarks per court, plus a court 02 street front and two court 08 pieces. A 10 December window pass adds six façade windows in court 02. A 10 December
detail layer adds 53 court labels and 10 hub labels; a 13 December second pass
adds 17 court labels and 4 hub labels. Current theme totals are 106
props in 02–05 and 113 new props in 06–10; with the two existing Pit arches that
is 221 labels across the nine courts. Every court has a named theme, an entrance
sign and a passing bounds check. Spawn-A and spawn-B editor renders
were viewed for all 10 on 9 December 2026. Live lighting was viewed on
10 December for all 10 courts at 800×450 (court 01 and court 02 also at 1920×1080);
a live sign view and a human art review are still open. All 10 sign faces were
viewed in editor renders. See [`live-lighting-review.md`](live-lighting-review.md).

> A separate 56-piece cover and variety pass is split: **six hub cover pieces
> were applied and checked on 11 December 2026**; the 50 court pieces (20 cover,
> 10 signatures, 20 accents) are **descoped after 14 full and per-court applies
> were rolled back**. The court counts and placements below are the final base
> build and do not include either. See
> [`cover-variety-pass.md`](cover-variety-pass.md).

## Rules used

- Props stay inside the court walls. The 02–05 pass kept the smallest wall gap at about 40 uu; the 06–10 wall gaps are not tabulated.
- Every prop is at least 150 uu from both spawn pads. The overall smallest is
  186 uu, set by the court 09 antenna masts; the 02–05 pass minimum is 390 uu,
  set by `RH_Court_05_Ruin_Support_1`. Court 02 clears both pads by at least
  1023 uu.
- The spawn-to-spawn line stays clear: every prop taller than 150 uu is at
  least 250 uu from that line. The flat pond surface sits under it.
- The floor is at Z = 1000. Props stand on the floor unless the table says
  otherwise.
- First-pass additions are mirrored through the court centre where practical,
  so neither spawn gets new cover the other lacks. The second pass adds far-wall
  landmarks that are not mirrored; court 02's front is offset west. The
  spawn-pad and line checks still pass at both ends. Two first-pass exceptions:
  `RH_Court_05_Ruin_Support_2` is moved west and south to clear the B pad, and
  the barrel pair is 50 uu off its mirror.
- A thin floor plane is not cover. The checker reports an overlap with a
  plane 10 uu tall or less separately; court 04's 5 uu pond surface is the
  only case.
- The `line` figure in the check lines is the all-prop minimum unless it is
  marked `tall`; the 250 uu rule applies only to props taller than 150 uu.
- Spawn-A and spawn-B editor renders were viewed for all 10. The renders use
  editor daylight, not live game lighting. Bounds and clearances were checked; a
  human art review and a live-session lighting check are still open.

## Detail layer — 10 December 2026

Live update, 13 December 2026: the table below is the live layer after the
second pass (70 court detail props, 14 hub, 84 total). The prose describes the
10 December build. See [`detail-pass-2.md`](detail-pass-2.md).

The 10 December layer left 63 detail actors after the render review and the
polish pass; the 13 December pass adds 21. It removed
the court 01, 04 and 07 flags and two court 06 pots. The final pass adds one
court 01 open pot, one court 04 snow mound, one court 02 bench and two hub pots.
A final polish pass adds one near-spawn accent in courts 02-05 and 07-10. The court 06 trial bed
and the court 01 open bed were rejected for overlap. They use the flagpole, satellite dish, large pottery,
campfire, flowerbed 05/10, potted flower 02, bench and sandbag assets already in the
project. The layer sits at open wall centres and near-field grass, not on the
centre cover or the spawn-to-spawn line. A follow-up moves the court 01 open pot
to -14950,12300 and the court 06 flowerbed to -14950,-1250, in clear grass on
the right of each spawn-A view.

A 10 December hub polish adds `RH_Hub_Detail_Bench_W` and
`RH_Hub_Detail_Pot_S`. The bench is at `(-804, 350, 1000)`, 104 × 300 × 117,
yaw 90; it reads 9000 draw distance in the 13 December cull check. The
pot is at `(-300, -1200, 999)`, 116 × 88 × 142. The hub therefore has 14
detail props and the total is 84 after the second pass.

| Court | Detail props | Detail mix | Final actors |
|---|---:|---|---:|
| 01 | 6 | 3 potted flowers, 1 flowerbed, 2 crates | 72 |
| 02 | 8 | 1 flag, 2 flowerbeds, 1 potted flower, 2 benches, 2 crates | 79 |
| 03 | 8 | 1 flag, 5 barrels, 2 crates | 46 |
| 04 | 7 | 2 dishes, 1 campfire, 1 snow mound, 1 snowbank, 2 snow piles | 44 |
| 05 | 8 | 4 pottery, 2 sandbags, 1 campfire, 1 flag | 48 |
| 06 | 3 | 1 flowerbed, 2 jungle plants | 52 |
| 07 | 6 | 6 crates; flag removed after overlap | 48 |
| 08 | 8 | 1 flag, 4 crates, 3 barrels | 53 |
| 09 | 8 | 2 dishes, 2 potted flowers, 1 flag, 3 AC units | 53 |
| 10 | 8 | 1 flag, 4 pottery, 2 crates, 1 campfire | 52 |
| Hub | 14 | 2 flags, 4 flowerbeds, 3 pots, 3 benches, 2 crates | base unchanged |
| Total | 84 | | |

- Labels are `RH_Court_XX_Detail_*` and `RH_Hub_Detail_*`. They are outside the
  270-prop theme and natural label sets, so `level-cull` and `level-shadows`
  still cover exactly the old 270 props. The detail props keep the performance
  flags set at placement: `lDMaxDrawDistance = 9000`, cast shadow off and
  dynamic indirect light off. The detail cull set read back 84 of 84 at 9000, with
  shadows and dynamic indirect off, on 13 December.
- `bun run detail-bounds` checks every detail prop in all 10 courts in one
  read-only pass: **70 of 70 pass** (01 6, 02 8, 03 8, 04 7, 05 8, 06 3, 07 6,
  08 8, 09 8, 10 8). It also fails if a court no longer has its final count.
  Every prop is inside the walls and at least 150 uu from both spawn pads;
  every prop taller than 150 uu is at least 250 uu off the spawn line. It is
  the second stage of `bun run court-check-all`, so the normal live check runs
  it. Separate per-court `court-check.js` detail runs report 0 cover overlaps
  and 0 strays; `detail-bounds` does not check overlaps. The hub has no
  automated court check.
- Spawn-A renders for all 10 courts, spawn-B renders for 01, 05, 07 and 09,
  and one hub view were viewed from 960×540 editor captures on 10 December,
  mostly at 1280×720; the final 01 and 06 A views were rechecked at 800×450. The 05, 07 and 09 B views were taken before the final flag moves;
  the final detail is in the A views. The flags read clearly in courts 03, 05, 08,
  09 and 10; the court 02 flag is small at the far wall; court 07 has no flag
  because the final positions overlapped cover. The court 04 pole and court 01
  flag were removed; the court 05 vase was moved out of the spawn foreground; the
  two court 06 pots were removed because a column hid them, and one flowerbed
  replaced them. The court 02 bench and court 04 snow mound read in the A views.
  The final polish pieces read in all 10 A views: bench 02, barrel 03, snowbank
  04, pottery 05, crate 07, barrel 08, AC 09 and pottery 10. The court 01 open pot
  and the court 06 flowerbed now read in clear grass on the right of their
  spawn-A views. The hub view reads the
  two flags; the new pot reads in the foreground of a closer south view, and the
  new bench reads from the east. The other pots and four flowerbeds are small or
  low. Hub detail sits 238–1119 uu from the nearest pad. This is editor daylight, not live lighting.
  No human art review yet.

## Spawn-A and spawn-B render check

`bun tools/court-shots.js hub` renders the hub from the south edge.
`bun tools/court-shots.js <court> 960 540 a` renders a 960x540 offscreen view
from spawn A; use `b` for spawn B. The files are `.review/court-<court>-a.png`
and `.review/court-<court>-b.png`; `all` renders all ten. The renders use editor
daylight, not live game lighting. Both sets were viewed on 9 December 2026; they
are temporary and are not committed.

## Court 02 — Tilted Block (51 theme props; 79 actors total)

The table below is the 33-prop first pass. The second pass adds six far-wall
pieces and six front panels; a large sign that floated above the wall was
removed. A third pass adds six Agency façade windows, one on each storey of
both street façades. Current total: 51 theme props, 79 actors; eight of the 79
are the detail-layer flag, two flowerbeds, potted flower, bench, polish bench
and two second-pass crates. See
[`court-art-02-05.md`](court-art-02-05.md).

Two three-storey street façades stand against the long walls. Each façade is
three columns of three `Agency_BrokenWall_Btm` panels: 12.3 m wide, 11.5 m tall,
with the top at Z = 2152. The panels are thin shells (82 uu), not enterable
buildings, so the court reads as a street front, not a climbable block. The
street props are `NeoTilted` pieces, a dumpster and a trash pile.

The east façade is the exact 180-degree mirror of the west one about the court
centre (-4250, 13500): every clearance is the same at both ends. Both entrance
signs sit 17 uu off the façade face. Two antenna masts, one per side, stand
behind each block.

The six windows use the existing Agency façade assets: `Agency_Facade_Window_Btm_02`
on each ground floor and `Agency_Facade_Window_Mid` on each middle and top
floor. Their shell depth is scaled to 10%, so each pane sits 5–9 uu in front of
the wall face and adds no cover. The west column is at Y = 14556 and the east
at Y = 12444, mirrored about the court centre; both clear the building signs by
4 uu.

| Actor | Asset | Position (X, Y, Z) | Yaw |
|---|---|---|---|
| `RH_Court_02_Block_W1_Low` | `Agency_BrokenWall_Btm` | -7089, 13951, 1000 | 90 |
| `RH_Court_02_Block_W1_Mid` | `Agency_BrokenWall_Btm` | -7089, 13951, 1384 | 90 |
| `RH_Court_02_Block_W1_Top` | `Agency_BrokenWall_Btm` | -7089, 13951, 1768 | 90 |
| `RH_Court_02_Block_W2_Low` | `Agency_BrokenWall_Btm` | -7089, 14361, 1000 | 90 |
| `RH_Court_02_Block_W2_Mid` | `Agency_BrokenWall_Btm` | -7089, 14361, 1384 | 90 |
| `RH_Court_02_Block_W2_Top` | `Agency_BrokenWall_Btm` | -7089, 14361, 1768 | 90 |
| `RH_Court_02_Block_W3_Low` | `Agency_BrokenWall_Btm` | -7089, 14771, 1000 | 90 |
| `RH_Court_02_Block_W3_Mid` | `Agency_BrokenWall_Btm` | -7089, 14771, 1384 | 90 |
| `RH_Court_02_Block_W3_Top` | `Agency_BrokenWall_Btm` | -7089, 14771, 1768 | 90 |
| `RH_Court_02_Block_E1_Low` | `Agency_BrokenWall_Btm` | -1411, 13049, 1000 | 270 |
| `RH_Court_02_Block_E1_Mid` | `Agency_BrokenWall_Btm` | -1411, 13049, 1384 | 270 |
| `RH_Court_02_Block_E1_Top` | `Agency_BrokenWall_Btm` | -1411, 13049, 1768 | 270 |
| `RH_Court_02_Block_E2_Low` | `Agency_BrokenWall_Btm` | -1411, 12639, 1000 | 270 |
| `RH_Court_02_Block_E2_Mid` | `Agency_BrokenWall_Btm` | -1411, 12639, 1384 | 270 |
| `RH_Court_02_Block_E2_Top` | `Agency_BrokenWall_Btm` | -1411, 12639, 1768 | 270 |
| `RH_Court_02_Block_E3_Low` | `Agency_BrokenWall_Btm` | -1411, 12229, 1000 | 270 |
| `RH_Court_02_Block_E3_Mid` | `Agency_BrokenWall_Btm` | -1411, 12229, 1384 | 270 |
| `RH_Court_02_Block_E3_Top` | `Agency_BrokenWall_Btm` | -1411, 12229, 1768 | 270 |
| `RH_Court_02_Dumpster` | `Athena_Prop_Utility_Dumpster_01` | -7050, 13450, 1000 | 0 |
| `RH_Court_02_Trash_Can_1` | `Prop_Utility_TrashCan_01_CP` | -7300, 13420, 1000 | 0 |
| `RH_Court_02_Trash_Pile` | `TrashPile_01_CP` | -6900, 13150, 1002 | 0 |
| `RH_Court_02_Bench_1` | `NeoTilted_Bench_01` | -7050, 12900, 1000 | 90 |
| `RH_Court_02_AC_1` | `NeoTilted_AC_Unit` | -6900, 13720, 1000 | 0 |
| `RH_Court_02_Antenna_Bottom` | `NeoTilted_Antenna_01_Bottom` | -7000, 15500, 1010 | 0 |
| `RH_Court_02_Antenna_Middle` | `NeoTilted_Antenna_01_Middle` | -7000, 15500, 1914 | 0 |
| `RH_Court_02_Sign_1` | `NeoTilted_BuildingSign_01` | -7030, 14105, 1620 | 90 |
| `RH_Court_02_Sign_2` | `NeoTilted_BuildingSign_02` | -7030, 13900, 1800 | 90 |
| `RH_Court_02_Bench_2` | `NeoTilted_Bench_01` | -1450, 14100, 1000 | 270 |
| `RH_Court_02_AC_2` | `NeoTilted_AC_Unit` | -1600, 13280, 1000 | 180 |
| `RH_Court_02_Sign_3` | `NeoTilted_BuildingSign_01` | -1470, 12895, 1620 | 270 |
| `RH_Court_02_Trash_Can_2` | `Prop_Utility_TrashCan_01_CP` | -1200, 13580, 1000 | 180 |
| `RH_Court_02_Antenna_2_Bottom` | `NeoTilted_Antenna_01_Bottom` | -1500, 11500, 1010 | 180 |
| `RH_Court_02_Antenna_2_Middle` | `NeoTilted_Antenna_01_Middle` | -1500, 11500, 1914 | 180 |

### Façade windows

The six window actors, exact asset variants and positions are listed in
[`court-art-02-05.md`](court-art-02-05.md).

Each mast is 1424 uu tall from base to middle top (Z 1002 to 2426), with an
8 uu seam between its two parts.

The focused check includes the six `Window` labels and the existing cover and
sign labels: `bun tools/court-check.js 02 'RH_Court_02_(Block|Dumpster|Trash|Bench|AC|Antenna|Sign_|Window)'`.
It passes 51 of 51 and reports 79 total actors (51 theme, 6 windows, a sign, a light and the 8 detail-layer props).

| Check | Result |
|---|---|
| New actors found by label | 51 of 51 |
| Inside the court walls | 51 of 51 |
| Spawn-pad gap >= 150 uu | 51 of 51 (minimum 1023 at both ends) |
| Tall props >= 250 uu off the spawn line | 51 of 51 (minimum 1223) |
| Prop-to-prop and prop-to-base overlap | 0 |
| Mirror: first-pass façades and window columns are mirrored; the second-pass front is offset west | first pass and windows |
| Leftover staging actors (`RH_T_`, `RH_TEST_`) | 0 |
| `SaveActor` returned no error | 51 of 51 |

## Court 03 — Container Yard (18 theme props; 46 actors total)

The second pass adds six far-wall containers; current total: 18 theme props,
46 actors, including eight detail-layer props. See [`court-art-02-05.md`](court-art-02-05.md).

| Actor | Asset | Position (X, Y, Z) | Scale |
|---|---|---|---|
| `RH_Court_03_Container_1` | Shipping container, closed | 2500, 15850, 1000.5 | 1 |
| `RH_Court_03_Container_2` | Shipping container, closed | 2500, 15850, 1295.4 | 1 |
| `RH_Court_03_Container_3` | Shipping container, closed | 6000, 11150, 1000.5 | 1 |
| `RH_Court_03_Container_4` | Shipping container, open | 6000, 11150, 1295.4 | 1 |
| `RH_Court_03_Container_5` | Shipping container, weathered | 7150, 13000, 1000.5 | 1 |
| `RH_Court_03_Container_6` | Shipping container, closed | 1350, 14000, 1000.5 | 1 |
| `RH_Court_03_Barrel_1` | `Storage_OilDrum_Barrel_1` | 6500, 11300, 1000 | 1 |
| `RH_Court_03_Barrel_2` | `Storage_OilDrum_Barrel_1` | 2000, 15750, 1000 | 1 |
| `RH_Court_03_Crate_1` | `Athena_Prop_Storage_Crate02` | 6900, 13500, 1000 | 1 |
| `RH_Court_03_Crate_2` | `Athena_Prop_Storage_Crate02` | 1600, 13500, 1000 | 1 |
| `RH_Court_03_Container_7` | Shipping container, open | 3400, 12000, 1000.5 | 1 |
| `RH_Court_03_Container_8` | Shipping container, open | 5100, 15000, 1000.5 | 1 |

`Container_2` sits on `Container_1`; `Container_4` sits on `Container_3`.
Containers 7 and 8 are a mirrored pair inside the yard, so the court has tight
lanes around the centre cover, not only wall decoration.

## Court 04 — Frozen Pond (17 theme props; 44 actors total)

The second pass adds six snow and pine pieces; current total: 17 theme props,
44 actors, including seven detail-layer props (two dishes, one campfire, one
snow mound, one snowbank and two second-pass snow piles). See [`court-art-02-05.md`](court-art-02-05.md).

| Actor | Asset | Position (X, Y, Z) | Scale |
|---|---|---|---|
| `RH_Court_04_Pond_Surface` | `Apollo_Winter_SnowPile_01` | 12750, 13500, 1000 | 5.5, 4.0, 0.1 |
| `RH_Court_04_Pond_Bank_1` | `Apollo_Winter_SnowPile_01` | 11800, 12500, 1000 | 1.6, 1.2, 1 |
| `RH_Court_04_Pond_Bank_2` | `Apollo_Winter_SnowPile_01` | 13700, 14500, 1000 | 1.6, 1.2, 1 |
| `RH_Court_04_Snow_Ridge_1` | `Apollo_Winter_SnowPile_01` | 11500, 15950, 1000 | 4.0, 0.55, 1.6 |
| `RH_Court_04_Snow_Ridge_2` | `Apollo_Winter_SnowPile_01` | 14000, 15950, 1000 | 4.0, 0.55, 1.6 |
| `RH_Court_04_Snow_Ridge_3` | `Apollo_Winter_SnowPile_01` | 11500, 11050, 1000 | 4.0, 0.55, 1.6 |
| `RH_Court_04_Snow_Ridge_4` | `Apollo_Winter_SnowPile_01` | 14000, 11050, 1000 | 4.0, 0.55, 1.6 |
| `RH_Court_04_Snow_Mound_1` | `Apollo_Winter_SnowPile_01` | 10600, 15800, 1000 | 0.9, 0.8, 1.2 |
| `RH_Court_04_Snow_Mound_2` | `Apollo_Winter_SnowPile_01` | 14900, 11200, 1000 | 0.9, 0.8, 1.2 |
| `RH_Court_04_Pine_1` | `Athena_LargePine_01` | 15400, 11800, 1047.6 | 0.6 |
| `RH_Court_04_Pine_2` | `Athena_LargePine_01` | 10100, 15200, 1047.6 | 0.6 |

The pond is a flat, snow-covered surface, not a blue ice sheet: the project
has no flat ice-pond asset. The pines are scaled to 60 percent.

## Court 05 — Desert Ruins (20 theme props; 48 actors total)

The second pass adds six far-colonnade pieces; current total: 20 theme props,
48 actors, including eight detail-layer props. See [`court-art-02-05.md`](court-art-02-05.md).

| Actor | Asset | Position (X, Y, Z) | Scale |
|---|---|---|---|
| `RH_Court_05_Ruin_Column_1` | `Coliseum_Column_02` | -10000, -8400, 1000 | 1.2 |
| `RH_Court_05_Ruin_Column_2` | `Coliseum_Column_02` | -15500, -4600, 1000 | 1.2 |
| `RH_Court_05_Ruin_Arch_1` | `Coliseum_Arch_01_Half` | -14000, -8700, 1000 | 1.6 |
| `RH_Court_05_Ruin_Arch_2` | `Coliseum_Arch_01_Half` | -11500, -4300, 1000 | 1.6 |
| `RH_Court_05_Ruin_Support_1` | `Coliseum_Arch_01_Half_Support` | -15100, -9000, 1000 | 1.6 |
| `RH_Court_05_Ruin_Support_2` | `Coliseum_Arch_01_Half_Support` | -10679.2, -4100, 1000 | 1.6 |
| `RH_Court_05_Skeleton_1` | `Prop_Desert_Skeleton_03` | -10024.6, -7519.5, 1053 | 1 |
| `RH_Court_05_Skeleton_2` | `Prop_Desert_Skeleton_03` | -15224.6, -7119.5, 1053 | 1 |
| `RH_Court_05_DeadTree_1` | `Pretzel_Arid_Desert_DeadTree_01` | -15000, -6500, 1000.5 | 1.5 |
| `RH_Court_05_DeadTree_2` | `Pretzel_Arid_Desert_DeadTree_01` | -10500, -6500, 1000.5 | 1.5 |
| `RH_Court_05_Sand_Mound_1` | `CP_AridDunes_Small_Straight` | -14012, -8200, 1064 | 2.0, 1.5, 1 |
| `RH_Court_05_Sand_Mound_2` | `CP_AridDunes_Small_Straight` | -12512, -4800, 1064 | 2.0, 1.5, 1 |
| `RH_Court_05_Tumbleweed_1` | `CP_Prop_Plant_Desert_Tumbleweed_01` | -14196.8, -8903.75, 1005.5 | 1 |
| `RH_Court_05_Tumbleweed_2` | `CP_Prop_Plant_Desert_Tumbleweed_01` | -11296.8, -4103.75, 1005.5 | 1 |

The sand mounds are low dune pieces (64 uu tall). The skeletons sit on the
floor with their pivot offset.

## Verified — courts 03-05

| Check | Result |
|---|---|
| New actors found by label | 55 of 55 |
| Inside the court walls | 55 of 55 |
| Base at or above the floor | 55 of 55 |
| Spawn-pad gap >= 150 uu | 55 of 55 (minimum 231) |
| Tall props >= 250 uu off the spawn line | 55 of 55 |
| Prop-to-prop overlap with old cover | 0 cover overlaps; 5 ground-plane overlaps reported (court 04 pond plane) |
| Test and staging actors left | 0 |

`bun run court-check-all` passes all ten theme/cover sets for courts 01–10. Court 04
reports the five pond-plane overlaps as ground-plane overlaps, not cover.

## Court 06 — Jungle Temple (52 actors)

23 new props (17 first pass + 6 second pass): four columns, two half arches,
three vine walls, six jungle plants, two ivy pieces and six far-wall temple
pieces. The base trees, grass and rocks stay. The new stone and plants sit in
the clear north-east and east lanes. The detail layer adds one flowerbed and two second-pass plants in the near
field east of spawn A, at -14950,-1250, for 52 actors. It reads in open grass in
the spawn-A view.

`bun tools/court-check.js 06 'RH_Court_06_Jungle_'`: **23 of 23 inside, minimum
pad gap 157, tall minimum line gap 264 (all-prop 62), 0 overlaps, 0 strays**.
Full tables:
[`court-06-pass.md`](court-06-pass.md) and
[`court-art-06-10.md`](court-art-06-10.md).

## Court 07 — Bunker (48 actors)

20 new props (14 first pass + 6 second pass): two cell-wall runs with doorways,
two open containers, four crates, two pipes and six far-wall bunker pieces. The
four forest props were removed; the two rocks stay as rubble. The two
pre-existing `BunkerDoor_A/B` sit about 15 uu into the floor; that is unchanged.
The detail layer adds three crates, a polish crate and two second-pass crates,
for 48 actors; the flag was removed because every clear position overlapped
cover.

`bun tools/court-check.js 07 'RH_Court_07_Bunker_'`: **20 of 20 inside, minimum
pad gap 258, minimum line gap 339, 0 overlaps, 0 strays**. Full tables:
[`court-07-pass.md`](court-07-pass.md) and
[`court-art-06-10.md`](court-art-06-10.md).

## Court 08 — Foundry (53 actors)

25 theme props (16 first pass + 8 second pass + one wall pipe): the two existing
shelves plus 23 new pieces — two catwalk plates, three dumpsters, seven shelves,
four barrels, five crates, a central container and an industrial wall pipe. The
four forest props were removed; rocks stay as debris. The detail layer adds one
flag, four crates, a polish barrel and two second-pass barrels, for 53 actors.

`bun tools/court-check.js 08 'RH_Court_08_Foundry'`: **25 of 25 inside, minimum
pad gap 252, all-prop minimum line gap 325 (tall 393), 0 overlaps, 0 strays**.
Full tables:
[`court-08-pass.md`](court-08-pass.md) and
[`court-art-06-10.md`](court-art-06-10.md).

## Court 09 — Rooftops (53 actors)

23 new props (17 first pass + 6 second pass): two antenna masts (four parts),
six AC units, three building signs, four crates and six far-wall rooftop pieces.
The four forest props were removed; the two rocks stay as roof rubble. Each mast
is 1424 uu tall. The detail layer adds two dishes, two potted flowers, one flag, one polish AC
unit and two second-pass AC units, for 53 actors.

`bun tools/court-check.js 09 'RH_Court_09_Roof_'`: **23 of 23 inside, minimum
pad gap 186, minimum line gap 663, 0 overlaps, 0 strays**. Full tables:
[`court-09-pass.md`](court-09-pass.md) and
[`court-art-06-10.md`](court-art-06-10.md).

## Court 10 — The Pit (52 actors)

24 labels (22 new + 2 existing arches): six columns, two half arches, two
shipping containers, two crates, two barrels, two stone blocks and six far-wall
pit pieces. The four forest props were removed; rocks stay as pit rubble. The
two existing `PitArch_A/B` stay in place. The detail layer adds one flag, four
pottery, two crates and one campfire, for 52 actors.

`bun tools/court-check.js 10 'RH_Court_10_Pit'`: **24 of 24 labels (22 new plus
the two existing arches), minimum pad gap 420, minimum line gap 763, 0
overlaps, 0 strays**. Full tables: [`court-10-pass.md`](court-10-pass.md) and
[`court-art-06-10.md`](court-art-06-10.md).

## Court lighting (B-07)

One point light per court was placed at the court centre on 9 December 2026.
The device is `PID_Device_PointLight`. Each light uses a theme tint, 100%
intensity, 100% size, shadows off, reflection intensity 0, constant rhythm and
always on. The device has no separate attenuation-radius option; size 100% is
the range control. The kit's 4000 lm / 3000 uu target cannot be entered as a
number.

| Court | Label | Tint (R, G, B) | Centre (X, Y, Z) |
|---:|---|---|---|
| 01 | `RH_Court_01_PointLight` | 1.00, 0.93, 0.82 | -12750, 13500, 2800 |
| 02 | `RH_Court_02_PointLight` | 1.00, 0.80, 0.55 | -4250, 13500, 2800 |
| 03 | `RH_Court_03_PointLight` | 0.82, 0.90, 1.00 | 4250, 13500, 2800 |
| 04 | `RH_Court_04_PointLight` | 0.65, 0.85, 1.00 | 12750, 13500, 2800 |
| 05 | `RH_Court_05_PointLight` | 1.00, 0.78, 0.55 | -12750, -6500, 2800 |
| 06 | `RH_Court_06_PointLight` | 0.72, 1.00, 0.82 | -12750, 0, 2800 |
| 07 | `RH_Court_07_PointLight` | 1.00, 0.72, 0.60 | -12750, 6500, 2800 |
| 08 | `RH_Court_08_PointLight` | 1.00, 0.78, 0.52 | 12750, -6500, 2800 |
| 09 | `RH_Court_09_PointLight` | 0.78, 0.86, 1.00 | 12750, 0, 2800 |
| 10 | `RH_Court_10_PointLight` | 1.00, 0.78, 0.72 | 12750, 6500, 2800 |

`SetClassicDeviceOption` and `SaveActor` returned success for every light. The
tints are settings, not a visual review. The client connected on 10 December
2026. On 10 December the island **Time of Day** was set from `DEFAULT` to
**10:00 PM** (`Hour22`), saved and read back. Court 01 and court 02 spawn A were
viewed live at 1920x1080 in blue night light with no dark spawn. Courts 03–10
were viewed live at 800×450 on 10 December (both request points; both 07
requests resolved to the centre, with no separate B court view). All 10 are
readable with no dark spawn under the original variable skies; the fixed-night
recheck covers 03/10. Two follow-up views (court 03 A and court 10 A) both show
the same 10:00 PM sky and are readable. The point tint
cannot be isolated from the night ambient; B-07 stays partial for that reason.
See [`live-lighting-review.md`](live-lighting-review.md).

## Removed from the base kit (32 actors)

The old forest kit did not match the non-forest names, so its pines and grass
were deleted from courts 02–05 and 07–10:

| Court | Removed actors |
|---|---|
| 02 | `Tree_1`, `Tree_1m`, `Grass_1`, `Grass_1m` |
| 03 | `Tree_1`, `Tree_1m`, `Grass_1`, `Grass_1m` |
| 04 | `Tree_1`, `Tree_1m`, `Grass_1`, `Grass_1m` |
| 05 | `Tree_1`, `Tree_1m`, `Grass_1`, `Grass_1m` |
| 07 | `Tree_1`, `Tree_1m`, `Grass_1`, `Grass_1m` |
| 08 | `Tree_1`, `Tree_1m`, `Grass_1`, `Grass_1m` |
| 09 | `Tree_1`, `Tree_1m`, `Grass_1`, `Grass_1m` |
| 10 | `Tree_1`, `Tree_1m`, `Grass_1`, `Grass_1m` |

Court 06 keeps its trees and grass. Rocks and the shared cover pieces stay.
Court 04 uses snow pines instead of the green base pines.

## Still open

- The second detail pass in [`detail-pass-2.md`](detail-pass-2.md) was applied and saved on 13 December 2026: 21 of 21 actors (17 court, 4 hub), live checks pass.
- All 10 courts have a theme pass and spawn-A and spawn-B editor renders. The renders use
  editor daylight. Live lighting was viewed for all 10 on 10 December at 800×450;
  a live sign view and a human art review are still open. All 10 sign faces were
  viewed in editor renders. See [`live-lighting-review.md`](live-lighting-review.md).
- Colors, silhouettes and scale still need a human review in the editor and a
  live session.
- Entrance signs exist for all 10 courts; see [`court-signs.md`](court-signs.md).
- The 10 point lights are placed and saved. Court 01 and court 02 were viewed at
  1920×1080; courts 03–10 were viewed at 800×450. All 10 are readable with no
  dark spawn. Time of Day is fixed to 10:00 PM; follow-up views of courts 03
  and 10 show the same night sky. Both 07 requests resolved to the centre with
  no separate B court view; the point tint is not isolated. A live sign view and
  a human art review remain open. See
  [`live-lighting-review.md`](live-lighting-review.md).
