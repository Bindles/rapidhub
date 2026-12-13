# Hub first minute — flow plan

Status: **FINAL PATH PLAN (static), 13 December 2026. Five hub renders
reviewed; the live walkthrough is not run.** This page plans the first minute in the hub. It adds
no actor and moves no actor. It is a coordinate check and a walking model, not a
playtest.

The as-built hub is **6000 × 6000 uu** with its floor top at Z 1000. The
9000 × 9000 hub in [`hub-kit.md`](hub-kit.md) is the design source, not the live
size. See [`level-spec.md`](level-spec.md) for the as-built hub status.

## 1. What is in the hub

| Item | Saved position | Note |
|---|---|---|
| Floor | 6000 × 6000 uu, top Z 1000 | The play area ends at ±3000. |
| Challenge Board | `(0, 0)` | The board faces south. It is the centre landmark. |
| Start pads | About a 2750 uu ring | 8 pads. `RH_Warmup_Start_05` is saved at `(-157, -2752)`. The other ring positions are approximate. |
| Overflow pads | Not plotted | 24 pads. With the 8 start pads the hub has 32 lobby spawns. |
| Warmup crates | `(1600, 700)`, `(-1600, 700)`, `(1600, -700)`, `(-1600, -700)` | Four low crates, saved 11 December 2026. |
| Warmup benches | `(0, 1600)`, `(0, -1600)` | Two low benches, saved 11 December 2026. |
| Training targets | East, West, North and South | Four targets. Their exact positions are not in the docs. |

The six cover pieces are an extra layer on the base hub. The hub also has ten
detail props. The six cover pieces pass the hub check 6/6 with 0 overlaps. See
[`cover-variety-pass.md`](cover-variety-pass.md).

## 2. First-minute beats

The times use a **600 uu/s walking model**. They are not measured player
speeds. A sprint, a fight or a respawn changes them.

| Time | Beat | What happens | Model |
|---:|---|---|---|
| 0–3 s | Spawn and read | Face the board. The pad ring shows four routes: board, range, cover, fight. | 0–1800 uu |
| 3–8 s | Take cover | A north or south pad is 1150 uu from the nearest bench, about 1.9 s. The nearest crate is 2600 uu, about 4.3 s. | 1800–4800 uu |
| 8–20 s | First exchange | Fight around the crates and benches. The board stays visible as the centre landmark. | 4800–12000 uu |
| 20–40 s | Board check | Approach the board from a bench or crate. The panel and button face south; a statue sits on the south centre line. | 12000–24000 uu |
| 40–60 s | Duel or second fight | A duel start, or a second warmup life after the 0.3 s respawn. | 24000–36000 uu |

The board is **2750 uu** from the north and east pads, about 4.6 s at the model
speed. The east pad is **1346 uu** from the north-east crate, about 2.2 s.

## 3. Three first-minute routes

### Board rush

- **Route:** spawn, run straight to the board, press it.
- **Reward:** the earliest challenge or rematch offer. The board is the only
  social input.
- **Risk:** the board can be reached from any side, but only the south face has
  the panel and button. A player who runs the centre line is exposed to every
  pad. Approach from a bench or a crate, not from the spawn line.

### Cover first

- **Route:** spawn, take the nearest bench or crate, then move to the board.
- **Reward:** the first warmup fight starts from cover. The north and south
  benches are 1.9 s from the north or south pad.
- **Risk:** a player who stays on cover gives up the first board press. The
  board may be used by another player.

### Range first

- **Route:** spawn, go to one of the four target directions, take a few shots,
  then return to the centre.
- **Reward:** a warm aim before the first duel. The range is player-facing and
  needs no queue.
- **Risk:** the range is away from the board. The exact target positions are not
  documented, so this page does not give a distance or a time. A player at the
  range can miss a board offer.

No new geometry is needed. The board, six cover pieces and four target
directions already make the three routes.

**Final decision (13 December):** the path, the five beats and the 600 uu/s
model are frozen as design intent. No new geometry. The five live checks in
section 4.5 measure them. See [`level-final.md`](level-final.md).

## 4. First-minute path, render pass

Reviewed on 13 December 2026: the hub overview, duel-board and east-range
renders in [`captures/level-review-2026-12-10/`](../captures/level-review-2026-12-10/README.md),
plus `.review/hub.png` (south camera) and `.review/hub-top.png` (top-down).
These are editor renders under a daylight sky, not live views. **No actor was
added, moved or removed for this plan.**

Section 2 sets the clock, section 3 sets the choice, and this section gives the
shared shape of the walk.

### 4.1 What the renders show

| Render | Read |
|---|---|
| Hub overview | One open walled room. The board is a small kiosk with a gold sign and a pale panel at the centre. Four crates and two benches sit between the pad ring and the board. Larger dark window frames and brick walls stand around it, so the board reads by its sign, not by its size. |
| Duel board, south | The `DUEL BOARD / Challenge & rematch` sign and the pale panel show at eye height. A brick wall on the left and a large stone cube on the right frame the board. The south approach is flat and open. |
| South camera, 2400 uu out | A horse statue stands between the south pad and the board, close to the centre line. From this camera it sits in front of the board; the sign still shows above it. |
| Top-down | The board sits in a cover pocket. A brown wall and a brick run are tight on two sides. The south face is the open side. |
| East range | A training dummy stands near the wall on a base, behind a low brick half-wall. The east target shows; the other three target positions are not documented. |

Two reads drive the path:

1. **The board is a landmark, not a beacon.** It is small in a 6000 uu room and
   reads by its sign. It reads best from inside the cover ring, about 1800 uu
   out.
2. **The panel and button face south.** A player from a north-side pad reaches
   the back of the board first. The back is not the reading side.

### 4.2 The spine

Five waypoints. Distances use the saved pad, bench and crate positions. Times use
the 600 uu/s model.

| # | Waypoint | Leg | Time | What the player sees |
|---:|---|---:|---:|---|
| 0 | Spawn pad | — | 0 s | The board sign at the centre, 2750 uu away |
| 1 | First cover | 1150–1346 uu | 1.9–2.2 s | A bench or crate; the board partly screened |
| 2 | Board shoulder | 900–1500 uu | 1.5–2.5 s | The panel and button at an angle |
| 3 | Panel face | 650–950 uu | 1.1–1.6 s | The pale panel and the top sign |
| 4 | Court hand-off | — | — | A duel start; the court spawn |

**From the south pad the button is about 4.5 s away. It is about 6.0 s from the
north pad and about 6.3 s from the north-east and north-west pads.** The old
4.6 s figure is the pad-to-centre line. It is not the time to the button from
every pad.

Rules:

- **Do not cross the centre.** Move on the 1600–1750 uu cover ring. Cover is
  within about 920 uu at every step.
- **Take the first cover on your own side.** It is the shortest leg and it
  starts the first fight from cover.
- **Offset the last leg 300–400 uu east or west.** The statue sits on the south
  centre line. Keep the panel in view and do not walk into the statue.
- **Check the press radius.** The panel and button are on the south face. If the
  prompt only works near the button, a north-side pad pays the longer time. That
  is not tested.

### 4.3 First leg by pad

| Pad | Saved point | First cover | Distance | Time | Note |
|---|---|---:|---:|---:|---|
| 01 North | 0, 2750 | Bench N | 1150 | 1.9 s | Bench N is on the direct line |
| 02 North-east | 1945, 1945 | Crate NE | 1292 | 2.2 s | The crate is 640 uu east of the line |
| 03 East | 2750, 0 | Crate NE or SE | 1346 | 2.2 s | The crates flank the line |
| 04 South-east | 1945, −1945 | Crate SE | 1292 | 2.2 s | The statue is west of the line |
| 05 South | −157, −2752 | Bench S | 1163 | 1.9 s | Bench S and the statue are on the line |
| 06 South-west | −1945, −1945 | Crate SW | 1292 | 2.2 s | The crate is 640 uu west of the line |
| 07 West | −2750, 0 | Crate NW or SW | 1346 | 2.2 s | The crates flank the line |
| 08 North-west | −1945, 1945 | Crate NW | 1292 | 2.2 s | Crate NW and Bench N flank the line |

### 4.4 Court entrances and the hand-off

The hub has **no court entrances**. [`hub-kit.md`](hub-kit.md) forbids doors,
gates and openings. A player enters a court only when a duel starts and
`player_spawner_device.SpawnPlayer` moves them. The last hub waypoint is the
board shoulder. The court entrance is the spawn pad on the other side.

Each court has one sign at the entrance corner:

- It is **552 uu south of spawn A**, on the south wall, at Z 1291, facing north.
- It is 400 uu west of spawn A on courts 01, 03 and 04, 423 uu west on 05, and
  702 uu east on 02 and 06–10.
- Spawn B is 3818 uu north of spawn A.

So the read differs by spawn:

| Spawn | Sign | Read |
|---|---|---|
| A | 552 uu behind the player | An arrival marker; the player faces spawn B |
| B | About 4.4k uu south and 4.4k–5.5k uu west | A far-corner marker; the centre cover may block it |

The HUD course line (`COURSE · {Name}`) is the only entrance read that works at
both spawns. The code sets the line when the duel is created, before the arena
spawn, and keeps it through the duel (`UpdateHud`). A live course line was not
viewed, so this plan does not claim a view.

The hand-off needs no new geometry. It is the existing teleport. A player on the
cover ring leaves from a good frame. A player at the range edge leaves from a
side wall.

### 4.5 Live walk-through sheet

Run this in a live or private session on the current build, not in the editor.
Walk, do not sprint, and keep the HUD on. Check 5 needs a second player. Record
the build date with every result.

| # | Check | Steps | Record | Pass rule |
|---:|---|---|---|---|
| 1 | Spine time | Start at pad 01. Start the timer when you gain control. Walk the section 4.2 cover-ring line to the south panel. Stop the timer when the press prompt shows. Repeat from pad 05. Do not cross the centre. | Time for each pad; any detour, blocked step or statue contact. Compare each time with the model: 6.0 s north and 4.5 s south. | Both runs reach the panel with no blocked step and no centre crossing. A time outside the model is a model gap, not a route fail. |
| 2 | Board sign from the ring | From each of the eight pads, stand at eye height and look at the board. Do not move closer. | Yes or no per pad; the cover piece that blocks, if any. | 8 of 8 pads read the top sign text, not only the glow. |
| 3 | Press side and radius | From the south, walk to the panel until the prompt shows. Note the farthest point that works. Then try the north/back face. | Farthest south press point, in paces or uu; whether the back face also works. | The south face works. Keep the radius and the back result for the north-path time; the back is not a pass condition. |
| 4 | Statue line | Walk the south centre line from the pad to the panel. Repeat with a 300–400 uu east or west offset. | Does the direct line hit the statue? Which offset keeps the panel in view? | The direct line is clear, or the offset line reaches the panel with no statue contact and no detour. |
| 5 | Course line at the spawns | Start a duel from the board shoulder. At spawn A, turn to the sign. At spawn B, look south-west. Watch the HUD through the 1 s countdown. | `COURSE · {Name}` text at each spawn; whether it shows during the countdown; what the physical sign shows. | The course line is visible at both spawns during the countdown and names the correct court. |

None of these ran. Check 5 confirms the code behavior in section 4.4; a pass
still needs the HUD line seen on screen.

UEFN has no live ruler. For any uu figure, measure the spot in the UEFN viewport
after the run, or record it in paces and mark the uu value as an estimate.

## 5. Static checks

These are coordinate checks, not a live walk.

| Check | Result |
|---|---|
| Board inside the floor | Yes. `(0, 0)` is 3000 uu from every edge. |
| Start pads inside the floor | Yes. The ring is about 2750 uu; the floor edge is 3000 uu. |
| Crates inside the floor | Yes. The farthest crate edge is under 1850 uu from the centre. |
| Benches inside the floor | Yes. `(0, ±1600)` is 1400 uu from the north or south edge. |
| Nearest cover from a pad | **1150 uu** (north/south pad to bench). |
| Nearest crate from a pad | **2600 uu** (north/south pad to crate); **1346 uu** from the east pad. |
| Board from a pad | **2750 uu**. |
| Cover clear of the pad ring | Yes. All six cover centres are inside an 1800 uu radius; the pads are at about 2750 uu. |
| Lobby spawn count | **32**: 8 start pads + 24 overflow pads. |
| Target positions | **Not documented.** Only the four directions are known. |

## 6. Gaps

- No live walk of the section 4 path. The press radius, the statue clearance
  and the sign read at both spawns are not checked.
- No live board use. No challenge, accept, cancel or expiry was tried.
- No live range practice. No target was hit in a session.
- No human review of the hub flow.
- The exact target and overflow-pad coordinates are not in the docs.
- The 600 uu/s timing is a model. No player route was timed.
- The hub cover has no memory or frame result for the six new pieces.

## 7. Sources

- [`../tools/hub-flow.json`](../tools/hub-flow.json) has the saved coordinates
  and the beat model.
- [`cover-variety-pass.md`](cover-variety-pass.md) has the six saved cover
  pieces and the hub check.
- [`level-spec.md`](level-spec.md) has the as-built hub size and the open live
  gates.
- [`screenshot-spots.md`](screenshot-spots.md) has the hub camera spots.
- [`hub-kit.md`](hub-kit.md) is the 9000 uu design source, not the live hub.
