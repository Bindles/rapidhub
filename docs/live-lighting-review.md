# Live lighting review — courts 03–10

**Date:** 10 December 2026  
**Client:** `Rand-oo` (`c1b093066a2f4856b387fa1b20cb5263`), UEFN play-in, game `Running`.  
**Images:** `captures/live-lighting-2026-12-10/`, 800×450 `CaptureGameViewport` PNGs.

## Method

- `StartSession` at each court spawn: `location {x, y, z: 1000}`, `rotation {pitch: -5, yaw: 36.7}` for spawn A and `yaw: 216.7` for spawn B.
- Wait until the client is `Connected`, the game is `Running`, and a player pawn exists. For 03–06 and 08 A the pawn was at the requested spawn. Court 07 put the pawn at the court centre for both requests. For 08 B–10 B the player-state call returned a stale hub position while the live viewport showed the requested court; the exact pawn coordinate and yaw for those five views are not confirmed.
- Capture the live game viewport at 800×450. The player character and HUD are in the image; the court is judged around them.
- The 16 images below were taken before the fix; each session selected a different sky. The island Time of Day is now fixed to 10:00 PM (see the follow-up section).
- The live view shows the court under the sky that the session selected. It does not isolate the court's point-light tint from the sky or the directional light.

## Results

| Court | Spawn | Time of day | What the live view shows | Readable? | Image |
|---|---|---|---|---|---|
| 03 | A | Day, blue sky | Container Yard: orange walls, stacked containers, brick cover, rocks, barrels, flag | Yes | `court-03-spawn-a.png` |
| 03 | B | Dusk, orange horizon | Container Yard: containers, brick cover, rocks, long shadows | Yes | `court-03-spawn-b.png` |
| 04 | A | Night, moon and stars | Snowfield: blue snow, pines, dark cover | Yes, dark but readable | `court-04-spawn-a.png` |
| 04 | B | Day, blue sky | Snowfield: snow, pines, cover | Yes | `court-04-spawn-b.png` |
| 05 | A | Sunset, low sun, pink-orange sky | Desert Ruins: warm sand, arches, columns, pottery | Yes | `court-05-spawn-a.png` |
| 05 | B | Sunset, warm sky | Desert Ruins: arches, columns, warm sand | Yes | `court-05-spawn-b.png` |
| 06 | A | Day, blue sky | Jungle Temple: grass, jungle trees, temple arch, stone column, brick cover, flowerbed | Yes | `court-06-spawn-a.png` |
| 06 | B | Dusk, blue sky with a pink horizon | Jungle Temple: grass, temple columns, brick cover, flowerbed, shrubs | Yes | `court-06-spawn-b.png` |
| 07 | A | Night, stars | Bunker: blue snow, bunker walls, metal gates, barrels, rock. Player at the court centre, not the listed A point | Yes, dark but readable | `court-07-spawn-a.png` |
| 07 | B | Night, stars | Same centre position; camera pitched down at the floor. No separate court view | Floor only; no court view | `court-07-spawn-b.png` |
| 08 | A | Night, stars | Foundry: concrete floor, brick cover, metal frame, barrels, flag, snow mounds | Yes | `court-08-spawn-a.png` |
| 08 | B | Night, stars | Foundry: concrete floor, brick cover, metal scaffold, barrels, snow mounds | Yes | `court-08-spawn-b.png` |
| 09 | A | Dusk, blue-pink sky | Rooftops: concrete roof, brick cover, metal towers, AC units, snow mounds | Yes | `court-09-spawn-a.png` |
| 09 | B | Sunset, low sun, pink-orange sky | Rooftops: red metal towers, brick cover, AC units, barrels, snow mounds | Yes | `court-09-spawn-b.png` |
| 10 | A | Day, blue sky | The Pit: green grass, brick cover, stone arches, teal dome, flag, chest | Yes | `court-10-spawn-a.png` |
| 10 | B | Day, blue sky | The Pit: green grass, brick cover, stone arches, snow mounds, chest | Yes | `court-10-spawn-b.png` |

## Fixed-time follow-up

After the review, the island **Time of Day** was set from `DEFAULT` to
**10:00 PM** (`Hour22`) on `IslandSettings0`, saved, and read back. Two fresh
sessions (court 03 A and court 10 A) both loaded under the same night sky. Both
are readable and no spawn is dark: court 03's containers, brick cover and rocks
read, and court 10's grass, cover and dome read. The point tint still cannot be
isolated from the night ambient; B-07 stays partial for that reason.

Images: `captures/live-lighting-2026-12-10/court-03-night-fixed.png` and
`court-10-night-fixed.png`.

## What the review shows

- **No dark spawn in courts 03–10.** All eight are readable around the player. 04 A, 07 A, 08 A/B and 09 A are the darkest: night or dusk skies, blue snow, dark cover, but cover edges and walkable ground are visible. No spawn is pitch black. Courts 01 and 02 were viewed earlier at 1920×1080 with no dark spawn.
- **The original sessions had no fixed time.** 03 A is day and 03 B is dusk; 04 A is night and 04 B is day; 05 is sunset; 06 A is day and 06 B is dusk; 07 A/B are night; 08 A/B are night; 09 A is dusk and 09 B is sunset; 10 A/B are day. Under the original cycle, the same court could appear under a different sky after a restart. The court's own palette (orange containers, blue snow, warm sand, green jungle, blue bunker, concrete Foundry, red Rooftops towers, green Pit) stays; the light level and sky colour changed between the original sessions. The island is now fixed to 10:00 PM; the follow-up section records the check.
- **The point-light tint is not isolated.** The live view is dominated by the sky and directional light. A court's coloured point light cannot be separated from the sky in these images. The editor lighting table remains the source for the designed tint; these images show the combined live result.
- **Both 07 requests resolved to the court centre.** Both the 07 A and 07 B `StartSession` requests put the player at `(-12327, 6942, 1077)`, yaw 310, not at the listed A/B points. The 07 A image is that centre view, facing the court. The 07 B image is the same centre view with the camera pitched down at the floor, so it does not give a second court view. The live session gave no separate 07 A/B court views. The level has 10 A/B spawner pairs; this is a live-start limitation, not proof of one spawner.
- **The player character and HUD cover the centre of every image.** The view is a third-person game view, not a clean camera. The court is judged from the visible sides.

## Limits

- The exact pawn coordinate for 08 B–10 B is not confirmed. The live `GetLocalPlayerState` call returned the same stale hub position for those starts while the live viewport showed the requested court. The image is the live court; the coordinate and yaw logs are not usable.
- The per-court point-light tint remains a design value. The live review cannot prove it.
- The 07 live starts both resolved to the centre; no separate B court view was produced. The level has 10 A/B spawner pairs; the live start did not use the 07 A/B points.
- The player character covers the centre of each image; the court is judged around the character.
