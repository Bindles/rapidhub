# Hub kit - one 90 x 90 warmup floor, built once at the origin

V1 has **one warmup hub**. It is not duplicated. The hub is the queue: an 8-pad ring, low cover, two 6 m platforms, a central Challenge Board and a training range. All of it sits inside a 90 x 90 m floor at the world origin, preserving the nominal 20 m side corridors and 35 m north/south clearances defined in [`arena-kit.md`](arena-kit.md).

All dimensions in Unreal units (uu): **1 m = 100 uu**. Floor footprint is **9000 x 9000 uu** (90 x 90 m); the barrier is 3 m high; the clear combat span inside it is **8900 x 8900 uu** because the 0.5 m barrier occupies the outer edge of the floor.

## 1. Coordinates and rules

- **X** east, **Y** north, **Z** up. Hub origin = centre of the floor at Z = 0.
- Floor top is **Z = 0**; every other piece is placed by its centre in section 4.
- Snap to **1 uu**. Barrier and floors use yaw steps of 90 degrees; spawn pads use 45 degrees; the two ramps use 0 and 180 degrees. The hub itself is placed with **yaw 0**.
- The four barrier walls are inset: centres at ±4475, inner faces at ±4450, outer faces at ±4500. The floor runs to ±4500, so the barrier stands fully on it. Clear span: **8900 x 8900**.
- **No doors, gates or openings.** Players enter and leave arenas only through `player_spawner_device.SpawnPlayer`; walking out of the hub must be impossible.
- **No ceiling.** Global sun and sky light the hub.
- **Platform deck tops are exactly Z = 600 (6 m).** No walkable surface is above 6 m. The barrier is 3 m, the board top is 3.5 m, and both billboard device centres are below 4 m.

## 2. Piece list

Twelve unique static meshes, four hub materials, eight spawn pads and seven other devices.

| ID | Mesh | Size (uu) | Size (m) | Material | Collision | Per hub |
|---|---|---|---|---|---|---:|
| FLOOR | `SM_Hub_Floor` | 9000 x 9000 x 50 | 90 x 90 x 0.5 | `MI_Hub_Floor` | BlockAll | 1 |
| BARRIER | `SM_Hub_Barrier` | 9000 x 50 x 300 | 90 x 0.5 x 3 | `MI_Hub_Barrier` | BlockAll | 4 |
| BARRIER_POST | `SM_Hub_BarrierPost` | 100 x 100 x 300 | 1 x 1 x 3 | `MI_Hub_Barrier` | BlockAll | 4 |
| PLATFORM | `SM_Hub_Platform` | 1600 x 1000 x 50 | 16 x 10 x 0.5 | `MI_Hub_Cover` | BlockAll | 2 |
| RAMP | `SM_Hub_Ramp` | 600 x 600 x 600 | 6 x 6 x 6 | `MI_Hub_Cover` | BlockAll | 2 |
| POST | `SM_Hub_Post` | 200 x 200 x 550 | 2 x 2 x 5.5 | `MI_Hub_Cover` | BlockAll | 8 |
| COVERBOX | `SM_Hub_CoverBox` | 300 x 300 x 150 | 3 x 3 x 1.5 | `MI_Hub_Cover` | BlockAll | 8 |
| LOWWALL | `SM_Hub_LowWall` | 800 x 50 x 150 | 8 x 0.5 x 1.5 | `MI_Hub_Cover` | BlockAll | 2 |
| BOARD_BASE | `SM_Hub_BoardBase` | 200 x 200 x 100 | 2 x 2 x 1 | `MI_Hub_Barrier` | BlockAll | 1 |
| BOARD | `SM_Hub_Board` | 300 x 50 x 250 | 3 x 0.5 x 2.5 | `MI_Hub_Barrier` | BlockAll | 1 |
| BOARD_GLOW | `SM_Hub_BoardGlow` | 280 x 10 x 230 | 2.8 x 0.1 x 2.3 | `MI_Hub_Accent` | NoCollision | 1 |
| RANGE_MARKER | `SM_Hub_RangeMarker` | 200 x 50 x 10 | 2 x 0.5 x 0.1 | `MI_Hub_Accent` | NoCollision | 5 |
| SPAWN | `player_spawner_device` | device | - | - | - | 8 |
| TARGET | `target_dummy_device` | device | - | - | - | 4 |
| BUTTON | `button_device` | device | - | - | - | 1 |
| SIGN | `billboard_device` | device | - | - | - | 2 |

**39 static meshes + 15 devices = 54 actors for the hub.**

`SM_Hub_Ramp` is a 45-degree wedge: its top runs from Z = 0 at the low edge to Z = 600 at the high edge over a 600 uu run. The high edge is local **-X**; yaw 0 puts it on the west platform, yaw 180 mirrors it on the east platform.

Spawner settings on all eight pads: **Respawn Alive Player: On**, **Visible in Game: Off**. Only the **north pad** has **Use as Island Start: On**; the other seven have it off. The Verse device chooses a random pad from `LobbySpawners` for respawns, so wire all eight.

Button settings: **Interaction Text: `CHALLENGE / ACCEPT`**, **Interaction Time: 1.0 s**, **Visible in Game: On**. Challenge billboard text: `CHALLENGE BOARD`. Range billboard text: `TRAINING RANGE`. Billboard text colour: `#F4B942`. Use the Target Dummy device defaults with auto-reset on and a 2.0 s reset if the build exposes it.

## 3. Materials

Create one parent, `M_Hub_Surface`, with parameters `BaseColor`, `Roughness`, `Metallic`, `EmissiveColor`, `EmissiveStrength`, and **World-Aligned** texture coordinates. Then four instances:

| Instance | Base color | Roughness | Metallic | Emissive | Used by |
|---|---|---:|---:|---|---|
| `MI_Hub_Floor` | `#1B2230` | 0.93 | 0.00 | none | Floor |
| `MI_Hub_Barrier` | `#2F3A4D` | 0.85 | 0.05 | none | Barrier, posts, board base/panel |
| `MI_Hub_Cover` | `#46536B` | 0.80 | 0.00 | none | Platforms, ramps, deck posts, crates, low walls |
| `MI_Hub_Accent` | `#F4B942` | 0.35 | 0.00 | `#F4B942` x 2.0 | Board glow, range markers |

Rules:

- Floor stays the darkest surface and cover the lightest, so the two levels and the cover read at a glance.
- The gold accent is the only emissive hub surface. It marks the Challenge Board and the training line; it is not a team colour.
- `BOARD_GLOW` and `RANGE_MARKER`: **Cast Shadow off**, **NoCollision**.
- World-aligned tile: **500 uu** (floor 18 x 18 tiles; barrier 18 x 1).
- No per-piece material instances, no decals, no hub lights in V1. Lighting is global sun + sky.

## 4. Hub assembly

Add these together; `(0,0,0)` is the hub origin on the floor. `+Y` is north, `+X` is east.

| Piece | Centre (X, Y, Z) | Yaw | Copies |
|---|---|---|---:|
| Floor | `(0, 0, -25)` | 0 | 1 |
| Barrier north | `(0, 4475, 150)` | 0 | 1 |
| Barrier south | `(0, -4475, 150)` | 0 | 1 |
| Barrier west | `(-4475, 0, 150)` | 90 | 1 |
| Barrier east | `(4475, 0, 150)` | 90 | 1 |
| Barrier posts | `(±4450, ±4450, 150)` | 0 | 4 |
| Platform deck west | `(-1800, 0, 575)` | 0 | 1 |
| Platform deck east | `(1800, 0, 575)` | 0 | 1 |
| Platform posts | `X = ±1100, ±2500`; `Y = ±400`; `Z = 275` | 0 | 8 |
| Ramp west | `(-700, 0, 300)` | 0 | 1 |
| Ramp east | `(700, 0, 300)` | 180 | 1 |
| Cover boxes, inner | `(±1500, ±2000, 75)` | 0 | 4 |
| Cover boxes, outer | `(±3000, ±1600, 75)` | 0 | 4 |
| Low walls | `(0, ±2500, 75)` | 0 | 2 |
| Board base | `(0, 0, 50)` | 0 | 1 |
| Board panel | `(0, 0, 225)` | 0 | 1 |
| Board glow | `(0, -30, 225)` | 0 | 1 |
| Button | `(0, -75, 180)` | 270 | 1 |
| Challenge billboard | `(0, -75, 380)` | 270 | 1 |
| Spawn north - island start | `(0, 3500, 0)` | 270 | 1 |
| Spawn north-east | `(2475, 2475, 0)` | 225 | 1 |
| Spawn east | `(3500, 0, 0)` | 180 | 1 |
| Spawn south-east | `(2475, -2475, 0)` | 135 | 1 |
| Spawn south | `(0, -3500, 0)` | 90 | 1 |
| Spawn south-west | `(-2475, -2475, 0)` | 45 | 1 |
| Spawn west | `(-3500, 0, 0)` | 0 | 1 |
| Spawn north-west | `(-2475, 2475, 0)` | 315 | 1 |
| Target dummies | `X = 1000, 2000, 3000, 4000`; `Y = -4200`; `Z = 0` | 90 | 4 |
| Range markers | `X = 1000, 1750, 2500, 3250, 4000`; `Y = -3150`; `Z = 5` | 0 | 5 |
| Range billboard | `(2500, -4350, 320)` | 90 | 1 |

Why these numbers:

- **Barrier inset.** Four 90 m walls at ±4475 meet at the corners; the floor still runs to ±4500. The 0.5 m loss keeps the barrier fully supported without expanding the 90 x 90 footprint or eating the 20 m side gap.
- **Pad ring.** Eight pads at 35 m radius, 45 degrees apart. Each pad has at least 9.5 m of clearance to the barrier inner face, so a respawn never starts against a wall. All eight face the centre.
- **Platforms.** 16 x 10 m decks at Z = 600, on four 2 x 2 m posts each. The 6 m ramps point inward and land 4 m from the origin, leaving a 3 m walking gap around the 2 m board base. The deck top is the 6 m cap; there is no cover or railing above it.
- **Board.** A 3 x 2.5 m panel on a 2 x 2 m plinth, centred exactly on the origin. The button and challenge billboard face south (`yaw 270`); the range billboard faces north (`yaw 90`) so it reads from inside the hub. The board is the central landmark and a centre-line blocker.
- **Training range.** Four dummies on the south wall's east half, 2.5 m in front of the barrier, all facing north. The line of five markers is 10.5 m in front of them and clear of the south spawn pad at X = 0.
- **Cover.** Eight 3 x 3 x 1.5 m crates and two 8 x 1.5 m low walls, placed as a 180-degree symmetric set. No cover is under a platform deck; the ramps and the board remain open lanes.

## 5. Interior layout and sightlines

```text
Y +4500  +--------------------------------------------------+
         | [NW]            [N]                   [NE]       |
         |          [C]                  [C]                |
         | [W] [==DECK W==] [BOARD] [==DECK E==] [E]        |
         |          [C]                  [C]                |
         | [SW]            [S]                   [SE]       |
         |             [T] [T] [T] [T]  range line          |
Y -4500  +--------------------------------------------------+
          X -4500                              +4500

  [N]/[NE]/... = spawn pads; [C] = 3 x 3 x 1.5 m crate
  DECK W/E = 6 m platform;    [T] = target dummy
  BOARD = central kiosk;      range line = five floor markers
```

- **Pad ring, not a spawn cluster.** Eight pads at 45-degree intervals spread a 32-player lobby and keep one spawn from owning the centre. The ring is symmetric under 180-degree rotation.
- **Central board.** It blocks the exact centre line, so no pad has a straight pre-fire lane through the middle. Both platform ramps land on opposite sides of it.
- **Platforms are risk/reward, not a tower.** At 6 m they see over the 3 m barrier but not into the 20 m arenas. There is no cover on top, so a player who takes the height is exposed when rotating.
- **Range is additive, not symmetric.** The south-east range is PvE content for a solo or odd lobby; it does not affect the 1v1v1 cover symmetry. The south spawn pad is 10 m west of the first dummy and outside the firing lane.
- **No dead ends.** Every crate is at least 3 m from another cover piece or a platform post; the ramp feet stop 3 m either side of the board base, and every pad has 9.5 m of clearance to the barrier.

## 6. Build once, then wire

1. Create `Content/RapidHub/HubKit` and the twelve meshes + four material instances above.
2. Build the floor and barrier first. Confirm the floor top is Z = 0 and the barrier inner faces are at ±4450.
3. Add the two platform decks, eight posts and two ramps. Check each deck top is exactly Z = 600 and each ramp meets its deck edge without a lip.
4. Add the eight crates, two low walls, board, glow and five range markers.
5. Group the geometry as `HubKit`. **Do not duplicate it**; there is only one hub.
6. Place the eight spawners, four dummies, one button and two billboards at the coordinates in section 4. Set the north spawner as the only island start.
7. Wire `LobbySpawners` in this order: N, NE, E, SE, S, SW, W, NW. The device randomises, so order is for the island-start pad and for your own bookkeeping, not matchmaking.
8. Wire `ChallengeButton` to the central button. Leave the range dummies unwired; they are player-facing practice targets.
9. Add the arena shells from [`arena-kit.md`](arena-kit.md), then the loadout granters/remover and the Verse device.

The hub geometry is not part of the arena duplication step. Editing one arena copy never changes the hub, and editing the hub never changes an arena.

## 7. Verification

| Check | Pass condition |
|---|---|
| Footprint | Floor is 9000 x 9000 uu; barrier outer faces at ±4500; clear span 8900 x 8900 between wall faces |
| Enclosure | No door, gap or jumpable step in the 3 m barrier; players cannot leave the hub on foot |
| Pad ring | 8 pads at 3500 uu radius, 45 degrees apart, all inside the barrier and facing the centre |
| Platform cap | Both deck tops at Z = 600; no walkable surface above 6 m; ramps meet the decks flush |
| Board | Base centred at (0,0), panel top at Z = 350, button reachable from the south face |
| Training range | 4 dummies at Y = -4200 facing north; 5 markers at Y = -3150; south spawn pad outside the lane |
| Cover | 8 crates and 2 low walls at the section 4 coordinates; 180-degree symmetry; no crate under a deck |
| Sightlines | From any pad, the centre is blocked by the board; no pad can see into an arena |
| Count | 39 static meshes + 8 spawners + 4 dummies + 1 button + 2 billboards = 54 actors |
| Materials | Only the four `MI_Hub_*` instances; glow/markers have no collision or shadow |

## 8. Deliberately not in the kit

Doors, gates, stairs, jump pads, elevators, ceilings, a second platform level above 6 m, platform railings, per-hub lights, team colours, decals, spectator areas, and arena geometry. The hub is one open FFA room; anything that adds a route above 6 m or closes the pad ring belongs in a later prop pass, not the V1 kit.
