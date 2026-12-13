# Cover & variety pass — 6 hub pieces, 50 court pieces descoped

Status: **CLOSED FOR LAUNCH, 13 December 2026.** Six hub pieces are saved and
checked and are final. The 50 court pieces are descoped after fourteen full and
per-court applies rolled back: the new court props overlap the base tree/rock bounds, and some
`FindAssets` variants do not reload after a rollback. The plan also cannot run
as written: court 02 would go from 79 to 84 actors, over the 80 cap. **6 of 56
actors are saved; 0 of 50 court pieces are saved; the base 270 court props are
final.** The
live actor counts and the 34.3 MiB publish memory do **not** include the six hub
pieces. The court plan is kept for a future human placement pass or reduced
pass. Do not use this document as a court-cover, playtest, performance or
completed-level claim.

## 1. Intent

The ten courts already have a theme, an entrance sign, a point light and wall
dressing. The missing layer is **mid-map play**: more places to break a sightline,
more than one route around the centre, and one clear silhouette per court.

This pass adds:

- **20 new cover pieces** — a mirrored pair in every court.
- **10 signature props** — one per court, on the spawn bisector so its centre is equally far from both pads.
- **20 side accents** — a mirrored pair per court, for theme and edge reading.
- **6 hub pieces** — four warmup crates and two benches.

Total: **56 planned actors**. The six hub pieces are in the map; the 50 court
pieces are descoped. The shell, spawns, course names, walls, lights and Verse
rules are unchanged.

The rules stay simple:

1. Every cover pair is mirrored through the court centre, so neither spawn gets
   a new advantage. The signature sits on the spawn perpendicular bisector, so
   its centre is equally far from both pads; `court-check.js` rejects a bias
   over 100 uu.
2. No new prop sits on the spawn-to-spawn line. Tall props stay at least 250 uu
   off that line; every prop stays at least 150 uu from both spawn pads.
3. The centre cover stays the first read. The new cover creates a second choice,
   not a wall in front of a spawn.
4. No new traversal. Every prop is ground-based; no ramps, jump pads or roofs.
5. The pass is rejected if the live bounds check fails. The apply script saves
   nothing until every check passes.

## 2. Court plan

Offsets are relative to the court centre, in Unreal units. The cover and accent
pairs are mirrored through the centre. The signature sits on the spawn perpendicular bisector at `(−1578, 2118)`; court 04 uses `(−1390, 2205)` so the pine's live bounds centre lands on that line. This is a preferred offset; the live
bounds check and the asset inventory are the authority. The table's asset names
are families, not a validated one-per-placement spawn list.

| Court | New cover pair | Signature (on spawn bisector) | Side accents | Intent |
|---:|---|---|---|---|
| 01 **Rapid Classic** | `Crate04` at ±(1900, −700) | `LargePine` at (−1578, 2118) | `Crate04` at ±(2300, 500) | A split stack on the anti-diagonal gives the flat yard two routes around the centre. |
| 02 **Tilted Block** | `Dumpster` at ±(1900, −700) | `Antenna` at (−1578, 2118) | `Crate04` at ±(2300, 500), scale 0.8 | A street barricade splits the wide front into a near fight and a far fight; crate edge marks replace the trash-can pair. |
| 03 **Container Yard** | `Crate04` at ±(1900, −700) | `Antenna` at (−1578, 2118) | `OilDrum` at ±(2300, 500) | A crate weave makes a tight S-lane through the stacks; the yard mast gives it a new skyline. |
| 04 **Frozen Pond** | `SnowPile` at ±(1900, −700) | `LargePine` at (−1390, 2205)* | `SnowPile` at ±(2300, 500), scale 0.8 | Low snow banks give the flat pond a cover rhythm; the edge pair uses two winter snow piles. |
| 05 **Desert Ruins** | `ArchSupport` at ±(1900, −700) | `ArchHalf` at (−1578, 2118) | `Desert` at ±(2300, 500) | Fallen supports make a broken gate; tumbleweeds mark the edges, not the line. |
| 06 **Jungle Temple** | `Column` at ±(1900, −700) | `Column` at (−1578, 2118), scale 1.4 | `Jungle` at ±(2300, 500) | Two hard columns inside the green; the vines stay decoration. |
| 07 **Bunker** | `CellWall` + `BunkerDoor` at ±(1900, −700) | `BunkerDoor` at (−1578, 2118) | `Crate04` at ±(2300, 500) | A second checkpoint splits the side corridors; the pair is one cell wall and one doorway. |
| 08 **Foundry** | `Shelf` at ±(1900, −700) | `Shelf` at (−1578, 2118), scale 2.0 | `OilDrum` at ±(2300, 500) | A shelf pair makes a production-line lane with hard stops. |
| 09 **Rooftops** | `HVAC` at ±(1900, −700) | `Antenna` at (−1578, 2118) | `HVAC` at ±(2300, 500) | Roof clutter breaks the long sightline; the mast is the new far read. |
| 10 **The Pit** | `ArchSupport` at ±(1900, −700) | `ArchHalf` at (−1578, 2118) | `OilDrum` at ±(2300, 500) | Stone blocks tighten the ring around the centre. |

* Court 04's pine actor offset is corrected for its mesh bounds; its live
bounds centre is on the same bisector.

All props use yaw `0` on the east/positive side and yaw `180` on the mirrored
side unless the asset reads better facing the centre. The apply script snaps
each prop to the floor. It uses a different asset variant for every placement
because the editor refuses a second `AddToSceneFromAsset` with the same exact
asset path in one session.

The court variants are recorded in
[`tools/cover-pass-assets.json`](../tools/cover-pass-assets.json), 56 paths.
The six applied hub variants are in
[`tools/hub-cover-assets.json`](../tools/hub-cover-assets.json); the hub
commands use that manifest. The six hub pieces were applied and saved on
11 December 2026. The 50 court pieces are descoped: fourteen full and per-court
attempts were rolled back, because the new court props overlap the base
tree/rock bounds and some `FindAssets` paths do not reload after a rollback. No
court actor was saved. `--inventory --court hub` checks the six selected paths;
the court manifest is a plan, not an applied pass. Some families use the same
mesh in different folders; the editor's uniqueness rule is path-based.

The live labels use `RH_Court_<id>_Cover_<name>_A/B`,
`RH_Court_<id>_Signature_<name>` and `RH_Court_<id>_Accent_<name>_A/B`.
`court-check-all` includes those labels.

## 3. Hub plan

The hub is the warmup and the first impression. It gets cover and seating, not a
new maze.

| Actor | Asset | Preferred offset | Yaw |
|---|---|---:|---:|
| `RH_Hub_Cover_Warmup_NE` | `Crate04` | (1600, 700) | 0 |
| `RH_Hub_Cover_Warmup_NW` | `Crate04` | (−1600, 700) | 180 |
| `RH_Hub_Cover_Warmup_SE` | `Crate04` | (1600, −700) | 0 |
| `RH_Hub_Cover_Warmup_SW` | `Crate04` | (−1600, −700) | 180 |
| `RH_Hub_Cover_Bench_N` | `Bench` | (0, 1600) | 90 |
| `RH_Hub_Cover_Bench_S` | `Bench` | (0, −1600) | 270 |

The four crates form a clear ring on the east and west sides. The two benches
sit north and south of the board. The new pads, overflow pads, board, targets
and platform ramps stay clear. The live hub check passed 6/6 on 11 December
2026: minimum pad gap 370 for the crates and 470 for the benches, with 0
overlaps.

## 4. Fairness and checks

The apply script uses the same rules as `tools/court-check.js`:

- Floor interior, inset 80 uu from the mesh edge.
- At least 150 uu from both spawn pads.
- At least 250 uu from the spawn-to-spawn line for props taller than 150 uu.
- No overlap with any existing or new cover; a ground plane 10 uu tall or less
  is reported separately, not counted as cover.
- No leftover `RH_T_` or `RH_TEST_` staging actors.

The hub check uses the hub floor and every `RH_Warmup_Start_` and
`RH_Warmup_Overflow_` pad. It rejects a
prop inside the floor edge, within 150 uu of a pad, or overlapping another hub
prop.

The signature sits on the spawn perpendicular bisector, so its centre is the
same distance from pad A and pad B. `tools/court-check.js` measures both centres
and fails a signature with more than 100 uu of bias. If a live asset's bounds are
larger than expected, the script removes the court's unsaved new actors and
reports the failing label. Nothing is saved if a check fails. If a `SaveActor`
itself fails after the checks, the script reports the labels that were already
saved; it cannot undo a saved actor.

## 5. Performance

Six hub actors are in the map; the 50 court actors are not. The hub crates and
benches are at `lDMaxDrawDistance = 9000` on all 12 mesh components, read back
after save with `cover-pass --fix-draw --court hub`. The actor propagation flag
is off.
The script does **not** change shadow or dynamic indirect flags; the six hub
props keep their default flags. The base 270-prop cull and shadow sets are
unchanged.

The six hub actors are not in the 34.3 MiB publish-memory result. A new memory
calculation is required. **No frame-time or memory result is claimed for the
six hub props.** No court props were added.

## 6. Apply and verify

Open `RapidHub.umap` in UEFN with the MCP bridge on `127.0.0.1:8000`. The script
refuses to run if the current level is not RapidHub.

```bash
bun tools/cover-pass.js --plan               # print the plan; no editor access
bun tools/cover-pass.js --apply --court hub  # add, check and save the six hub pieces
bun tools/cover-pass.js --verify --court hub # read-only hub check
bun tools/cover-pass.js --fix-draw --court hub # repair and verify 9000 draw distance
```

The `--inventory` step is not optional. It checks the selected manifest for
unique, absolute paths. The six hub labels pass 6/6; the court manifest is a
plan, not an applied pass. The old family-by-family inventory is no longer the
gate because `FindAssets` returns a different set after each rollback; the
manifest is the stable list.

The hub apply succeeded on 11 December 2026: six pieces were added, checked and
saved. The 50 court pieces remain descoped: fourteen court applies failed and
nothing was saved. Do not use the old per-court court form as a completed pass.

After the hub apply:

```bash
bun run court-check-all
bun tools/cover-pass.js --verify --court hub
bun tools/cover-pass.js --fix-draw --court hub
bun run check
```

Then read the publish memory again and view the hub. The course atlas at
[`../site/index.html#courses`](../site/index.html#courses) is a design
illustration, not a screenshot of the new cover.

## 7. Status and limits

- **Split: 6 hub pieces applied; 50 court pieces descoped.** The live map has the base 270 court props and six new hub props; the court plan is kept for a future reduced pass. Court 02 would reach 84 actors with the 5-piece plan, over the 80 cap.
- **Separate skyline layer: 14 pieces saved.** Ten court landmarks and four hub landmarks sit outside every playable floor at 9000 uu draw. This is not the 50-piece court pass; that plan remains descoped.
- Fourteen court applies were rolled back. The new court props overlap the base tree/rock bounds (the giant `O2_Tree_*` canopies are the main collision), and several `FindAssets` paths do not reload after a rollback. **6 of 56 actors are saved; 0 of 50 court actors are saved.**
- The base ten courts, spawns, signs, lighting and bounds are unchanged and remain Done static. The hub has six extra cover pieces. The 34.3 MiB memory result is the base build and does not include them.
- `--inventory` checks the manifest's unique paths; `--verify --court hub` checks the live hub bounds and draw distance. Neither is a substitute for a human court placement pass or a live playtest.
- The six hub pieces were viewed in a south-facing editor render and a top-down
  editor render on 11 December 2026. The 50 court pieces were not viewed.
- No two-human duel, scale run, frame time or publish memory result exists for
  the new hub props.
- The two-human test remains the first release gate. The hub extra does not
  replace it; it gives the next build a better warm-up space.
