# Level performance

Date: 10 December 2026; detail update 13 December 2026. Live UEFN project at
`C:\Project\uefn\fortnite\RapidHub`.

This page has two passes: a static 9000 uu draw-distance cull on the 270 court
props, and a shadow and indirect-lighting cut on the 87 small props. The newest
publish memory result is result 44 (35,918,334 B = 34.3 MiB, 11.4%). The current
level has the 10 December layers, the 11 December hub cover, the 13 December
detail and skyline passes and the 10:00 PM Time of Day setting. The result
predates the 41 actors added after 10 December. The five stored frame samples in the table below are from earlier
sessions; the 10 December live session added samples, but none is a fight or a
32-player run.

## 1. Measured baseline

### Publish memory

| Item | Value |
|---|---:|
| Result | 44, 2026-12-10T20:39:52.917Z |
| Island memory | 35,918,334 B = **34.3 MiB** |
| Budget | 314,572,800 B = **300 MiB** |
| Share | **11.4%**, within budget |
| World `RapidHub` | 34.3 MiB peak, 34.3 MiB always loaded, 1 sample |

Result 44 is the newest completed calculation. Result 43 matches at
35,918,334 B; result 42 is 1 B higher at 35,918,335 B. The current level has the
84-prop detail layer, the hub polish and the 10:00 PM Time of Day setting. The
6 hub cover actors (11 December), the 21 detail props and the 14 skyline actors
(13 December) are after result 44, so the 34.3 MiB result does not include any
of the 41.
Result 22 was 34,130,034 B (32.55 MiB, 10.8%) before the layer; the new result
is 1,788,300 B (1.71 MiB, 5.2%) higher. The calculation is static memory; a full
cook is still not measured.

Project size: root module upload **1.52 MiB**, download **0.46 MiB**, cooked
upload **1.84 MiB**. Limits are 300 MiB memory, 400 MiB download and 4 GiB
upload. This is not a full cooked island build.

### Stored frame samples

The five Spatial Profiler sources below are stored data. They are not a post-cut
or fight measurement. The 10 December live session added many 100 uu sources;
none is a 32-player fight. **Each source is a stationary 100 uu player-location
cell, not a fight or a 32-player run.**

| Source | Bounds (x,y,z) | Samples | Frame median | Frame mean | Over 16.67 ms | GPU median |
|---|---|---:|---:|---:|---:|---:|
| 1.0.4 | -2250,1750,1050 .. -2150,1850,1150 | 30,074 | 9.73 ms | 9.78 ms | 18 | 7.89 ms |
| 1.1.6 | -2250,850,1050 .. -2150,950,1150 | 1,746 | 9.82 ms | 9.87 ms | 4 | 7.89 ms |
| 1.2.10 | -15150,12450,1050 .. -15050,12550,1150 | 32,768 | 8.33 ms | 8.36 ms | 9 | 4.61 ms |
| 1.3.12 | -6850,11550,1050 .. -6750,11650,1150 | 6,752 | 8.33 ms | 8.34 ms | 2 | 4.36 ms |
| 1.4.14 | -50,3450,50 .. 50,3550,150 | 32,768 | 8.33 ms | **14.96 ms** | **8,658 (26.4%)** | 4.29 ms |

The first four are island spots on the floor at Z 1050-1150: two hub spots
(1.0.4, 1.1.6) and two court spots (1.2.10 at court 01, 1.3.12 at a second court).
They have **18 of 30,074**, **4 of 1,746**, **9 of 32,768** and **2 of 6,752**
frames over 16.67 ms. GPU medians are 4.36-7.89 ms; one hub spot has 12 of
1,746 GPU frames over 15 ms.

The 1.4.14 source is at **Z 50-150, below the island floor**: a lobby or
pre-game spot, not island gameplay. Its 26.4% over-budget share and 296.73 ms
max are not an island court result. None of the five sources is a fight.

### Prop render cost

| Item | Value |
|---|---:|
| Court props | **270** (223 theme, 47 base natural) |
| Detail props (13 Dec) | **84** (70 court, 14 hub), 9000 uu, no shadows, no dynamic indirect |
| Unique meshes | 50 |
| LOD0 triangles | **277,724** |
| Nanite meshes | 39 |
| Meshes without LODs | 0 |
| Props that cast shadows | **270 of 270** |

The heaviest mesh is `CP_CH4_OakLarge23_Bake_01`: four instances of 23,392
triangles, **93,568** triangles total, Nanite, five LODs.

## 2. Static cull: 9000 uu

270 court props have `lDMaxDrawDistance = 9000` and are saved. The set is
223 theme props and 47 base natural props. The theme set includes the six court
02 windows, the court 01 arches and the Blueprint props that the first pass
missed. The culling pass added or removed no actor. A separate Foundry wall pipe
adds one actor to court 08; the counts below include it.

The 223 theme actors are Blueprint building actors. Each one first gets
`bPropagateDrawDistanceOnAdditionalComponent = false`; with that flag true, the
component write is accepted but ignored. The pass then sets
`lDMaxDrawDistance = 9000` on `StaticMeshComponent0`. The 47 natural props are
plain `FortStaticMeshActor` instances and need only the component value.

| Court | Props at 9000 |
|---|---:|
| 01 | 27 |
| 02 | 53 |
| 03 | 20 |
| 04 | 19 |
| 05 | 22 |
| 06 | 29 |
| 07 | 22 |
| 08 | 27 |
| 09 | 25 |
| 10 | 26 |
| **Total** | **270** |
| Theme | 223 |
| Base natural | 47 |

### Why 9000 uu

The largest court floor is court 08 at **6700 x 5500 uu**. Its diagonal is
**8668 uu**, below 9000. A prop inside its own court is therefore always inside
its draw distance; the spawn views and cover do not change.

The hub and distant courts are more than 9000 uu from these props, so they no
longer draw there. Adjacent courts such as 08 and 09 are only 6500 uu apart;
their natural props can still draw. This is a static culling change, not a
measured frame-rate result.

## 3. Small-prop shadow and indirect cut

**87 of the 270 props are 200 uu tall or shorter. All 87 cast shadows.** The
pass sets these on each prop's `StaticMeshComponent0` and saves the actor:

- `CastShadow = false`: the prop no longer casts a static or dynamic shadow.
- `bAffectDynamicIndirectLighting = false`: the prop no longer influences
  dynamic indirect lighting. Epic documents this flag as only used while
  `CastShadow` is true, so it is inert on the 86 props that no longer cast.
  The flag stays off on all 87 short props; `RH_Court_02_Trash_Pile` is the
  only short prop that keeps a shadow, so it is the only one where the
  indirect flag has a practical effect.

| Group | Props | Shadow | Dynamic indirect |
|---|---:|---|---|
| Tall (> 200 uu) | 183 | on | **on** |
| Short (<= 200 uu) | **87** | **off** | **off** |

**86 of the 87 short props persist after a level reload.** The exception is
`RH_Court_02_Trash_Pile`: its Blueprint sets `CastShadow` again at load, so it
still casts. It keeps the indirect cut. The 183 tall props keep both settings.
This leaves **184 of the original 270 shadow casters** (a 32% cut) and 87
indirect receivers off.

The first pass set the indirect flag off on all 270 props. A review render of
court 01 and the hub showed the tall cover faces dark; they were still dark
after the tall props were restored, so the dark faces are the sun angle, not
the cut. The tall props were left with indirect lighting on because there is no
post-cut frame measurement to justify the extra visual risk. The 87 short props
keep both flag cuts. The shadow cut is the one real change; the indirect flag
is a small extra on top of it.

The selection also matched three tall pines outside the court prop set:
`RH_Warmup_Corner_Pine_1`, `RH_Warmup_Corner_Pine_2` and
`RH_Nature_Test_Pine`. They were restored, so no change remains on them.

## 4. Evidence

| Check | Result |
|---|---|
| `bun tools/level-cull.js --apply` | **270 of 270** set at 9000, **270 of 270** saved, 0 failed |
| Read-back, all props | `bun tools/level-cull.js --verify`: **270 of 270** at 9000 for both `lDMaxDrawDistance` and `cachedMaxDrawDistance` |
| Read-back, theme flags | **223 of 223** `bPropagateDrawDistanceOnAdditionalComponent = false` |
| Read-back after a level reload, draw distance | `LoadLevel` reopened `RapidHub`; **270 of 270** still at 9000, theme flags still off. A sentinel set to 0 without saving read back as 9000 after the reload, so the values come from disk |
| `bun tools/level-shadows.js` | **270 props, 87 short, 86 shadows off, 1 known Blueprint exception, 0 unexpected**; read-only verify |
| Detail read-back, 13 Dec | **84 of 84** at 9000, shadows off and dynamic indirect off; 0 mismatches |
| Python shadow/indirect pass | 273 actors selected (270 court props plus 3 pines), **87 short**, **87 shadow off**, 273 indirect off, **273 packages saved**, 0 failures |
| Tall-prop revert | **186 tall** restored to indirect on (183 court props plus 3 pines), **87 short** kept off, **186 packages saved** |
| Read-back after a level reload, shadow/indirect | 273 selected, 87 short, **1 short prop still casts** (`RH_Court_02_Trash_Pile`), **186 tall props have indirect on**, **87 short props have indirect off**; no other mismatch |
| Review renders | Court 01 spawn A and the hub north pad at 960x540 after the cut: spawn line, cover and materials render; the tall cover faces are sun-dark with or without the indirect cut |
| `bun run court-check-all` | **10 of 10** theme/cover sets 01-10 pass, then **70 of 70** detail props |
| `bun run check` | **78 tests**, 480 expectations pass |
| `bun tools/court-check.js 08 'RH_Court_08_Foundry'` | **25 of 25** pass, 0 overlaps |
| `bun tools/court-check.js 01 'RH_Court_01_Landmark'` | **2 of 2** pass |
| Actor counts after the detail pass | 72 / 79 / 46 / 44 / 48 / 52 / 48 / 53 / 53 / 52 |

`tools/level-cull.js` is a dry run by default. `--apply` sets the distance and
saves each actor. The pass is idempotent, so it is safe to run again.
`tools/level-shadows.js` verifies the shadow cut; `--apply` re-runs it on the
short props and saves only the actors it changes. It exits 1 on an unexpected
mismatch. `tools/perf-report.js` reads the publish memory, the five stored
probes (with source ids and bounds) and the project size in one report.

## 5. Not changed

- Shell walls, floors, spawners, device signs and point lights are not culled.
- The 183 tall court props keep shadows and dynamic indirect lighting.
- Collision, materials, lights and transforms are unchanged.
- The 3 warmup pines have no net change.

## 6. Visual polish attempt

A `NeoTilted_BuildingSign_01` was tested on the Foundry south wall. It stayed
behind the central cover in the spawn-B render, and the sign face was blank, so
it was removed.

The kept detail is `RH_Court_08_Foundry_WallPipe`, an industrial pipe assembly at
12500, -9080, 1340, scale 1.3. Its bounds are 11827..13173 x -9085..-8974 x
1013..1667. It sits above the central cover on the south wall and is visible in
the spawn-B render. Court 08 is now **51 actors**, and its focused check passes
**25 of 25**. The court 01 arch pair remains the other recent visual addition.

The 10 December layers added **63 props** (53 in the ten courts, 10 in the hub);
the 13 December second pass adds **21** (17 court, 4 hub). The live detail layer
is **84 props** (70 court, 14 hub) with `lDMaxDrawDistance = 9000`, cast shadow
off and dynamic indirect off. Its labels are outside this document's 270-prop
set, so the `level-cull` and `level-shadows` counts above are unchanged. The
detail cull set read back **84 of 84** at 9000 on 13 December, and all 84 have
shadows off and dynamic indirect off. The newest
completed publish memory result is result 44, 35,918,334 B = 34.3 MiB (11.4% of
300 MiB); it predates the 6 hub cover, 21 detail and 14 skyline actors.

The 11 December hub extra adds **6 hub cover actors** (four crates and two
benches). All 12 mesh components read 9000 draw distance after
`cover-pass --fix-draw --court hub`; their shadow and dynamic-indirect flags are
unchanged. They are outside the 270-court and 84-detail counts and are not in the
  34.3 MiB result. No frame-time or memory result exists for them.

## 7. Still open

- **No fight or 32-player frame run exists.** The five stored sources are
  stationary 100 uu probes; four are island spots and one is a lobby spot below
  the floor. The cut has **no measured frame-time result**. Do not claim a
  speedup.
- The cut removes the shadows of 86 small props. It does not touch the four
  heavy Nanite oaks or the tall cover. If a real gameplay profile shows the tall
  cover shadows dominate, the next cut needs its own visual check.
- Cooked island size is not measured. The latest publish memory result (34.3 MiB
  of 300 MiB, result 44) is the measured budget check, not a full cook; it
  includes the 63 detail props that existed on 10 December. The 41 actors added
  later are not in it.
- Courts 03-10 live lighting views now exist (800×450, 10 Dec); a live sign view
  and a human art review remain open. The local install service is fixed and the
  client connects. See [`live-lighting-review.md`](live-lighting-review.md).

These limits keep task **L-17** at **PARTIAL** and **B-08** at **PARTIAL**.
