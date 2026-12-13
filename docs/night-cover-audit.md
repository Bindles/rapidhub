# Night cover audit — tints and live scorecard

Status: **PALETTE FROZEN, 13 December 2026. No live scorecard entry exists.**
The ten saved tints are the final palette for the live check. The visual check
is open. This page does not claim that any court reads at night. See
[`level-final.md`](level-final.md).

The island Time of Day is fixed to **10:00 PM**. Each court has one point light
at its centre, Z 2800. The light tints are saved settings, not a visual review.
See [`court-dressing.md`](court-dressing.md) and
[`live-lighting-review.md`](live-lighting-review.md).

## 1. What this checks

The question is not "is the court lit". The question is "does the cover read
against the floor at night". Four reads matter:

1. **Silhouette:** can a player see the cover shape against the floor?
2. **Cover face:** can a player see the face they will fight around?
3. **Spawn floor:** is the floor at each spawn clear, with no dark patch?
4. **Sign:** is the entrance sign readable from the spawn view?

Silhouette, cover face and spawn floor need a live screenshot. The sign is
scored from a live turn at each spawn; it needs no extra saved shot. The tint
model below only checks that the saved light colour is not near-black.

## 2. Tint model

The model converts each saved tint from sRGB to linear light, then computes
relative luminance:

`Y = 0.2126 R + 0.7152 G + 0.0722 B`

`Chroma` is `max(R,G,B) - min(R,G,B)`. A tint passes the model rule when
`Y >= 0.70` and `chroma <= 0.45`.

| Court | Theme | Tint (R, G, B) | Luminance Y | Chroma | Model |
|---:|---|---|---:|---:|---|
| 01 | Rapid Classic | 1.00, 0.93, 0.82 | 0.87 | 0.18 | Pass |
| 02 | Tilted Block | 1.00, 0.80, 0.55 | 0.66 | 0.45 | **Low Y** |
| 03 | Container Yard | 0.82, 0.90, 1.00 | 0.77 | 0.18 | Pass |
| 04 | Frozen Pond | 0.65, 0.85, 1.00 | 0.65 | 0.35 | **Low Y** |
| 05 | Desert Ruins | 1.00, 0.78, 0.55 | 0.64 | 0.45 | **Low Y** |
| 06 | Jungle Temple | 0.72, 1.00, 0.82 | 0.86 | 0.28 | Pass |
| 07 | Bunker | 1.00, 0.72, 0.60 | 0.58 | 0.40 | **Low Y** |
| 08 | Foundry | 1.00, 0.78, 0.52 | 0.64 | 0.48 | **Low Y, high chroma** |
| 09 | Rooftops | 0.78, 0.86, 1.00 | 0.70 | 0.22 | Pass |
| 10 | The Pit | 1.00, 0.78, 0.72 | 0.66 | 0.28 | **Low Y** |

**Result: 4 of 10 tints pass the model rule.** Courts 02, 04, 05, 07, 08 and
10 are below `Y 0.70`; court 08 is also above `chroma 0.45`. Court 09 is at the
threshold.

This is **not** a finding that those courts are dark. It means their saved tint
is not bright on its own. The night ambient, the floor material and the cover
material also set the read. The live scorecard is the authority. Put courts 07,
05, 08, 04, 02 and 10 first in the live check.

**Final decision (13 December):** keep the ten saved tints. Do not change a tint
before the live scorecard. If a court fails, change one thing on that court
only, as in section 4. Do not raise the global brightness.

## 3. Live scorecard

Score each item from 1 to 5 with the anchors below. Leave a row blank until a
person has seen the live view.

### Rubric

| Score | Silhouette | Cover face | Spawn floor | Sign |
|---:|---|---|---|---|
| 5 | Every edge of the shape is clean against the floor. | The whole face is clear; edges and surface detail show; no glare. | The floor is even and clear; the pad and the first step read. | The full name reads without effort from the spawn point. |
| 4 | The full shape reads; one edge is soft against the floor. | The face reads; one corner is dim. | The floor is clear; one small dark patch sits outside the first step. | The full name reads; one word is soft. |
| 3 | The shape reads; some edges merge into the floor. | The face reads; a large area is dim. | A dark patch is near the pad, but the first step is visible. | Some text reads; the name is not clear at the spawn. |
| 2 | Only one edge or a highlight shows; the shape is a guess. | Most of the face is dark; only a rim shows. | A dark patch covers part of the pad or the first step. | Only the sign shape or one letter reads. |
| 1 | The cover cannot be separated from the floor. | The face is black or blends into the wall. | The spawn floor is black; the first step is not visible. | The sign is not visible or no letter reads. |


| Court | Silhouette | Cover face | Spawn floor | Sign | Reviewer | Date | Notes |
|---:|---|---|---|---|---|---|---|
| 01 | pending | pending | pending | pending | — | — | |
| 02 | pending | pending | pending | pending | — | — | Low Y in the model. |
| 03 | pending | pending | pending | pending | — | — | |
| 04 | pending | pending | pending | pending | — | — | Low Y in the model. |
| 05 | pending | pending | pending | pending | — | — | Low Y in the model. |
| 06 | pending | pending | pending | pending | — | — | |
| 07 | pending | pending | pending | pending | — | — | Lowest Y in the model. |
| 08 | pending | pending | pending | pending | — | — | Low Y and high chroma in the model. |
| 09 | pending | pending | pending | pending | — | — | At the Y threshold. |
| 10 | pending | pending | pending | pending | — | — | Low Y in the model. |

### How to score around the player and the HUD

- **The player:** the avatar stands in the lower centre of the frame. Do not
  score the pixels it hides. Turn in place to see around it; do not walk. Keep
  the same height, pitch and field of view for every court.
- **The HUD:** use HUD off, as section 4 step 2 requires.
- **If the HUD stays on:** score only when the HUD covers none of the four reads.
  Write `HUD on` in Notes. A bright HUD must not raise a score, and a HUD-on shot
  is not a HUD-off shot. If the HUD hides a read, leave the row pending.
- **The frame:** no other player, tracer, dust or prompt in the shot. Retake the
  shot if one crosses.
- **The sign:** at each spawn, turn in place to the sign and score it live; do not
  walk. It needs no extra saved shot. The sign is behind spawn A and far from
  spawn B.

### Pass rule

`tools/night-cover-check.js --check` enforces these rules.

- Each of the four scores is an integer from 1 to 5.
- Every court needs **at least 3** in each of the four items.
- Every court needs an average of **at least 3.5**.
- A named reviewer and a date are required for every row.
- A missing court row fails the check.
- A `pending` score is not a pass.
- Score both spawns. The row keeps the lower score of the two for each read.
  Write `worse: A` or `worse: B` in Notes.

## 4. Live method

1. Open the live island at **10:00 PM**. Do not change Time of Day between
   courts.
2. Use **1920 × 1080** with the HUD off. If the build cannot hide the HUD, use
   the fallback in section 3.
3. Take one screenshot from **each spawn**. Keep the same camera height, pitch
   and field of view for every court.
4. Do not use an editor daylight render. The editor sun is not the live night
   mix.
5. Score silhouette, cover face and spawn floor from the two spawn shots. Score
   the sign from a live turn at each spawn. Write the reviewer and the date.
6. If a court fails, change one thing at a time:
   - add a low rim light at the cover edge, or
   - use a lighter cover material.
   Do not raise the global brightness. That washes out the night read and can
   hide a dark spawn instead of fixing it.

Two shots per court, one from each spawn, feed one scorecard row: **20 shots
for 10 rows**. The sign turn adds a look, not a saved shot. The current
`tools/capture-game.js` captures the UMG/HUD. A
HUD-off frame needs the in-game screenshot control or a HUD toggle; that path
is **not tested**. Do not label a HUD-on capture as a HUD-off shot.

## 5. Tool

```bash
bun tools/night-cover-check.js --tints
bun tools/night-cover-check.js --template
bun tools/night-cover-check.js --check docs/night-cover-scorecard.csv
```

`--tints` prints the table above. `--template` writes a blank scorecard with
the ten court rows. A blank copy is checked in at
[`night-cover-scorecard.csv`](night-cover-scorecard.csv). `--check` fails on a
missing row, a missing reviewer or date, a score outside 1–5, a score below 3,
or a court average below 3.5.

The tool and the template are ready. The scorecard has **0 of 10 rows filled**.
Each row needs both spawn shots: **20 shots for 10 rows**.

## 6. Limits

- No live score exists. This page does not claim one.
- No human art review exists.
- The tint model does not include the night ambient, the floor material or the
  cover material.
- The point tint is not isolated from the night ambient in the live views.
- The saved tints are settings. They are not proof that cover reads.

## 7. Sources

- [`../tools/night-tints.json`](../tools/night-tints.json) has the ten saved
  tints.
- [`court-dressing.md`](court-dressing.md) has the light table and the live
  lighting status.
- [`live-lighting-review.md`](live-lighting-review.md) has the 10:00 PM and
  1080p review record.
- [`level-spec.md`](level-spec.md) has the B-07 and L-11 gate status.
