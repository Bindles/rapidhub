# Live lighting captures — courts 03–10

Live UEFN play-in client **Rand-oo** (`c1b093066a2f4856b387fa1b20cb5263`), game
`Running`. Each file is an 800×450 `CaptureGameViewport` PNG from the live game,
not an editor render. The player character and warmup HUD are in every image.

| Court | Spawn A | Spawn B |
|---|---|---|
| 03 | [court-03-spawn-a.png](court-03-spawn-a.png) | [court-03-spawn-b.png](court-03-spawn-b.png) |
| 04 | [court-04-spawn-a.png](court-04-spawn-a.png) | [court-04-spawn-b.png](court-04-spawn-b.png) |
| 05 | [court-05-spawn-a.png](court-05-spawn-a.png) | [court-05-spawn-b.png](court-05-spawn-b.png) |
| 06 | [court-06-spawn-a.png](court-06-spawn-a.png) | [court-06-spawn-b.png](court-06-spawn-b.png) |
| 07 | [court-07-spawn-a.png](court-07-spawn-a.png) | [court-07-spawn-b.png](court-07-spawn-b.png) |
| 08 | [court-08-spawn-a.png](court-08-spawn-a.png) | [court-08-spawn-b.png](court-08-spawn-b.png) |
| 09 | [court-09-spawn-a.png](court-09-spawn-a.png) | [court-09-spawn-b.png](court-09-spawn-b.png) |
| 10 | [court-10-spawn-a.png](court-10-spawn-a.png) | [court-10-spawn-b.png](court-10-spawn-b.png) |

Notes:

- 07 A and 07 B both resolved to the court centre; 07 B looks down at the floor.
  The live session gave no separate 07 A/B court views.
- 08 B–10 B show the requested court, but the player-state call returned a stale
  hub position. The exact pawn coordinate is not confirmed.
- 04 A, 07 A, 08 A/B and 09 A are the darkest; no spawn is pitch black.

## Fixed-time follow-up

The island Time of Day is fixed to **10:00 PM** (`Hour22`) and saved. Two fresh
sessions both loaded at night; the court is readable and no spawn is dark.

| Court | Image |
|---|---|
| 03 A | [court-03-night-fixed.png](court-03-night-fixed.png) |
| 10 A | [court-10-night-fixed.png](court-10-night-fixed.png) |

The 16 images above were taken before the fix, so their skies vary. The point
tint is still not isolated from the night ambient.

Detailed table and findings: [`docs/live-lighting-review.md`](../../docs/live-lighting-review.md).
