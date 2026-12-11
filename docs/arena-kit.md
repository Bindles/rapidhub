# Arena kit - one 50 x 50 shell, built once and duplicated twelve times

V1 geometry is **one identical shell**. The twelve themed layouts in [`design.md`](design.md) are V1.1 prop passes on top of this base, not twelve different rooms. Anything that differs per arena in V1 is the billboard number.

All dimensions in Unreal units (uu): **1 m = 100 uu**. Interior is 5000 x 5000 uu (50 x 50 m), walls 2000 uu (20 m) tall.

**As built in RapidHub:** the live ten-court shell uses 900 uu (9 m) walls at
Z 1000–1900, and the live hub is 60 x 60 m with 5 m boundary walls. This kit is
the design source, not an as-built record. See [`level-spec.md`](level-spec.md).

## 1. Coordinates and rules

- **X** east, **Y** north, **Z** up. Shell origin = centre of the arena floor at Z = 0.
- Floor top is **Z = 0**; all other pieces are placed by the centre coordinates in section 4.
- Snap to **1 uu**. Walls use yaw steps of 90 degrees, spawn pads 45 degrees. Every shell is placed with **yaw 0**, so local offsets are just added to the arena anchor.
- No doors or openings. Players enter only via the two spawner devices; an opening is a cross-arena sightline and a hard fail (AC-24).
- No ceiling. The open top supplies daylight and keeps the piece count down; 20 m walls are far above jump height.
- Hub platforms must stay **below 20 m** or the hub can see into the shells. Keep them at 6 m; hub geometry: [`hub-kit.md`](hub-kit.md).

## 2. Piece list

Six unique meshes, four materials. Build each as a box in Modeling mode (or a scaled cube prop); nothing here needs sculpting.

| ID | Mesh | Size (uu) | Size (m) | Material | Collision | Per shell |
|---|---|---|---|---|---|---:|
| FLOOR | `SM_Arena_Floor` | 5100 x 5100 x 50 | 51 x 51 x 0.5 | `MI_Arena_Floor` | BlockAll | 1 |
| WALL | `SM_Arena_Wall` | 1250 x 50 x 2000 | 12.5 x 0.5 x 20 | `MI_Arena_Wall` | BlockAll | 16 |
| POST | `SM_Arena_Post` | 100 x 100 x 2000 | 1 x 1 x 20 | `MI_Arena_Wall` | BlockAll | 4 |
| TRIM | `SM_Arena_Trim` | 4900 x 50 x 100 | 49 x 0.5 x 1 | `MI_Arena_Trim` | NoCollision | 4 |
| COVERBOX | `SM_Arena_CoverBox` | 200 x 200 x 150 | 2 x 2 x 1.5 | `MI_Arena_Cover` | BlockAll | 4 |
| PILLAR | reuse `SM_Arena_CoverBox`, scale (1.5, 1.5, 2.0) | 300 x 300 x 300 | 3 x 3 x 3 | `MI_Arena_Cover` | BlockAll | 1 |
| LOWWALL | `SM_Arena_LowWall` | 600 x 50 x 150 | 6 x 0.5 x 1.5 | `MI_Arena_Cover` | BlockAll | 2 |
| SPAWN_A | `player_spawner_device` | device | - | - | - | 1 |
| SPAWN_B | `player_spawner_device` | device | - | - | - | 1 |
| SIGN | `billboard_device` | device | - | - | - | 1 |

**32 static meshes + 3 devices per shell.** Twelve copies: 384 meshes, 24 spawner devices, 12 billboards = **420 actors**.

Spawner settings on both pads: **Respawn Alive Player: On**, **Use as Island Start: Off**, **Visible in Game: Off**. Billboard text: `ARENA 01` ... `ARENA 12`.

## 3. Materials

Create one parent, `M_Arena_Surface`, with parameters `BaseColor`, `Roughness`, `Metallic`, `EmissiveColor`, `EmissiveStrength`, and **World-Aligned** texture coordinates (so scaling the 12.5 m wall to 50 m never stretches a texture). Then four instances:

| Instance | Base color | Roughness | Metallic | Emissive | Used by |
|---|---|---:|---:|---|---|
| `MI_Arena_Floor` | `#232A36` | 0.92 | 0.00 | none | Floor |
| `MI_Arena_Wall` | `#39435A` | 0.85 | 0.05 | none | Walls, posts |
| `MI_Arena_Cover` | `#4A5570` | 0.80 | 0.00 | none | Crates, pillar, low walls |
| `MI_Arena_Trim` | `#31D0AA` | 0.40 | 0.00 | `#31D0AA` x 3.0 | Top trim only |

Rules:

- Floor stays the darkest surface, cover the lightest, so silhouettes and cover read at a glance.
- Trim is the only emissive surface: a continuous teal band at 19-20 m, visible above the shells from the hub and readable as an arena edge.
- Trim mesh: **Cast Shadow off, NoCollision**.
- If using a tiled base material instead of world-aligned, set the tile to **500 uu** (floor 10 x 10 tiles, wall 2.5 x 4).
- No team colours, no per-arena material instances, no decals. One palette for all twelve keeps duplication mechanical and shader cost flat.

Lighting is global (sun + sky). Do not add per-arena lights in V1. If the island is built at night, add exactly one `point_light_device` per shell at `(0, 0, 1800)`, 4000 lm, attenuation radius 3000, shadows off - 12 lights total, not 24.

## 4. One-shell assembly

Add these together; `(0,0,0)` is the shell origin on the floor.

| Piece | Centre (X, Y, Z) | Yaw | Copies |
|---|---|---|---:|
| Floor | `(0, 0, -25)` | 0 | 1 |
| Wall north | `X = -1875, -625, 625, 1875`; `Y = 2525`; `Z = 1000` | 0 | 4 |
| Wall south | same X; `Y = -2525`; `Z = 1000` | 0 | 4 |
| Wall west | `X = -2525`; `Y = -1875, -625, 625, 1875`; `Z = 1000` | 90 | 4 |
| Wall east | `X = 2525`; same Y; `Z = 1000` | 90 | 4 |
| Posts | `(±2500, ±2500, 1000)` | 0 | 4 |
| Trim north / south | `(0, ±2475, 1950)` | 0 | 2 |
| Trim west / east | `(±2475, 0, 1950)` | 90 | 2 |
| Pillar | `(0, 0, 150)` | 0 | 1 |
| Crates | `(±1000, ±1000, 75)` | 0 | 4 |
| Low walls | `(0, ±1800, 75)` | 0 | 2 |
| Spawn A | `(-2000, -2000, 0)` | 45 | 1 |
| Spawn B | `(2000, 2000, 0)` | 225 | 1 |
| Billboard | `(0, 2400, 300)` | 270 | 1 |

Why these numbers:

- Floor is 5100 wide so the 50 uu walls stand fully on it; interior clear span stays 5000.
- Walls sit **outside** the 5000 interior: inner face at ±2500, outer at ±2550. Four 12.5 m panels per side tile exactly, no sliver pieces.
- Corner posts are centred on ±2500, so they cover the butt joints and intrude only 50 uu into the play space.
- Trim is 4900 long so it butts the corner posts (±2450) instead of intersecting them.
- Spawn pads are 500 uu off the inner wall and face the centre (A yaw 45, B yaw 225).
- The billboard is on the north wall, facing into the arena (yaw 270), 1 m off the wall at 3 m height.

## 5. Interior layout and fairness

```text
Y +2500  +--------------------------------+
         |                      [B]       |     A/B = spawn pads
         |      [C]       [C]             |     C   = crate (2 x 2 x 1.5 m)
         |              [W]               |     P   = pillar (3 x 3 x 3 m)
         |              [P]               |     W   = low wall (6 x 0.5 x 1.5 m)
         |              [W]               |
         |      [C]       [C]             |
         |  [A]                           |
Y -2500  +--------------------------------+
          X -2500                    +2500
```

- **180-degree rotational symmetry** (X,Y -> -X,-Y): identical cover for both players, no strong side.
- **No spawn-to-spawn sightline:** the A-B line runs through the pillar, with the two diagonal crates as secondary blockers. Neither pad can be pre-fired from the other.
- Every gap between cover pieces is at least 6 m, and the perimeter lane is 6.75-14 m, so nothing is a pixel gap or a trap.
- The pillar and crates create a centre loop instead of a single long lane.
- Cover heights (1.5 m crates/low walls, 3 m pillar) are jump-proof but camera-readable: you can see over the low cover, not the pillar.

## 6. The twelve anchors

All shells at **yaw 0**. The to-scale plan in `map-layout.svg` draws this grid; it guarantees the 20 m corridors.

| # | X | Y | Array index |
|---:|---:|---:|---:|
| 1 | -10500 | 10500 | 0 |
| 2 | -3500 | 10500 | 1 |
| 3 | 3500 | 10500 | 2 |
| 4 | 10500 | 10500 | 3 |
| 5 | -9000 | 3500 | 4 |
| 6 | -9000 | -3500 | 5 |
| 7 | 9000 | 3500 | 6 |
| 8 | 9000 | -3500 | 7 |
| 9 | -10500 | -10500 | 8 |
| 10 | -3500 | -10500 | 9 |
| 11 | 3500 | -10500 | 10 |
| 12 | 10500 | -10500 | 11 |

- Footprint: **260 x 260 m** (X and Y from -13000 to 13000), inside the 350 x 300 budget.
- Hub is 90 x 90 at the origin. Gap to the side arenas: **2000**. Gap from the top/bottom rows to the side arenas: **2000**. Gap from the hub to the top/bottom rows: **3500** (the side arenas force it).
- Index order is A1 -> A12, left to right on the top row, then the side pairs, then the bottom row, matching `map-layout.svg`.
- `ArenaSpawnA[i]` / `ArenaSpawnB[i]` use this index. Wiring order is the only thing that can pair players into different rooms.

## 7. Build once, duplicate twelve times

1. Create `Content/RapidHub/ArenaKit` and the six meshes + four material instances above.
2. Build **one shell at the world origin** exactly per section 4.
3. Select all 32 meshes and the 3 devices, group them, name the group `Arena01`.
4. Duplicate the group 11 times and move each copy to its anchor in section 6. **Do not rotate any copy.**
5. Rename `Arena01` ... `Arena12` and set each billboard to `ARENA 01` ... `ARENA 12`.
6. Run the section 8 checks on one shell before wiring.
7. Wire the 24 spawners: for each index, `ArenaSpawnA[i]` = that arena's A pad, `ArenaSpawnB[i]` = its B pad, in the table order.
8. Only then add the loadout granters, remover and challenge button for the hub.

Do not edit one copy after duplicating and leave the other eleven stale. Either edit the template and re-duplicate all twelve, or accept that shells are now individually maintained.

## 8. Verification (per shell, then spot-check three)

| Check | Pass condition |
|---|---|
| Interior | Clear span 5000 x 5000 uu; wall top at Z = 2000 |
| Seams | No visible gap at panel joints; posts cover all four corners |
| Spawns | Pads at (-2000,-2000) and (2000,2000), 4000 uu apart, both facing the centre |
| Sightline | From each pad, the opposite pad is fully hidden by the pillar |
| Enclosure | No opening in any wall; no view into another arena from the hub |
| Count | 1 floor, 16 walls, 4 posts, 4 trim, 1 pillar, 4 crates, 2 low walls, 2 spawners, 1 billboard |
| Anchors | No two shells closer than 2000 uu; hub clear by 2000 (sides) / 3500 (top and bottom) |
| Materials | Only the four `MI_Arena_*` instances; trim has no collision and no shadow |

## 9. Deliberately not in the kit

Doors, stairs or ramps (players are teleported), ceilings, per-arena lights, themed props, team colours, spectator areas, and arena-specific geometry. Those are V1.1 prop passes on this base; adding them to the kit would end the "one shell, twelve copies" guarantee.
