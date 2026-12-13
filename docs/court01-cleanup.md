# Court 01 base-clutter cleanup — plan only

Status: **PLAN ONLY, 12 December 2026. 0 actors changed.** No actor was moved,
hidden or removed. The live apply is blocked because the UEFN editor is on the
**Lowwater** project, not RapidHub. The saved read in
`.review/court-01-bounds.txt` is the only source used here.

This page lists four candidates. Two are giant tree canopies that need a human
visual review. Two are low grass tufts near a spawn. It is a cleanup case, not a
cleanup result.

## 1. Method

The saved file format is:

```text
label | minX,minY | width x depth x height
```

The values are **minimum corner**, not actor centre. The court 01 floor is min
`-16100,10750`, size `6700×5500`. The court interior inset is about
`-16020..-9480` in x and `10830..16170` in y. Spawn A centre is
`-15312,11591`; spawn B centre is `-10188,15409`.

Distances below are computed from the saved minimum corner, size and pad centre.
They are rounded to the nearest 10 uu.

## 2. Candidates

| Actor | Saved bounds (min x,y; size) | Computed issue | Candidate action | Risk |
|---|---|---|---|---|
| `RH_Court_01_O2_Tree_1m` | `-12345,11076`; `4136×3065×4456` | Spans x `-12345..-8209` and y `11076..14141`. It covers the east half of the court interior and extends about **1271 uu past the east interior edge**. | **Human visual review first.** Move east, away from the east wall, only if the canopy fills the spawn-A or spawn-B view. Delete only if a render proves it is a duplicate of `O2_Tree_1`. | High. The bounds are canopy, not trunk or collision. A move can open a bare wall or change the shade over half the court. |
| `RH_Court_01_O2_Tree_1` | `-17199,12876`; `4136×3065×4456` | Spans x `-17199..-13063` and y `12876..15941`. Its east edge reaches about **2957 uu inside the west wall**. | **Human visual review first.** Move west 1200–1600 uu only if the canopy blocks the west lane read. Keep it as the outside landmark if it frames the court. | High. It may be the west tree line that frames the court. A move can leave a visible gap at the wall. |
| `RH_Court_01_O2_Grass_2` | `-15805,11948`; `614×471×207` | Centre `-15498,12184`; about **620 uu from spawn A centre**. It sits in the near-left of the spawn-A view. | Remove the low grass tuft. | Low. A 207 uu decoration; no cover, no collision role. It may thin the near-field green. |
| `RH_Court_01_O2_Grass_2m` | `-10385,14548`; `614×471×207` | Centre `-10078,14784`; about **640 uu from spawn B centre**. It sits in the near-right of the spawn-B view. | Remove the low grass tuft. | Low. Same as `O2_Grass_2`. It is the B-side pair of the same clutter. |

### Reviewed and not selected

| Actor | Distance from a spawn | Why it is not a candidate |
|---|---:|---|
| `RH_Court_01_O2_Grass_4` | about 2620 uu from A | Too far to count as near-spawn clutter. It reads as centre-south grass. |
| `RH_Court_01_O2_Ground_1` | about 1690 uu from A | Low ground texture, not a near-spawn object. Keep it. |
| `RH_Court_01_O2_Ground_4` | about 2990 uu from A | Too far; it is mid-court ground detail. Keep it. |

The two tree candidates are not an order to delete. Their bounds cover a large
area because a tree canopy is wide; the trunk and collision may sit outside the
wall. Only a render and a live spawn view can show whether the canopy actually
fills the play view.

## 3. Do not touch

- `RH_Court_01_Center` (the base centre box).
- `RH_Court_01_Wing1` and `RH_Court_01_Wing-1` (the two ramps).
- `RH_Court_01_Landmark_Arch` and `RH_Court_01_Landmark_Arch_W` (the arches).
- `RH_Court_01_Spawn_A` and `RH_Court_01_Spawn_B`.
- `RH_Court_01_WallX1`, `RH_Court_01_WallX-1`, `RH_Court_01_WallY1`,
  `RH_Court_01_WallY-1` and `RH_Court_01_Floor`.
- `RH_Court_01_Sign` and `RH_Court_01_PointLight`.
- The four detail props: `RH_Court_01_Detail_Pot_A`,
  `RH_Court_01_Detail_Pot_B`, `RH_Court_01_Detail_Pot_Open` and
  `RH_Court_01_Detail_Bed`.

These are the spawn, cover, landmark, sign, light and detail set. A cleanup pass
must not change the play space or the release evidence.

## 4. Validation

The planned read-only checker is `tools/court01-cleanup.js`. It reads the saved
bounds file, recomputes every distance and intrusion, and prints the candidate
table. The distance is to the nearest box edge; the page also gives the
centre-to-pad distance where useful. It **never writes** to the level. It exits 1 if a candidate actor is missing, so
a changed court does not pass the old plan.

```bash
bun tools/court01-cleanup.js
```

A future apply needs all of these before any save:

1. A spawn-A and spawn-B editor render before the change.
2. A render after each single actor change, not one bulk change.
3. A revert list with the exact actor label and old transform.
4. A live spawn-A and spawn-B check at 1080p after the change.
5. A court 01 bounds check and a court 01 focused check after the change.

If a tree move is not clearly better in the A/B renders, keep the tree. The base
court is the shipping level; a small cleanup is not worth an unverified visual
regression.

## 5. Limits

- The bounds are a saved read from 9 December 2026, not a new live read.
- Canopy bounds are not the same as visible foliage. A wide bound can belong to
  a tree whose trunk is outside the wall.
- No actor was moved; no render was taken for this plan.
- No human art review and no live spawn check exists for the cleanup.
- The plan does not change the 20/20 static level status or any release gate.

See [`court-01-pass.md`](court-01-pass.md),
[`court-lanes.md`](court-lanes.md) and
[`level-spec.md`](level-spec.md).
