# Court 01 — Rapid Classic landmark pass

Date: 9 December 2026. Live UEFN project. Court 01 already had the flat classic
layout: six cover boxes, two pre-built ramps/wings, pines, rocks, grass and the
entrance sign. This pass adds two matching diagonal arches so each spawn has a
far-wall landmark and the court matches the other nine.

| Actor | Asset | Position (X, Y, Z) | Yaw | Scale |
|---|---|---|---:|---:|
| `RH_Court_01_Landmark_Arch` | `Coliseum_Arch_01_Half` | -11700, 15950, 1000 | 180 | 2.0 |
| `RH_Court_01_Landmark_Arch_W` | `Coliseum_Arch_01_Half` | -13800, 11050, 1000 | 0 | 2.0 |

Each arch is 1064 x 160 x 768 uu. They are diagonal mirrors. The east arch is
835 uu from spawn B; the west arch is 835 uu from spawn A. Each arch has a
1325 uu spawn-line gap. Both are behind the centre cover.

`bun tools/court-check.js 01 'RH_Court_01_Landmark'`: **PASS, 2 of 2 inside,
pad >= 150, line >= 250, 0 cover overlaps, 0 ground-plane overlaps, 0 strays**.
The court total is now **72 actors**. A 10 December detail layer adds three potted
flowers and one flowerbed; the 13 December second pass adds two crates.
`bun tools/court-check.js 01 'RH_Court_01_Detail_'` passes 6 of 6. A 10 December follow-up moves
`RH_Court_01_Detail_Pot_Open` out of the base plants into clear near-field
grass on the right of the spawn-A view (position in `court-dressing.md`); the
same 6 of 6 check passes. The
focused landmark check covers the two new landmarks; the point light is not a
cover prop and is not part of the 02–10 cover set.

Spawn-A and spawn-B editor renders were viewed after the addition. Each view
includes one arch behind the centre cover. The cover and the spawn-to-spawn
line were reviewed in both views. This is an editor daylight review, not a live
lighting, sign-face or countdown-release review.
