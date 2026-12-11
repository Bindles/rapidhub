# Court 09 — Rooftops art pass

Added in the live UEFN project on 9 December 2026 with
`EditorToolset.LevelToolset.AddToSceneFromAsset`. The existing
`RH_Court_09_RooftopAC_A/B`, `RH_Court_09_CourseSign`, walls, spawns and base
cover were left in place. The four forest props were removed:

| Removed actor |
|---|
| `RH_Court_09_Tree_1` |
| `RH_Court_09_Tree_1m` |
| `RH_Court_09_Grass_1` |
| `RH_Court_09_Grass_1m` |

The two rocks stay as roof rubble. At this pass, the court total was **38
actors**: 25 before the pass, minus 4 forest props, plus 17 rooftop props. The
current total is 45 after the second pass and the point light.

The layout is a roof deck: two antenna masts at opposite corners, six AC units
along the long walls, three building signs and four crates. The west mast and
the north-west crates are asymmetric only where the rocks and spawn pads
required it.

| Actor | Asset | Position (X, Y, Z) | Yaw |
|---|---|---|---|
| `RH_Court_09_Roof_Antenna_A_Bottom` | `NeoTilted_Antenna_01_Bottom` | 9720, -2440, 1010 | 0 |
| `RH_Court_09_Roof_Antenna_A_Middle` | `NeoTilted_Antenna_01_Middle` | 9720, -2440, 1914 | 0 |
| `RH_Court_09_Roof_Antenna_B_Bottom` | `NeoTilted_Antenna_01_Bottom` | 15780, 2440, 1010 | 180 |
| `RH_Court_09_Roof_Antenna_B_Middle` | `NeoTilted_Antenna_01_Middle` | 15780, 2440, 1914 | 180 |
| `RH_Court_09_Roof_AC_1` | `NeoTilted_AC_Unit` | 12000, 2250, 1000 | 0 |
| `RH_Court_09_Roof_AC_2` | `NeoTilted_AC_Unit` | 14200, -2300, 1000 | 180 |
| `RH_Court_09_Roof_AC_3` | `NeoTilted_AC_Unit` | 10500, 2250, 1000 | 90 |
| `RH_Court_09_Roof_AC_4` | `NeoTilted_AC_Unit` | 15000, -2250, 1000 | 270 |
| `RH_Court_09_Roof_AC_5` | `NeoTilted_AC_Unit` | 13200, 2250, 1000 | 180 |
| `RH_Court_09_Roof_AC_6` | `NeoTilted_AC_Unit` | 12000, -2250, 1000 | 0 |
| `RH_Court_09_Roof_Sign_1` | `NeoTilted_BuildingSign_01` | 12300, 2450, 1100 | 180 |
| `RH_Court_09_Roof_Sign_2` | `NeoTilted_BuildingSign_02` | 14500, -2500, 1150 | 0 |
| `RH_Court_09_Roof_Sign_3` | `NeoTilted_BuildingSign_01` | 14500, 2450, 1100 | 180 |
| `RH_Court_09_Roof_Crate_1` | `Athena_Prop_Storage_Crate02` | 10000, 1200, 1000 | 0 |
| `RH_Court_09_Roof_Crate_2` | `Athena_Prop_Storage_Crate02` | 14200, -800, 1000 | 0 |
| `RH_Court_09_Roof_Crate_3` | `Athena_Prop_Storage_Crate02` | 12450, 1500, 1000 | 90 |
| `RH_Court_09_Roof_Crate_4` | `Athena_Prop_Storage_Crate02` | 14000, -2150, 1000 | 90 |

Each mast is 1424 uu tall from base to middle top (Z 1002 to 2426), with an
8 uu seam between its two parts.

| Check | Result |
|---|---|
| New actors found by label | 17 of 17 |
| Inside the court walls | 17 of 17 |
| Spawn-pad gap >= 150 uu | 17 of 17 (minimum 186, both masts) |
| Tall props >= 250 uu off the spawn line | 17 of 17 (minimum 706) |
| Prop-to-prop and prop-to-base overlap | 0 |
| Leftover staging actors (`RH_T_`, `RH_TEST_`) | 0 |
| `SaveActor` returned no error | 17 of 17 |
| Existing sign and AC units left in place | yes |

The art was **not viewed** in the editor or a session. Only bounds and
clearances were checked. A human should check the roof silhouette, the mast
height against the walls, and the sign faces.
