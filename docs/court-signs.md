# Court entrance signs

Ten physical billboard signs stand at the entrance corner of courts 01–10. Each
sign shows the court name from `ArenaNames`.

Added on 9 December 2026 with
`EditorToolset.LevelToolset.AddToSceneFromAsset`, using the project's
`PID_Device_Billboard` asset. Each actor was renamed, configured and saved.

## Placement

The 01 and 03–05 signs first used the original recipe: 400 uu west and 350 uu
south of spawn pad A, yaw 45. On 10 December 2026 those four signs were moved
to the south wall and raised to match the other six: panel base Z 1210, centre
Z 1291, yaw 180, about 195 uu inside the wall face. The 02 sign sits near its
south-west entrance; the five 06–10 signs sit at the south wall. The table uses
the live bounds centre, not the actor pivot.

| Actor | Court | Text | Centre (X, Y, Z) | Text size |
|---|---|---|---:|---:|
| `RH_Court_01_Sign` | Rapid Classic | `RAPID CLASSIC` | -15712, 11039, 1291 | 24 |
| `RH_Court_02_CourseSign` | Tilted Block | `TILTED BLOCK` | -6110, 11039, 1291 | 21 |
| `RH_Court_03_Sign` | Container Yard | `CONTAINER YARD` | 1288, 11039, 1291 | 24 |
| `RH_Court_04_Sign` | Frozen Pond | `FROZEN POND` | 9788, 11039, 1291 | 24 |
| `RH_Court_05_Sign` | Desert Ruins | `DESERT RUINS` | -15735, -8961, 1291 | 24 |
| `RH_Court_06_CourseSign` | Jungle Temple | `JUNGLE TEMPLE` | -14610, -2461, 1291 | 21 |
| `RH_Court_07_CourseSign` | Bunker | `BUNKER` | -14610, 4039, 1291 | 21 |
| `RH_Court_08_CourseSign` | Foundry | `FOUNDRY` | 10890, -8961, 1291 | 21 |
| `RH_Court_09_CourseSign` | Rooftops | `ROOFTOPS` | 10890, -2461, 1291 | 21 |
| `RH_Court_10_CourseSign` | The Pit | `THE PIT` | 10890, 4039, 1291 | 21 |

## Settings

| Option | Value |
|---|---|
| Text | Court name, as above |
| Text size | 24 on 01 and 03–05; 21 on 02 and 06–10 |
| Text color | Gold `#F4B942` on 01 and 03–05; warm gold `#E6C975` on 02 and 06–10 |
| View distance | 6 tiles |
| Show border | Off (no collision) |
| Display mode | Two Sided |

## Checks

| Check | Result |
|---|---|
| Signs found by `tools/sign-check.js` | 10 of 10 |
| Text value matches the court name | 10 of 10 |
| Text size, color, view distance, border and mode read from the live device | 10 of 10 |
| Sign faces and both gold shades viewed in 1920x1080 editor renders | 10 of 10; 01–05 gold, 02 and 06–10 pale gold. See [`captures/level-review-2026-12-10/`](../captures/level-review-2026-12-10/README.md) |
| Moved four signs clear the wall and both pads | 4 of 4; court 01 pad gap 402 uu and wall gap 194 uu |
| New props overlap a sign | 0 in the 02–10 court checks; the signs are in the checked base set |
| `SaveActor` returned success | 10 of 10 (not reloaded) |

The 01, 03, 04 and 05 faces show the gold text directly on the wall; the 02
and 06–10 faces sit on a dark backplate. Both forms read, and the difference is
recorded here, not hidden.

All 10 faces were **viewed** in 1920x1080 editor renders on 10 December 2026.
Each face shows the court name; both gold shades read against the walls. The
9 December camera test showed only walls because the camera pointed at the wall
above the sign, not because the sign was hidden. A live-session view is still
open.

## Still open

- A live-session sign view is still open. The faces were viewed in editor
  renders only.
- 10 point lights are placed; live views exist for all 10 courts (01/02 at 1920x1080, 03–10 at 800x450). A live sign view is open. See [`live-lighting-review.md`](live-lighting-review.md).
