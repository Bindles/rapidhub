# Courts 06–10 — second art pass

Date: 9 December 2026. Live UEFN project. This pass adds six large landmark
pieces per court, plus three extra court 08 pieces after the render review, so
the theme reads from spawn A. It does not move or delete the base kit, the
first-pass props or the signs. No prop sits on the base centre box.

The first pass put most props at the walls. The spawn-A render showed a plain
brown centre box and an empty court. This pass adds a far-wall or centre-side
silhouette behind the box.

Each table lists only the pieces added in this pass; the check line covers all
theme props in the court. `minimum line gap` is the all-prop minimum unless it
is marked `tall`.

## Court 06 — Jungle Temple

| Actor | Asset | Position (X, Y, Z) | Yaw | Scale |
|---|---|---|---:|---:|
| `RH_Court_06_Jungle_Landmark_Column_NE` | `Coliseum_Column_02` | -11200, 2000, 1000 | 0 | 1.2 |
| `RH_Court_06_Jungle_Landmark_Arch_N` | `Coliseum_Arch_01_Half` | -11750, 2000, 1000 | 0 | 1.5 |
| `RH_Court_06_Jungle_Landmark_Plant_E` | `Athena_Prop_Plant_Jungle_A` | -11500, 1000, 1026 | 90 | 1.5 |
| `RH_Court_06_Jungle_Landmark_Column_E` | `Coliseum_Column_02` | -10100, 1500, 1000 | 0 | 1.2 |
| `RH_Court_06_Jungle_Landmark_Arch_E` | `Coliseum_Arch_01_Half` | -11100, 1800, 1000 | 0 | 1.2 |
| `RH_Court_06_Jungle_Landmark_Plant_C` | `Athena_Prop_Plant_Jungle_A` | -10700, 800, 1026 | 90 | 1.5 |

Check: **PASS 23 of 23**, minimum pad gap **157**, tall minimum line gap **264**
(all-prop 62), 0 cover overlaps, 0 ground-plane overlaps, 0 strays. Court total:
**52** (one detail flowerbed and two second-pass plants). Render: `bun tools/court-shots.js 06` (720×405; viewed, not committed).

## Court 07 — Bunker

| Actor | Asset | Position (X, Y, Z) | Yaw | Scale |
|---|---|---|---:|---:|
| `RH_Court_07_Bunker_Landmark_Wall` | `SM_Fort_Bunker_Walls_CellWall` | -12150, 8300, 1000 | 0 | 1 |
| `RH_Court_07_Bunker_Landmark_Door` | `SM_Fort_Bunker_Walls_CellDoorWay` | -10900, 8300, 1017 | 0 | 1 |
| `RH_Court_07_Bunker_Landmark_Container` | `Apollo_Industrial_ShippingContainer_01_Open_A` (`_f39adb3f`) | -12700, 7600, 1000 | 0 | 1 |
| `RH_Court_07_Bunker_Landmark_Crate_W` | `Athena_Prop_Storage_Crate02` | -11000, 7200, 1000 | 0 | 1 |
| `RH_Court_07_Bunker_Landmark_Crate_E` | `Athena_Prop_Storage_Crate02` | -10000, 7600, 1000 | 0 | 1 |
| `RH_Court_07_Bunker_Landmark_Pipe_E` | `Apollo_Fac_Pipe_90_01` | -9700, 8300, 1000 | 0 | 1 |

Check: **PASS 20 of 20**, minimum pad gap **258**, minimum line gap **339**,
0 cover overlaps, 0 ground-plane overlaps, 0 strays. Court total: **48** (four detail crates plus two second-pass crates; the flag was removed after overlap).
Render: `bun tools/court-shots.js 07` (720×405; viewed, not committed).

## Court 08 — Foundry (8 new; 53 actors)

| Actor | Asset | Position (X, Y, Z) | Yaw | Scale |
|---|---|---|---:|---:|
| `RH_Court_08_Foundry_Landmark_Shelf_W` | `WarehouseShelves_01` | 11000, -4700, 1000 | 0 | 1 |
| `RH_Court_08_Foundry_Landmark_Shelf_E` | `WarehouseShelves_01` | 14500, -4700, 1000 | 180 | 1 |
| `RH_Court_08_Foundry_Landmark_Container` | `Apollo_Industrial_ShippingContainer_01_Open_A` (`_51882c7b`) | 12750, -4700, 1000 | 0 | 1 |
| `RH_Court_08_Foundry_Landmark_Dumpster` | `Athena_Prop_Utility_Dumpster_01` | 12750, -4050, 1000 | 0 | 1 |
| `RH_Court_08_Foundry_Landmark_Crate_E` | `Athena_Prop_Storage_Crate02` | 14500, -5600, 1000 | 0 | 1 |
| `RH_Court_08_Foundry_Landmark_Crate_W` | `Athena_Prop_Storage_Crate02` | 12000, -4500, 1000 | 0 | 1 |
| `RH_Court_08_Foundry_Landmark_Shelf_N` | `WarehouseShelves_01` | 12750, -4200, 1000 | 0 | 2.5 |
| `RH_Court_08_Foundry_Landmark_Crate_N` | `Athena_Prop_Storage_Crate02` | 13500, -4300, 1000 | 0 | 1 |

Check: **PASS 25 of 25**, minimum pad gap **252**, all-prop minimum line gap
**325** (tall 393), 0 cover overlaps, 0 ground-plane overlaps, 0 strays. Court
total: **53** (one detail flag, four crates, one polish barrel and two second-pass
barrels). Render: `bun tools/court-shots.js 08` (720×405; viewed, not
committed).

Third pass, 10 December: `RH_Court_08_Foundry_WallPipe` uses
`BP_Oak_Prop_Industrial_Pipe_Assembly_01` at 12500, -9080, 1340, yaw 0, scale
1.3. Its bounds are 11827..13173 × -9085..-8974 × 1013..1667. It is visible
above the central cover from spawn B. The focused check passes **25 of 25**;
the court total is **53** after the detail layer and polish pass.

## Court 09 — Rooftops

| Actor | Asset | Position (X, Y, Z) | Yaw | Scale |
|---|---|---|---:|---:|
| `RH_Court_09_Roof_Landmark_Sign_W` | `NeoTilted_BuildingSign_01` | 11000, 2400, 1200 | 180 | 1 |
| `RH_Court_09_Roof_Landmark_Sign_E` | `NeoTilted_BuildingSign_01` | 13700, 2400, 1200 | 180 | 1 |
| `RH_Court_09_Roof_Landmark_AC_N` | `NeoTilted_AC_Unit` | 12750, 2250, 1000 | 0 | 1 |
| `RH_Court_09_Roof_Landmark_AC_S` | `NeoTilted_AC_Unit` | 12750, -2250, 1000 | 0 | 1 |
| `RH_Court_09_Roof_Landmark_Antenna_Bottom` | `NeoTilted_Antenna_01_Bottom` | 13250, 1200, 1010 | 0 | 1 |
| `RH_Court_09_Roof_Landmark_Antenna_Middle` | `NeoTilted_Antenna_01_Middle` | 13250, 1200, 1914 | 0 | 1 |

Check: **PASS 23 of 23**, minimum pad gap **186**, minimum line gap **663**,
0 cover overlaps, 0 ground-plane overlaps, 0 strays. Court total: **53** (two dishes, two potted flowers, one flag, one polish AC unit and two second-pass AC units).
Render: `bun tools/court-shots.js 09` (720×405; viewed, not committed).

## Court 10 — The Pit

| Actor | Asset | Position (X, Y, Z) | Yaw | Scale |
|---|---|---|---:|---:|
| `RH_Court_10_Pit_Landmark_Arch_N` | `Coliseum_Arch_01_Half` | 11000, 8900, 1000 | 0 | 1 |
| `RH_Court_10_Pit_Landmark_Column_NW` | `Coliseum_Column_02` | 10200, 8900, 1000 | 0 | 1 |
| `RH_Court_10_Pit_Landmark_Column_NE` | `Coliseum_Column_02` | 11800, 8900, 1000 | 0 | 1 |
| `RH_Court_10_Pit_Landmark_Column_N` | `Coliseum_Column_02` | 12750, 9000, 1000 | 0 | 1 |
| `RH_Court_10_Pit_Landmark_Crate_W` | `Athena_Prop_Storage_Crate02` | 11200, 6500, 1000 | 0 | 1 |
| `RH_Court_10_Pit_Landmark_Crate_E` | `Athena_Prop_Storage_Crate02` | 14300, 6500, 1000 | 0 | 1 |

Check: **PASS 24 of 24**, minimum pad gap **420**, minimum line gap **763**,
0 cover overlaps, 0 ground-plane overlaps, 0 strays. Court total: **52** (one detail flag, four pottery, two crates and one campfire).
Render: `bun tools/court-shots.js 10` (720×405; viewed, not committed).

## Asset notes

- The base `Apollo_Industrial_ShippingContainer_01_Open_A` path failed in court
  07. The `_f39adb3f` variant loaded.
- The same `_f39adb3f` path failed in court 08 because it was already placed in
  the session. The `_51882c7b` variant loaded.
- The `Open_B` container path failed in court 10. A sixth column replaced it.
- The `Storage_OilDrum_Barrel_1` path failed in court 08. A crate replaced it.
- Several trial pieces were removed during the overlap iterations. Only the
  final six pieces per court remain in the counts above.

## Review status

The five renders were viewed at 720x405. The new silhouettes are visible from
spawn A: the temple arch and columns (06), the bunker wall, door and container
(07), the shelves and container (08), the antenna and signs (09), and the pit
colonnade (10). The base centre box still dominates every view. Court 08's
central shelf was enlarged and moved to the far centre after the first render;
the final render was viewed with `bun tools/court-shots.js 08`.

This is a bounds check and a render review, **not a human art review**. The
renders use editor-world daylight, not the live game lighting. A human should
check scale, color, the sign faces and the live session before the art is
signed off.
