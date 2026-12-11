# Court 06 — Jungle Temple art pass

Added in the live UEFN project on 9 December 2026 with
`EditorToolset.LevelToolset.AddToSceneFromAsset`. Every actor was saved with
`SaveActor`. The existing `RH_Court_06_CourseSign` and the two
`RH_Court_06_TempleColumn_A/B` actors were left in place.

## Added actors (17)

| Actor | Asset | Position (X, Y, Z) | Yaw | Scale |
|---|---|---|---:|---:|
| `RH_Court_06_Jungle_Column_1` | `Coliseum_Column_02` | -12950, 2550, 1000 | 0 | 1 |
| `RH_Court_06_Jungle_Column_2` | `Coliseum_Column_02` | -10350, 2550, 1000 | 90 | 1 |
| `RH_Court_06_Jungle_Column_3` | `Coliseum_Column_02` | -12500, 2200, 1000 | 0 | 1 |
| `RH_Court_06_Jungle_Column_4` | `Coliseum_Column_02` | -11000, 2200, 1000 | 90 | 1 |
| `RH_Court_06_Jungle_Arch_1` | `Coliseum_Arch_01_Half` | -12500, -2540, 1000 | 180 | 1 |
| `RH_Court_06_Jungle_Arch_2` | `Coliseum_Arch_01_Half` | -10200, 2400, 1000 | 180 | 1 |
| `RH_Court_06_Jungle_Vine_1` | `Athena_Plant_Vines` | -9700, 1100, 1011 | 90 | 1 |
| `RH_Court_06_Jungle_Vine_3` | `Athena_Plant_Vines` | -12400, 2500, 1011 | 0 | 1 |
| `RH_Court_06_Jungle_Vine_4` | `Athena_Plant_Vines` | -11600, 2500, 1011 | 0 | 1 |
| `RH_Court_06_Jungle_Plant_1` | `Athena_Prop_Plant_Jungle_A` | -11800, 1400, 1018 | 0 | 1 |
| `RH_Court_06_Jungle_Plant_2` | `Athena_Prop_Plant_Jungle_B` | -12700, 1500, 1006 | 0 | 1 |
| `RH_Court_06_Jungle_Plant_3` | `Athena_Prop_Plant_Jungle_C` | -12200, 1800, 1007 | 90 | 1 |
| `RH_Court_06_Jungle_Plant_4` | `Athena_Prop_Plant_Jungle_D` | -10000, 1000, 1001 | 180 | 1 |
| `RH_Court_06_Jungle_Plant_5` | `Athena_Prop_Plant_Jungle_E` | -12800, 1200, 1000 | 270 | 1 |
| `RH_Court_06_Jungle_Plant_6` | `Athena_Prop_Plant_Jungle_A` | -10980, 800, 1018 | 0 | 1 |
| `RH_Court_06_Jungle_Ivy_1` | `Athena_Prop_Jungle_Ivy_01` | -11900, 1000, 1000 | 90 | 1 |
| `RH_Court_06_Jungle_Ivy_2` | `Athena_Prop_Jungle_Ivy_02` | -11000, 2550, 1340 | 270 | 1 |

The existing trees, grass and rocks stay. The new stone, vines and plants sit
in the clear north-east and east lanes so they do not overlap the tree canopies.

## Removed actors

No base actors were removed. One trial actor, `RH_Court_06_Jungle_Vine_2`, was
deleted after its 779 uu width collided with the neighbouring vine. It is not
part of the final count.

## Check

`bun tools/court-check.js 06 'RH_Court_06_Jungle_'`

| Check | Result |
|---|---|
| New actors found | 17 of 17 |
| Inside the court walls | 17 of 17 |
| Spawn-pad gap >= 150 uu | 17 of 17 (minimum 314 at `Arch_2`) |
| Tall props >= 250 uu off the spawn line | 17 of 17 (minimum 429 at `Plant_6`) |
| Prop-to-prop and prop-to-base overlap | 0 |
| Leftover staging actors | 0 |
| Total court actors after the pass | 42 |

The art was **not visually reviewed**. Only bounds, clearances and overlaps were
checked. Colors, scale, silhouettes and the sign read need an editor or session
review.
