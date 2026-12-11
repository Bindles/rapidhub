# Court 07 — Bunker art pass

Live UEFN project, 9 December 2026. 14 new props were placed with
`EditorToolset.LevelToolset.AddToSceneFromAsset`. Every actor was saved with
`SaveActor`. The existing `RH_Court_07_BunkerDoor_A/B` and
`RH_Court_07_CourseSign` were left in place.

The court reads as a set of side corridors, not a sealed room: two low walls per
side with a doorway between them, two containers as end landmarks, four crates
as cover, and a pipe on each side. The two sides are 180-degree mirrors about
the court centre (-12750, 6500), except for the pre-existing doors and sign.

## Actors added

Coordinates are actor translations, not bounds minima. Floor top is Z = 1000.

| Actor | Asset | Position (X, Y, Z) | Yaw | Scale |
|---|---|---|---|---:|---:|
| `RH_Court_07_Bunker_Wall_W_Lower` | `SM_Fort_Bunker_Walls_CellWall` | -15000, 5980, 1000 | 90 | 1 |
| `RH_Court_07_Bunker_Door_W` | `SM_Fort_Bunker_Walls_CellDoorWay` | -15000, 6500, 1017 | 90 | 1 |
| `RH_Court_07_Bunker_Wall_W_Upper` | `SM_Fort_Bunker_Walls_CellWall` | -15000, 7020, 1000 | 90 | 1 |
| `RH_Court_07_Bunker_Wall_E_Lower` | `SM_Fort_Bunker_Walls_CellWall` | -10500, 7020, 1000 | 90 | 1 |
| `RH_Court_07_Bunker_Door_E` | `SM_Fort_Bunker_Walls_CellDoorWay` | -10500, 6500, 1017 | 90 | 1 |
| `RH_Court_07_Bunker_Wall_E_Upper` | `SM_Fort_Bunker_Walls_CellWall` | -10500, 5980, 1000 | 90 | 1 |
| `RH_Court_07_Bunker_Container_N` | `Apollo_Industrial_ShippingContainer_01_Open_B` | -12750, 8800, 1000 | 0 | 1 |
| `RH_Court_07_Bunker_Container_S` | `Apollo_Industrial_ShippingContainer_01_Open_A` | -12750, 4200, 1000 | 0 | 1 |
| `RH_Court_07_Bunker_Crate_NW` | `Athena_Prop_Storage_Crate02` | -14900, 8500, 1000 | 0 | 1 |
| `RH_Court_07_Bunker_Crate_SE` | `Athena_Prop_Storage_Crate02` | -10600, 4500, 1000 | 0 | 1 |
| `RH_Court_07_Bunker_Crate_Center_W` | `Athena_Prop_Storage_Crate02` | -14000, 6500, 1000 | 0 | 1 |
| `RH_Court_07_Bunker_Crate_Center_E` | `Athena_Prop_Storage_Crate02` | -11500, 6500, 1000 | 0 | 1 |
| `RH_Court_07_Bunker_Pipe_W` | `Apollo_Fac_Pipe_90_01` | -15800, 6500, 1000 | 90 | 1 |
| `RH_Court_07_Bunker_Pipe_E` | `Apollo_Fac_Pipe_90_01` | -9700, 6500, 1000 | 90 | 1 |

### Asset paths

| Short name | Exact path |
|---|---|
| `SM_Fort_Bunker_Walls_CellWall` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_SM_Fort_Bunker_Walls_CellWall.PPID_CR_Legacy_SM_Fort_Bunker_Walls_CellWall` |
| `SM_Fort_Bunker_Walls_CellDoorWay` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_SM_Fort_Bunker_Walls_CellDoorWay.PPID_CR_Legacy_SM_Fort_Bunker_Walls_CellDoorWay` |
| `Athena_Prop_Storage_Crate02` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Storage_Crate02.PPID_CR_Legacy_Athena_Prop_Storage_Crate02` |
| `Apollo_Industrial_ShippingContainer_01_Open_B` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Apollo_Industrial_ShippingContainer_01_Open_B.PPID_CR_Legacy_Apollo_Industrial_ShippingContainer_01_Open_B` |
| `Apollo_Industrial_ShippingContainer_01_Open_A` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Apollo_Industrial_ShippingContainer_01_Open_A.PPID_CR_Legacy_Apollo_Industrial_ShippingContainer_01_Open_A` |
| `Apollo_Fac_Pipe_90_01` | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Apollo_Fac_Pipe_90_01.PPID_CR_Legacy_Apollo_Fac_Pipe_90_01` |

The `Open_B` container path loaded for the north container but failed on a second
placement with "Could not load asset". The south container uses `Open_A`. Both
are 246 uu deep and 295 uu tall.

## Base props removed

| Actor | Reason |
|---|---|
| `RH_Court_07_Tree_1` | Forest tree does not fit a bunker |
| `RH_Court_07_Tree_1m` | Forest tree does not fit a bunker |
| `RH_Court_07_Grass_1` | Forest grass does not fit a bunker |
| `RH_Court_07_Grass_1m` | Forest grass does not fit a bunker |

The two base rocks stay as rubble. The base shells, spawners, cover pieces and
the entrance sign were not moved.

## Check

Command:

```bash
bun tools/court-check.js 07 'RH_Court_07_Bunker_'
```

| Check | Result |
|---|---|
| New actors found | 14 of 14 |
| Inside the court walls | 14 of 14 |
| Spawn-pad gap >= 150 uu | 14 of 14 (minimum 1003) |
| Spawn-line gap >= 250 uu for tall props | 14 of 14 (minimum 746; tall minimum 928) |
| Prop-to-prop and prop-to-base overlap | 0 |
| Leftover staging actors | 0 |
| `SaveActor` returned success | 14 of 14 (not reloaded) |
| Court actor total at this pass | 35 |

The two new doorway actors sit at Z = 1017 so their bounds start at the floor
(Z = 1000), not 17 uu below it.

## Not viewed

The art was not viewed in the editor or in a session. Only bounds, pad gaps,
line gaps and overlaps were checked. Check silhouettes, door readability and
the container interiors by eye.
