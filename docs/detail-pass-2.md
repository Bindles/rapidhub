# Second detail pass — hub and ten courts

Status: **applied and saved on 13 December 2026.** The live probe found a free
cell at every plan position (offset `0, 0`). The first apply rolled all 21
actors back on a floor-overlap rule; after the rule fix, the second apply saved
**21 of 21** actors. See [Live result](#live-result).

The pass adds **21 pieces**: 17 in the courts and 4 in the hub. It respects the
8-detail and 80-actor court caps. Court 05 stays at 8 detail props; court 10
adds one; the other eight courts add a pair. The plan does not fill every cap.

Court 01's west and east wall centres are occupied by trees and ground props.
Its pair therefore sits in the north and south wall lanes, at the nearest free
cells. The other pairs sit at the west and east wall centres, moved only where
the live probe found a clear cell.

## Live result

`--check` and `--self-test` passed before the live run. `--probe` returned
offset `0, 0` for all 21 pieces, so every plan x/y is the live free cell.

The first `--apply` added all 21 actors, then failed the live check on six
floor lines: the two court 06 plants, the two court 09 AC units and the two hub
benches overlapped `RH_Court_06_Floor`, `RH_Court_09_Floor` and
`RH_Warmup_Floor`. Nothing was saved. The tool removed all 21 new actors.

Cause: the court and warmup floors are 50 uu thick with their top at z 1000.
The saved check skipped only boxes 10 uu or thinner as ground, so the floors
counted as cover. The check now skips a floor by label, and skips a floor-level
plane only when it is 10 uu or thinner. A low prop, such as the 40 uu snow pile,
is still checked for overlap. The probe uses the same rule, so a low prop at a
cell is no longer invisible.

The second `--apply` saved 21 of 21 actors. Each actor has two mesh components
at draw distance 9000. `--flags` changed 21 of 21 actors: cast shadow off and
dynamic indirect lighting off, saved. `--verify` passed: inside the floors, pad
gap >= 150 uu, tall line gap >= 250 uu, no cover overlap, caps respected, draw
9000. `bun tools/detail-bounds.js` passed 70 of 70 court detail props. Some
saved pieces used an alternate PPID from the plan list; the label and cell are
unchanged, and the live checks read the saved meshes.

Live totals after the pass: **70 court detail props** (from 53), **14 hub
detail props** (from 10), **84 detail props** (from 63) and **547 court actors**
(from 530).

## Cap math

| Court | Detail before | New | Detail after | Actors before | Actors after |
|---|---:|---:|---:|---:|---:|
| 01 | 4 | 2 | 6 | 70 | 72 |
| 02 | 6 | 2 | 8 | 77 | 79 |
| 03 | 6 | 2 | 8 | 44 | 46 |
| 04 | 5 | 2 | 7 | 42 | 44 |
| 05 | 8 | 0 | 8 | 48 | 48 |
| 06 | 1 | 2 | 3 | 50 | 52 |
| 07 | 4 | 2 | 6 | 46 | 48 |
| 08 | 6 | 2 | 8 | 51 | 53 |
| 09 | 6 | 2 | 8 | 51 | 53 |
| 10 | 7 | 1 | 8 | 51 | 52 |
| **Court total** | **53** | **17** | **70** | **530** | **547** |
| **Hub** | **10** | **4** | **14** | base unchanged | base unchanged |

Caps: 8 detail props and 80 actors per court. The highest court totals are
8/79 in court 02 and 8/53 in courts 08 and 09. The hub has no detail cap; it
goes from 10 to 14 detail props. Total detail goes from 63 to 84 (70 court +
14 hub).

## Court pieces

Sizes are the nominal footprint used for spacing, not the measured live bounds.
`--verify` and `detail-bounds` measured the saved meshes.

| Court | Label | Asset | Position (x, y, z) | Yaw | Size (w × d × h) |
|---:|---|---|---|---:|---|
| 01 | `RH_Court_01_Detail_Crate_N` | Crate04 base | -12350, 15700, 1000 | 0 | 120 × 120 × 120 |
| 01 | `RH_Court_01_Detail_Crate_S` | Crate04 `_6e30e6a5` | -13250, 11300, 1000 | 180 | 120 × 120 × 120 |
| 02 | `RH_Court_02_Detail_Crate_W` | Crate04 `_c94c7b7f` | -6750, 13500, 1000 | 0 | 120 × 120 × 120 |
| 02 | `RH_Court_02_Detail_Crate_E` | Crate04 `_de59d426` | -1450, 13500, 1000 | 180 | 120 × 120 × 120 |
| 03 | `RH_Court_03_Detail_Barrel_W` | Barrel `_9a916a37` | 1250, 13500, 1000 | 0 | 90 × 90 × 110 |
| 03 | `RH_Court_03_Detail_Barrel_E` | Barrel TRV | 7250, 13500, 1000 | 0 | 90 × 90 × 110 |
| 04 | `RH_Court_04_Detail_Snow_W` | Snow `_01_3c944927` | 9750, 13500, 1000 | 0 | 200 × 200 × 100 |
| 04 | `RH_Court_04_Detail_Snow_E` | Snow `_02_c0a503b6` | 15750, 13500, 1000 | 0 | 200 × 200 × 100 |
| 05 | — | — | — | — | — |
| 06 | `RH_Court_06_Detail_Plant_W` | Jungle A | -15750, -800, 1000 | 90 | 150 × 150 × 250 |
| 06 | `RH_Court_06_Detail_Plant_E` | Jungle B | -10250, 900, 1000 | 270 | 150 × 150 × 250 |
| 07 | `RH_Court_07_Detail_Crate_W` | Crate04 `_8f66dcb6` | -15550, 6500, 1000 | 0 | 120 × 120 × 120 |
| 07 | `RH_Court_07_Detail_Crate_E` | Crate04 `_b058300d` | -9950, 6500, 1000 | 180 | 120 × 120 × 120 |
| 08 | `RH_Court_08_Detail_Barrel_W` | Barrel `_eeb7ae76` | 9750, -6500, 1000 | 0 | 90 × 90 × 110 |
| 08 | `RH_Court_08_Detail_Barrel_E` | Barrel `_01` | 15750, -6500, 1000 | 0 | 90 × 90 × 110 |
| 09 | `RH_Court_09_Detail_AC_W` | AC AlleyT C | 9750, -400, 1000 | 180 | 200 × 200 × 150 |
| 09 | `RH_Court_09_Detail_AC_E` | AC BeachT C | 15750, 0, 1000 | 0 | 200 × 200 × 150 |
| 10 | `RH_Court_10_Detail_Crate_E` | Crate04 `_8a74662b` | 15550, 6500, 1000 | 180 | 120 × 120 × 120 |

The bench footprint is 300 × 104; a yaw of 90 or 270 swaps it to 104 × 300.
The plan JSON stores the unrotated footprint and the height for every piece.

## Hub pieces

| Label | Asset | Position (x, y, z) | Yaw | Size (w × d × h) |
|---|---|---|---:|---|
| `RH_Hub_Detail_Bench_E` | Bench GGlacier | 1900, -200, 1000 | 270 | 300 × 104 × 117 |
| `RH_Hub_Detail_Bench_W2` | Bench Fencing | -1900, 200, 1000 | 90 | 300 × 104 × 117 |
| `RH_Hub_Detail_Crate_N` | Crate04 `_b3bf3177` | 0, 1900, 1000 | 0 | 120 × 120 × 120 |
| `RH_Hub_Detail_Crate_S` | Crate04 `_c29ae8f0` | 0, -1900, 1000 | 180 | 120 × 120 × 120 |

The crates sit on the north and south open floor, clear of the board, the six
cover pieces and the pad ring. The bench yaw follows the existing hub bench
pair; no render review.

## Exact primary asset paths

The plan JSON also has two alternates for most pieces. `--apply` tries the
primary path first, then the alternates, so a consumed PPID does not stop the
pass.

```text
Crate04 base
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Storage_Crate04.PPID_CR_Legacy_Athena_Prop_Storage_Crate04

Crate04 _6e30e6a5
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Storage_Crate04_6e30e6a5.PPID_CR_Legacy_Athena_Prop_Storage_Crate04_6e30e6a5

Crate04 _c94c7b7f
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Storage_Crate04_c94c7b7f.PPID_CR_Legacy_Athena_Prop_Storage_Crate04_c94c7b7f

Crate04 _de59d426
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Storage_Crate04_de59d426.PPID_CR_Legacy_Athena_Prop_Storage_Crate04_de59d426

Crate04 _8f66dcb6
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Storage_Crate04_8f66dcb6.PPID_CR_Legacy_Athena_Prop_Storage_Crate04_8f66dcb6

Crate04 _b058300d
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Storage_Crate04_b058300d.PPID_CR_Legacy_Athena_Prop_Storage_Crate04_b058300d

Crate04 _8a74662b
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Storage_Crate04_8a74662b.PPID_CR_Legacy_Athena_Prop_Storage_Crate04_8a74662b

Crate04 _b3bf3177
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Storage_Crate04_b3bf3177.PPID_CR_Legacy_Athena_Prop_Storage_Crate04_b3bf3177

Crate04 _c29ae8f0
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Storage_Crate04_c29ae8f0.PPID_CR_Legacy_Athena_Prop_Storage_Crate04_c29ae8f0

Barrel _9a916a37
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Storage_Barrel_02_9a916a37.PPID_CR_Legacy_Athena_Prop_Storage_Barrel_02_9a916a37

Barrel TRV
/CRP_TRV/SetupAssets/PlaysetProps/PPID_CRP_TRV_Athena_Prop_Storage_Barrel_02.PPID_CRP_TRV_Athena_Prop_Storage_Barrel_02

Barrel _eeb7ae76
/CR_Legacy/Creative/Maps/Prefabs/Pirates/Large/PPIDs/PPID_CR_Legacy_Athena_Prop_Storage_Barrel_02_eeb7ae76.PPID_CR_Legacy_Athena_Prop_Storage_Barrel_02_eeb7ae76

Barrel _01
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Storage_Barrel_01.PPID_CR_Legacy_Athena_Prop_Storage_Barrel_01

Snow _01_3c944927
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Apollo_Winter_SnowPile_01_3c944927.PPID_CR_Legacy_Apollo_Winter_SnowPile_01_3c944927

Snow _02_c0a503b6
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Apollo_Winter_SnowPile_02_c0a503b6.PPID_CR_Legacy_Apollo_Winter_SnowPile_02_c0a503b6

Jungle A
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Plant_Jungle_A.PPID_CR_Legacy_Athena_Prop_Plant_Jungle_A

Jungle B
/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Plant_Jungle_B.PPID_CR_Legacy_Athena_Prop_Plant_Jungle_B

AC AlleyT C
/AlleyT_Comp/SetupAssets/Maps/PPIDs/PPID_AlleyT_Comp_Asteria_Industrial_HVAC_Unit_C_8599f5b6.PPID_AlleyT_Comp_Asteria_Industrial_HVAC_Unit_C_8599f5b6

AC BeachT C
/BeachT_Comp/SetupAssets/Maps/PPIDs/PPID_BeachT_Comp_Asteria_Industrial_HVAC_Unit_C_8599f5b6.PPID_BeachT_Comp_Asteria_Industrial_HVAC_Unit_C_8599f5b6

Bench GGlacier
/GGlacier_Comp/SetupAssets/Maps/PPIDs/PPID_GGlacier_Comp_BP_Outdoor_Bench_A_1a204687.PPID_GGlacier_Comp_BP_Outdoor_Bench_A_1a204687

Bench Fencing
/Fencing_Comp/SetupAssets/Maps/PPIDs/PPID_Fencing_Comp_BP_Outdoor_Bench_A_1a204687.PPID_Fencing_Comp_BP_Outdoor_Bench_A_1a204687
```

## Live check

`bun tools/detail-pass.js --probe` ran on 13 December 2026 against the
open RapidHub level. Every piece returned offset `(0, 0)`, so the plan positions
are the live free cells. The nearest existing actor is 101.5 uu away; the
farthest nearest actor is 225 uu. The static plan check reports a minimum pad gap
of **598 uu** and a minimum tall line gap of **772 uu**.

The probe is stricter than the saved check:

| Rule | Probe | Saved check |
|---|---|---|
| Inside the floor | floor minus 80, then 150 uu margin | floor minus 80 |
| Spawn-pad gap | >= 200 uu | >= 150 uu |
| Tall prop off the spawn line | >= 250 uu | >= 250 uu |
| Distance to an existing prop | >= 100 uu | no overlap |
| Court detail cap | — | <= 8 |
| Court actor cap | — | <= 80 |
| Hub floor and pads | checked | checked |
| Staging actors | — | no `RH_T_` or `RH_TEST_` |

`--verify` reads the saved actors and checks the actual floor, spawn, prop
bounds, pad gaps, tall line gaps, overlaps, detail counts, actor counts and
9000 uu draw distance. `--flags` sets and reads back cast shadow off and dynamic
indirect off on the 21 planned actors. The 21 new pieces keep those flags; the
apply step sets draw distance, and `--flags` sets the other two.

## Commands

```bash
bun tools/detail-pass.js --check
bun tools/detail-pass.js --probe
bun tools/detail-pass.js --apply
bun tools/detail-pass.js --flags
bun tools/detail-pass.js --verify
```

`--apply` is idempotent: an existing planned label is moved to the plan
position, a missing one is added, and a failed check removes new actors and
restores moved ones. Nothing is saved until every live check passes. `--flags`
saves the shadow and indirect flags. `--verify` is read-only.

To undo the pass, run `bun tools/detail-pass.js --remove` and save the level
afterwards. `--remove` removes only the 21 planned labels; it does not save.

## Limits

- The pass is **applied and saved**. The checks are geometric; the probe is a
  free-space check, not a visual review. No human art review or spawn-view
  render exists for these 21 pieces.
- Court 05 stays at 8/8 detail. Court 01 has 2 detail slots left, court 04 has
  1, court 06 has 5 and court 07 has 2. The headroom is not a request to fill it.
- The hub has no automated court check. `--verify` covers its floor, pad gaps,
  overlaps and detail count.
- The whole detail layer read back on 13 December: 84 of 84 at 9000 draw
  distance, all 84 with shadows off and dynamic indirect off. This includes the
  old `RH_Hub_Detail_Bench_W` and the 21 new pieces.
- The `--flags` step ran after the save: 21 of 21 actors read back with
  `cast_shadow` off and `affect_dynamic_indirect_lighting` off. It follows the
  same calls as the existing detail layer.
- `tools/court-map.json`, the atlas and the `level-final` rows now use the live
  totals: 70 detail props and 547 court actors. The 10 December baseline is kept
  only in this page's before/after table.
