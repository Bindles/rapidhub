# Level review renders — 10 December 2026

Editor renders from `SceneCaptureToolset.Capture`, mode `FinalImage`,
1920x1080, FOV 90, editor daylight, no HUD. Each file here is a 1280x720 JPEG
copy. They are **not** live game captures.

| File | Camera | What it shows |
|---|---|---|
| [`hub-overview.jpg`](hub-overview.jpg) | 0, 3900, 2600; yaw 270; pitch -35 | Hub from above: pads, cover, the Duel Board and the perimeter |
| [`hub-duel-board.jpg`](hub-duel-board.jpg) | -157, -2952, 1200; yaw 90 | `DUEL BOARD / Challenge & rematch` panel over the button, with cover |
| [`hub-target-east.jpg`](hub-target-east.jpg) | 1908, -200, 1300; yaw 90 | A training dummy near the wall, brick cover in the foreground |
| [`sign-01-rapid-classic.jpg`](sign-01-rapid-classic.jpg) | -15712, 11625, 1400; yaw 270 | Raised sign face `RAPID CLASSIC`, gold |
| [`sign-05-desert-ruins.jpg`](sign-05-desert-ruins.jpg) | -15735, -8375, 1400; yaw 270 | Raised sign face `DESERT RUINS`, gold |
| [`sign-08-foundry.jpg`](sign-08-foundry.jpg) | 10890, -8400, 1500; yaw 270 | Wall sign face `FOUNDRY`, pale gold |
| [`sign-10-the-pit.jpg`](sign-10-the-pit.jpg) | 10890, 4600, 1500; yaw 270 | Wall sign face `THE PIT`, pale gold |

## What this shows

- The four older signs (01, 03, 04, 05) were moved from the low corner
  position to the south wall. Their panel base is Z 1210 and their centre is
  Z 1291, the same as the 02 and 06–10 signs.
- All 10 sign faces render the court name. The 01–05 gold and the 02/06–10
  pale gold both read against the wall. Four faces are in this folder; the
  other six were viewed in the same 1920x1080 pass.
- The hub shows a legible Duel Board and one training dummy. The hub floor
  top is Z 1000, so hub cameras sit at Z 1200.

## What this does not show

- Live game lighting, HUD or a player view. No play-in client was used.
- Board use, target damage or any runtime device behaviour.
- Courts 03–10 under live night lighting. That check is still open.
