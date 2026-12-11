# Court 08 — Foundry art pass

Status: **first pass placed and checked by bounds. A second pass adds eight pieces; a third pass adds one wall pipe. Spawn-A and spawn-B editor renders were viewed. Live game lighting and a human art review are open.**
Date: 9–10 December 2026. Added in the live UEFN project with
`EditorToolset.LevelToolset.AddToSceneFromAsset`; every new actor was saved with
`SaveActor`.

> Second pass: six far-wall landmarks plus a central shelf and crate brought the
> court to 43 actors and 24 labels at this pass. A third pass added the wall pipe.
> The current total is **45** with the point light. See
> [`court-art-06-10.md`](court-art-06-10.md).

## Result

| Check | Result |
|---|---|
| Theme props after the pass | **16** (2 existing shelves + 14 new) |
| New actors found by label | 16 of 16 |
| Inside the court walls | 16 of 16 |
| Spawn-pad gap >= 150 uu | 16 of 16 (minimum **252 uu**, Dumpster_2 to pad B) |
| Tall props >= 250 uu off the spawn line | 16 of 16 (minimum **393 uu**, Barrel_2/3) |
| Prop-to-prop and prop-to-base overlap | **0** |
| Leftover staging actors (`RH_T_`, `RH_TEST_`) | **0** |
| Court actors after the pass | **35** |

## Added actors

Asset names: `WarehouseShelves_01`, `CP_Prop_FloorQuarter02_Catwalk`,
`Athena_Prop_Utility_Dumpster_01`, `Storage_OilDrum_Barrel_1`,
`Athena_Prop_Storage_Crate02`.

| Actor | Asset | Pivot (X, Y, Z) | Yaw | Note |
|---|---|---|---:|---|
| `RH_Court_08_Foundry_Catwalk_1` | `CP_Prop_FloorQuarter02_Catwalk` | 11800, -8900, 1008 | 0 | 512 x 512 x 16 floor plate; top at 1016 |
| `RH_Court_08_Foundry_Catwalk_2` | `CP_Prop_FloorQuarter02_Catwalk` (second variant) | 14600, -8900, 1008 | 0 | 512 x 512 x 16 floor plate; top at 1016 |
| `RH_Court_08_Foundry_Dumpster_1` | `Athena_Prop_Utility_Dumpster_01` | 10500, -4050, 1000 | 0 | North-west wall |
| `RH_Court_08_Foundry_Dumpster_2` | `Athena_Prop_Utility_Dumpster_01` | 15000, -4050, 1000 | 180 | North-east wall; 252 uu from pad B |
| `RH_Court_08_Foundry_Shelf_C` | `WarehouseShelves_01` | 9700, -7500, 1000 | 90 | West wall |
| `RH_Court_08_Foundry_Shelf_D` | `WarehouseShelves_01` | 9700, -6000, 1000 | 90 | West wall |
| `RH_Court_08_Foundry_Shelf_E` | `WarehouseShelves_01` | 15800, -7500, 1000 | 270 | East wall |
| `RH_Court_08_Foundry_Shelf_F` | `WarehouseShelves_01` | 15800, -6000, 1000 | 270 | East wall |
| `RH_Court_08_Foundry_Barrel_1` | `Storage_OilDrum_Barrel_1` | 12550, -5500, 1000 | 0 | Moved north to clear Rock_2 |
| `RH_Court_08_Foundry_Barrel_2` | `Storage_OilDrum_Barrel_1` | 13300, -5600, 1000 | 0 | 393 uu off the spawn line |
| `RH_Court_08_Foundry_Barrel_3` | `Storage_OilDrum_Barrel_1` | 12200, -7400, 1000 | 0 | 393 uu off the spawn line |
| `RH_Court_08_Foundry_Barrel_4` | `Storage_OilDrum_Barrel_1` | 14600, -7600, 1000 | 0 | Moved east to clear Rock_2m |
| `RH_Court_08_Foundry_Crate_1` | `Athena_Prop_Storage_Crate02` | 11610, -4400, 1000 | 0 | Moved north to clear Rock_2 |
| `RH_Court_08_Foundry_Crate_2` | `Athena_Prop_Storage_Crate02` | 13700, -5000, 1000 | 0 | East lane |

Existing and unchanged: `RH_Court_08_FoundryShelf_A/B` and
`RH_Court_08_CourseSign`.

## Removed base actors

| Actor | Reason |
|---|---|
| `RH_Court_08_Tree_1` | Forest prop; does not fit a foundry |
| `RH_Court_08_Tree_1m` | Forest prop; does not fit a foundry |
| `RH_Court_08_Grass_1` | Forest prop; does not fit a foundry |
| `RH_Court_08_Grass_1m` | Forest prop; does not fit a foundry |

Rocks stay as industrial debris. The four removals and fourteen additions leave
35 actors in the court.

## Third pass — wall pipe

| Check | Result |
|---|---|
| Actor | `RH_Court_08_Foundry_WallPipe` |
| Asset | `BP_Oak_Prop_Industrial_Pipe_Assembly_01` |
| Placement | 12500, -9080, 1340; yaw 0; scale 1.3 |
| Bounds | 11827..13173 × -9085..-8974 × 1013..1667 |
| Inside the court walls | yes |
| Spawn-pad gap | 1511 uu (pad A) |
| Spawn-line gap | 1879 uu |
| Focused check | **25 of 25 pass**, 0 overlaps, 0 strays |
| Spawn-B render | viewed; pipe sits above the central cover |
| Court total at this pass | **45** |

The first wall-sign attempt was removed. It stayed behind the central cover and
its face was blank, so it did not improve the view.

## Checker output

```text
court 08: 16 added, 35 total
PASS: 16 of 16 inside, pad >= 150, line >= 250, 0 overlaps, 0 strays
```

## Asset notes

- The first placement of a second catwalk used the `6bd48f74` variant and
  returned no actor reference. The retry used the `d440e041` variant and loaded.
- All other assets loaded on the first try.

## Not viewed

The first-pass art was not viewed at the time. A spawn-A editor render was
viewed after the second pass; live game lighting, silhouette, scale, material
and color still need a human review.
