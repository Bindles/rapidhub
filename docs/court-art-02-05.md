# Court art second pass — courts 02–05

Live UEFN project, 9 December 2026. This pass adds large far-wall landmarks so
each theme reads from spawn A. The base kit, existing theme props and signs were
not moved or deleted.

The art was checked by bounds and by an offscreen spawn-A render. It was **not
reviewed by a human**.

Each table lists only the pieces added in this pass; the check line covers all
theme props in the court. `minimum line gap` is the all-prop minimum unless it
is marked `tall`.

## Court 02 — Tilted Block (12 second-pass + 6 windows; 79 actors total)

A far-wall street front behind the centre cover, with two building signs and six front panels. A large sign that floated above the wall was removed after the render review. A 10 December pass adds six Agency façade windows to the two three-storey street façades.

| Actor | Asset | Position (X, Y, Z) | Yaw | Scale |
|---|---|---|---:|---:|
| `RH_Court_02_Block_Landmark_Low` | `Agency_BrokenWall_Btm` | -4000, 15950, 1000 | 180 | 1 |
| `RH_Court_02_Block_Landmark_Mid` | `Agency_BrokenWall_Btm` | -4000, 15950, 1384 | 180 | 1 |
| `RH_Court_02_Block_Landmark_Top` | `Agency_BrokenWall_Btm` | -4000, 15950, 1768 | 180 | 1 |
| `RH_Court_02_Sign_Landmark_1` | `NeoTilted_BuildingSign_01` | -5000, 15950, 1600 | 180 | 1 |
| `RH_Court_02_Sign_Landmark_2` | `NeoTilted_BuildingSign_02` | -3000, 15950, 1600 | 180 | 1 |
| `RH_Court_02_Block_Landmark_AC` | `NeoTilted_AC_Unit` | -3500, 15800, 1000 | 180 | 1 |
| `RH_Court_02_Block_Landmark_Front_W_Low` | `Agency_BrokenWall_Btm` | -4564, 16050, 1000 | 180 | 1 |
| `RH_Court_02_Block_Landmark_Front_W_Mid` | `Agency_BrokenWall_Btm` | -4564, 16050, 1384 | 180 | 1 |
| `RH_Court_02_Block_Landmark_Front_W_Top` | `Agency_BrokenWall_Btm` | -4564, 16050, 1768 | 180 | 1 |
| `RH_Court_02_Block_Landmark_Front_E_Low` | `Agency_BrokenWall_Btm` | -3744, 16050, 1000 | 180 | 1 |
| `RH_Court_02_Block_Landmark_Front_E_Mid` | `Agency_BrokenWall_Btm` | -3744, 16050, 1384 | 180 | 1 |
| `RH_Court_02_Block_Landmark_Front_E_Top` | `Agency_BrokenWall_Btm` | -3744, 16050, 1768 | 180 | 1 |

### Façade windows

| Actor | Asset | Position (X, Y, Z) | Yaw | Scale (X, Y, Z) |
|---|---|---|---:|---|
| `RH_Court_02_Window_W_Btm` | `Agency_Facade_Window_Btm_02_08898b03` | -7040, 14556, 1000 | 90 | 1, 0.1, 1 |
| `RH_Court_02_Window_W_Mid` | `Agency_Facade_Window_Mid_0eb33db1` | -7040, 14556, 1384 | 90 | 1, 0.1, 1 |
| `RH_Court_02_Window_W_Top` | `Agency_Facade_Window_Mid_02345a01` | -7040, 14556, 1768 | 90 | 1, 0.1, 1 |
| `RH_Court_02_Window_E_Btm` | `Agency_Facade_Window_Btm_02_12831605` | -1460, 12444, 1000 | 270 | 1, 0.1, 1 |
| `RH_Court_02_Window_E_Mid` | `Agency_Facade_Window_Mid_0741e146` | -1460, 12444, 1384 | 270 | 1, 0.1, 1 |
| `RH_Court_02_Window_E_Top` | `Agency_Facade_Window_Mid_172a35d6` | -1460, 12444, 1768 | 270 | 1, 0.1, 1 |

The 10% depth scale keeps each pane 5–9 uu in front of its wall face, so the
windows add no cover. The west column is at Y = 14556 and the east at
Y = 12444, mirrored about the court centre and 4 uu clear of the building
signs.

`bun tools/court-check.js 02 'RH_Court_02_(Block|Dumpster|Trash|Bench|AC|Antenna|Sign_|Window)'`:
**PASS, 51 of 51 inside, minimum pad 1023, minimum line 1223, 0 cover
overlaps, 0 ground-plane overlaps, 0 strays**. The check includes the six
window labels; 79 actors are in the court. Eight detail-layer props (one flag,
two flowerbeds, one potted flower, two benches and two second-pass crates) are
outside this theme check and pass their own `RH_Court_02_Detail_` check.

Render: `bun tools/court-shots.js 02 960 540 a` and `b` were viewed at 960×540, plus close-ups of both window façades; none are committed.

## Court 03 — Container Yard (6 new; 46 actors total)

A stacked far-wall yard. One extra container was placed at the west side to
break the centre silhouette.

| Actor | Asset | Position (X, Y, Z) | Yaw | Scale |
|---|---|---|---:|---:|
| `RH_Court_03_Container_Landmark_1` | `..._Open_A_ab93b939` | 4500, 15900, 1000 | 0 | 1 |
| `RH_Court_03_Container_Landmark_2` | `..._Open_A_c0019778` | 5500, 15900, 1000 | 0 | 1 |
| `RH_Court_03_Container_Landmark_3` | `..._Open_B_50170800` | 5500, 15900, 1295 | 0 | 1 |
| `RH_Court_03_Container_Landmark_4` | `..._2bfba750` | 4500, 15200, 1000 | 90 | 1 |
| `RH_Court_03_Container_Landmark_5` | `..._47b7f111` | 6500, 15900, 1000 | 0 | 1 |
| `RH_Court_03_Container_Landmark_6` | `..._4d3e43e8` | 6500, 15900, 1295 | 0 | 1 |

`bun tools/court-check.js 03 'RH_Court_03_(Container|Barrel|Crate)'`: **PASS,
18 of 18 inside, minimum pad 231, minimum line 581, 0 cover overlaps, 0
ground-plane overlaps, 0 strays**.

Render: `bun tools/court-shots.js 03` (720×405; viewed, not committed).

## Court 04 — Frozen Pond (6 new net; 44 actors total)

Tall pines and snow shapes at the far wall and both sides. The first snow bank
(`..._Bank_1`) was removed because it overlapped Rock_2 and Wing-1. A third
snow mound replaced it.

| Actor | Asset | Position (X, Y, Z) | Yaw | Scale |
|---|---|---|---:|---:|
| `RH_Court_04_Pine_Landmark_1` | `Athena_LargePine_01` | 12750, 14500, 1072 | 0 | 0.9 |
| `RH_Court_04_Snow_Landmark_Ridge` | `Apollo_Winter_SnowPile_01` | 12750, 15950, 1000 | 0 | 5.0, 0.55, 1.6 |
| `RH_Court_04_Snow_Landmark_Pillar` | `Apollo_Winter_SnowPile_Pillar_01` | 12750, 15200, 1002 | 0 | 1 |
| `RH_Court_04_Snow_Landmark_Bank_2` | `Apollo_Winter_SnowPile_02` | 14900, 13900, 1000 | 0 | 1.6, 1.2, 1 |
| `RH_Court_04_Snow_Landmark_Mound` | `Apollo_Winter_SnowPile_02` | 13500, 15000, 1000 | 0 | 0.9, 0.8, 1.2 |
| `RH_Court_04_Snow_Landmark_Mound_2` | `Athena_Prop_Winter_SnowPile2` | 13500, 15400, 1000 | 0 | 0.9, 0.8, 1.2 |

`bun tools/court-check.js 04 'RH_Court_04_(Pond|Snow|Pine)'`: **PASS, 17 of 17
inside, minimum pad 668, minimum line 234, 0 cover overlaps, 5 ground-plane
overlaps, 0 strays**. The five ground-plane overlaps are the flat pond surface
with the centre cover, two rocks, and the new pine. They are not cover
collisions.

Render: `bun tools/court-shots.js 04` (720×405; viewed, not committed).

## Court 05 — Desert Ruins (6 new; 48 actors total)

A far colonnade of columns and half arches. One column variant failed to load a
second time; a third arch was added instead.

| Actor | Asset | Position (X, Y, Z) | Yaw | Scale |
|---|---|---|---:|---:|
| `RH_Court_05_Ruin_Landmark_Column_1` | `Coliseum_Column_02` | -10000, -6000, 1000 | 0 | 1.5 |
| `RH_Court_05_Ruin_Landmark_Column_2` | `Coliseum_Column_02` (second variant) | -9900, -5500, 1000 | 0 | 1.5 |
| `RH_Court_05_Ruin_Landmark_Column_3` | `Coliseum_Column_02` | -11500, -6500, 1000 | 0 | 1.5 |
| `RH_Court_05_Ruin_Landmark_Arch_1` | `Coliseum_Arch_01_Half` | -12600, -6000, 1000 | 180 | 1.6 |
| `RH_Court_05_Ruin_Landmark_Arch_2` | `Coliseum_Arch_01_Half` | -13000, -4200, 1000 | 180 | 1.6 |
| `RH_Court_05_Ruin_Landmark_Arch_3` | `Coliseum_Arch_01_Half` | -14000, -6000, 1000 | 180 | 1.6 |

`bun tools/court-check.js 05 'RH_Court_05_(Ruin|Skeleton|DeadTree|Sand|Tumbleweed)'`:
**PASS, 20 of 20 inside, minimum pad 390, minimum line 302, 0 cover overlaps,
0 ground-plane overlaps, 0 strays**.

Render: `bun tools/court-shots.js 05` (720×405; viewed, not committed).

## Asset paths

| Short name | Exact path |
|---|---|
| `Agency_BrokenWall_Btm` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Agency_BrokenWall_Btm_19f96708.PPID_CR_Legacy_Agency_BrokenWall_Btm_19f96708` |
| `NeoTilted_BuildingSign_01` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_NeoTilted_BuildingSign_01.PPID_CR_Legacy_NeoTilted_BuildingSign_01` |
| `NeoTilted_BuildingSign_02` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_NeoTilted_BuildingSign_02.PPID_CR_Legacy_NeoTilted_BuildingSign_02` |
| `NeoTilted_AC_Unit` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_NeoTilted_AC_Unit.PPID_CR_Legacy_NeoTilted_AC_Unit` |
| `Agency_Facade_Window_Btm_02_<variant>` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Agency_Facade_Window_Btm_02_<variant>.PPID_CR_Legacy_Agency_Facade_Window_Btm_02_<variant>` |
| `Agency_Facade_Window_Mid_<variant>` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Agency_Facade_Window_Mid_<variant>.PPID_CR_Legacy_Agency_Facade_Window_Mid_<variant>` |
| Container variants | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Apollo_Industrial_ShippingContainer_01_<variant>.PPID_CR_Legacy_Apollo_Industrial_ShippingContainer_01_<variant>` |
| `Athena_LargePine_01` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_LargePine_01.PPID_CR_Legacy_Athena_LargePine_01` |
| Snow pile variants | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Apollo_Winter_SnowPile_<variant>.PPID_CR_Legacy_Apollo_Winter_SnowPile_<variant>` |
| `Coliseum_Column_02` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Coliseum_Column_02_1a8785d5.PPID_CR_Legacy_Coliseum_Column_02_1a8785d5` |
| `Coliseum_Arch_01_Half` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Coliseum_Arch_01_Half_508105f5.PPID_CR_Legacy_Coliseum_Arch_01_Half_508105f5` |

## Follow-up

- A human should view the four renders and the courts in motion. The centre
  brown cover still fills the near view; the new landmarks sit behind it.
- Court 04's pond plane is a ground exception; do not treat its five overlaps
  as cover collisions.
- The failed second column variant is not in the level.
