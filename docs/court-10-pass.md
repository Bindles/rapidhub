# Court 10 — The Pit (16 new props)

Added in the live UEFN project on 9 December 2026 with
`EditorToolset.LevelToolset.AddToSceneFromAsset`. The existing
`RH_Court_10_PitArch_A/B` and `RH_Court_10_CourseSign` stay in place; the sign
was not moved. The four forest props were removed, and the two rocks stay as pit
rubble.

## Removed from the base kit

| Removed actor | Check |
|---|---|
| `RH_Court_10_Tree_1` | removed |
| `RH_Court_10_Tree_1m` | removed |
| `RH_Court_10_Grass_1` | removed |
| `RH_Court_10_Grass_1m` | removed |

The removal calls returned `true` for all four. The base kit, spawners, floor,
walls, center, wings, flanks, lookouts, approaches and rocks were not moved.

## Actor table

Positions are the bounds minimum in world units. All props stand on the floor
top at Z = 1000. The court centre is (12750, 6500).

| Actor | Asset | Position (X, Y, Z) | Size (X × Y × Z) | Yaw | Pad A | Pad B | Line |
|---|---|---|---:|---:|---:|---:|---:|
| `RH_Court_10_Pit_Column_NW` | `Coliseum_Column_02` | 9579, 8862, 1000 | 143 × 175 × 527 | 0 | 4144 | 5410 | 3817 |
| `RH_Court_10_Pit_Column_NE` | `Coliseum_Column_02` | 15779, 8862, 1000 | 143 × 175 × 527 | 0 | 6801 | 420 | 763 |
| `RH_Court_10_Pit_Column_SW` | `Coliseum_Column_02` | 9579, 3962, 1000 | 143 × 175 × 527 | 0 | 420 | 6801 | 763 |
| `RH_Court_10_Pit_Column_SE` | `Coliseum_Column_02` | 15779, 3962, 1000 | 143 × 175 × 527 | 0 | 5410 | 4144 | 3817 |
| `RH_Court_10_Pit_Column_W` | `Coliseum_Column_02` | 9562, 6429, 1000 | 175 × 143 × 527 | 90 | 1720 | 5646 | 1852 |
| `RH_Court_10_Pit_Column_E` | `Coliseum_Column_02` | 15762, 6429, 1000 | 175 × 143 × 527 | 90 | 5646 | 1720 | 1852 |
| `RH_Court_10_Pit_Arch_N` | `Coliseum_Arch_01_Half` | 12484, 8660, 1000 | 532 × 80 × 384 | 0 | 4460 | 2109 | 1764 |
| `RH_Court_10_Pit_Arch_S` | `Coliseum_Arch_01_Half` | 12484, 4260, 1000 | 532 × 80 × 384 | 180 | 2109 | 4460 | 1764 |
| `RH_Court_10_Pit_Container_SW` | `Apollo_Industrial_ShippingContainer_01_Open_A` | 11071, 3977, 1000 | 658 × 246 × 295 | 0 | 730 | 5283 | 1118 |
| `RH_Court_10_Pit_Container_NE` | `Apollo_Industrial_ShippingContainer_01_Open_A` | 13771, 8777, 1000 | 658 × 246 × 295 | 180 | 5283 | 730 | 1118 |
| `RH_Court_10_Pit_Crate_W` | `Athena_Prop_Storage_Crate02` | 9905, 7342, 1000 | 192 × 116 × 119 | 0 | 2614 | 5091 | 2364 |
| `RH_Court_10_Pit_Crate_E` | `Athena_Prop_Storage_Crate02` | 15405, 5542, 1000 | 192 × 116 × 119 | 0 | 5093 | 2614 | 2365 |
| `RH_Court_10_Pit_Barrel_W` | `Athena_Prop_Storage_Barrel_01` | 9758, 6957, 1000 | 85 × 86 × 112 | 0 | 2234 | 5421 | 2164 |
| `RH_Court_10_Pit_Barrel_E` | `Athena_Prop_Storage_Barrel_02` | 15656, 5957, 1000 | 88 × 87 × 105 | 0 | 5419 | 2234 | 2164 |
| `RH_Court_10_Pit_Block_S` | `Coliseum_Arch_01_Half_Support` | 12160, 4262, 1000 | 80 × 276 × 384 | 90 | 1782 | 4717 | 1355 |
| `RH_Court_10_Pit_Block_N` | `Coliseum_Arch_01_Half_Support` | 13260, 8462, 1000 | 80 × 276 × 384 | 270 | 4717 | 1782 | 1355 |

The columns make a six-piece colonnade around the court. The two half arches
frame the centre on the north and south walls. The containers sit in opposite
corners, with their open sides facing the court. The crates, barrels and matched
stone blocks add low and mid cover away from the spawn line.

## Mirroring and variants

- Columns: NW/SE, NE/SW and W/E are exact 180-degree mirrors with equal bounds
  and equal pad gaps at both ends.
- Arches: N/S are exact mirrors. Containers: SW/NE are exact mirrors. Crates:
  W/E are exact mirrors. Stone blocks: S/N are exact mirrors.
- The editor refuses a second `AddToSceneFromAsset` with the same exact asset
  path in one session. The second container uses the `Open_A_43d335ab` path; it
  has the same 658 × 246 × 295 bounds as the first. The north block uses
  `Support_9f4b03ee` and the south block uses `Support_81a8e19f`; both have the
  same 80 × 276 × 384 bounds. The east barrel uses `Storage_Barrel_02`; its
  bounds differ from the west barrel by at most 3 uu in each axis.
- Every centre is the 180-degree mirror of its partner through (12750, 6500).

## Check

`bun tools/court-check.js 10 'RH_Court_10_Pit'` found 18 labels: the 16 new
props and the two existing `PitArch_A/B`. At this pass, the court total was 37
actors; the current total is 44 after the second pass and the point light.

| Check | Result |
|---|---|
| New props | 16 |
| Labels checked (including the two existing pit arches) | 18 of 18 |
| Inside the court walls | 18 of 18 |
| Spawn-pad gap ≥ 150 uu | 18 of 18 (minimum 420 at Column_SW/A and Column_NE/B) |
| Tall props ≥ 250 uu off the spawn line | 18 of 18 (minimum 763) |
| Prop-to-prop and prop-to-base overlap | 0 |
| Leftover staging actors (`RH_T_`, `RH_TEST_`) | 0 |
| `SaveActor` calls for the new props | no error |

## Not viewed

The art was not viewed in the editor or in a session. Only bounds, pad gaps,
line gaps, overlaps and the removal of the forest props were checked. A human
should check the colonnade silhouette, the open-side direction of both
containers, the two barrel models, and the stone-block scale against the walls.
