# Screenshot and trailer camera spots

Status: **three live 1920×1080 captures exist; the six Creator Portal shots and
trailer are still open.** The captures are court 01 A, court 02 A and the hub
warmup HUD under `captures/live-2026-12-10/`. Shots 3–5 need a two-human session.
Editor daylight renders from `tools/court-shots.js` are not screenshots.

All coordinates are Unreal units. Court floors are at Z = 1000, so court cameras
use Z = 1200. **The live hub floor is also at Z = 1000**, so hub cameras use
Z = 1200, not the old Z = 200. The live hub floor is 6000 × 6000 uu and ends at
Y = 3000; do not set a camera on the boundary. Every camera uses pitch −5° and
FOV 90°. A spawn
camera faces the other spawn: A→B yaw 36.7°, B→A yaw 216.7°. Sign text and
centres come from [`court-signs.md`](court-signs.md). The hub board reads
`DUEL BOARD / Challenge & rematch`; its editor render is in
[`captures/level-review-2026-12-10/`](../captures/level-review-2026-12-10/README.md).

## 1. Six Creator Portal shots

| # | Shot | Camera spot | Action | Gate |
|---:|---|---|---|---|
| 1 | Warmup | Hub north pad, `(−128, 2372, 1200)`, yaw 270° | Face the central board; show at least three players fighting | Live warmup. A solo client is not enough. |
| 2 | Challenge | Hub, south of the board, `(0, −1200, 1200)`, yaw 90° | Press the board as the HUD notice appears | Live session; board notice visible |
| 3 | Duel start | Court 01 **Rapid Classic**, spawn A `(−15312, 11591, 1200)`, yaw 36.7° | Catch the 1 s countdown and the course name | Two-human session |
| 4 | Score | Court 02 **Tilted Block**, spawn A `(−6812, 11591, 1200)`, yaw 36.7° | Catch a 2–1 score line and a respawn | Two-human session |
| 5 | Re-pair | Hub, live `RH_Warmup_Start_05` at −157, −2752; camera `(−157, −2952, 1200)`, yaw 90° | Face the board; catch the queue HUD after a result | Two-human session |
| 6 | Training range | Hub, `(1908, −700, 1200)`, yaw 90° | Face the east target and the range line | Live session; can be solo |

## 2. Hub cameras

| Shot | Position (X, Y, Z) | Yaw | Subject |
|---|---:|---:|---|
| Warmup | −128, 2372, 1200 | 270° | North pad, central board, players fighting |
| Challenge | 0, −1200, 1200 | 90° | Board face, button, HUD challenge notice |
| Training range | 1908, −700, 1200 | 90° | East target, four-target line, cover |
| Re-pair | −157, −2952, 1200 | 90° | Queue HUD, warmup return, board in frame |

## 3. Court cameras

| Court | Name and sign | Spawn-A camera | Spawn-B camera | Clean subject | Use |
|---:|---|---|---|---|---|
| 01 | **Rapid Classic**<br>`RAPID CLASSIC`<br>−15702, 11231, 1081 | −15312, 11591, 1200; yaw 36.7° | −10188, 15409, 1200; yaw 216.7° | Six-box centre, both ramps, clear spawn line | Portal shot 3; trailer duel |
| 02 | **Tilted Block**<br>`TILTED BLOCK`<br>−6110, 11039, 1291 | −6812, 11591, 1200; yaw 36.7° | −1688, 15409, 1200; yaw 216.7° | Far-wall street front and gold building signs; keep the centre cover low | Portal shot 4; trailer duel |
| 03 | **Container Yard**<br>`CONTAINER YARD`<br>1298, 11231, 1081 | 1688, 11591, 1200; yaw 36.7° | 6812, 15409, 1200; yaw 216.7° | Far container stack and tight side lanes | Trailer b-roll |
| 04 | **Frozen Pond**<br>`FROZEN POND`<br>9798, 11231, 1081 | 10188, 11591, 1200; yaw 36.7° | 15312, 15409, 1200; yaw 216.7° | Far snow ridge and pines; keep the flat pond in the lower third | Trailer b-roll |
| 05 | **Desert Ruins**<br>`DESERT RUINS`<br>−15702, −8769, 1081 | −15312, −8409, 1200; yaw 36.7° | −10188, −4591, 1200; yaw 216.7° | Far colonnade of arches and columns | Trailer b-roll |
| 06 | **Jungle Temple**<br>`JUNGLE TEMPLE`<br>−14610, −2461, 1291 | −15312, −1909, 1200; yaw 36.7° | −10188, 1909, 1200; yaw 216.7° | Far temple arch, columns and vines | Trailer b-roll |
| 07 | **Bunker**<br>`BUNKER`<br>−14610, 4039, 1291 | −15312, 4591, 1200; yaw 36.7° | −10188, 8409, 1200; yaw 216.7° | Far bunker wall, doorway and container | Trailer b-roll |
| 08 | **Foundry**<br>`FOUNDRY`<br>10890, −8961, 1291 | 10188, −8409, 1200; yaw 36.7° | 15312, −4591, 1200; yaw 216.7° | Far central shelf and green container; keep the frame tight | Trailer b-roll; weakest spawn view |
| 09 | **Rooftops**<br>`ROOFTOPS`<br>10890, −2461, 1291 | 10188, −1909, 1200; yaw 36.7° | 15312, 1909, 1200; yaw 216.7° | Far antenna mast, AC units and roof signs | Trailer b-roll |
| 10 | **The Pit**<br>`THE PIT`<br>10890, 4039, 1291 | 10188, 4591, 1200; yaw 36.7° | 15312, 8409, 1200; yaw 216.7° | Far pit colonnade and arches | Trailer b-roll |

## 4. Trailer camera plan

| Time | Beat | Camera | Note |
|---:|---|---|---|
| 0–3 s | Spawn into warmup | Hub north pad, `(0, 3500, 200)`, yaw 270° | Title card; board ahead |
| 3–8 s | Fast warmup cuts | Hub north, east, south pads | Keep cuts under 1 s; show live fights |
| 8–13 s | Duel starts | Court 01 spawn A; Court 02 spawn A | Two-human session; countdown, first exchange |
| 13–17 s | Result and re-pair | Hub `RH_Warmup_Start_05` | Win beat, queue HUD, board in frame |
| 17–20 s | End card | Key art only | No island code until publication |

## 5. Capture rules

- Capture at 1920 × 1080 with the HUD on for at least three shots.
- Use live gameplay only. Do not mock a duel, HUD, score or course label.
- Shots 3–5 need a two-human session. Do not substitute an editor render.
- Check the sign face and the live lighting in the capture. The signs have not
  been visually reviewed. All 10 courts now have live views (01/02 at 1920×1080,
  03–10 at 800×450); a live sign view remains open.
- Court 04’s pond plane is a ground-plane exception, not cover. Court 08 is the
  weakest spawn view; keep the subject tight.
- Do not add a fake island code, URL or “play now” link.
