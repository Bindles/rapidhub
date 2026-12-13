# Court lanes, sightlines and fight features

Status: **FINAL STATIC DESIGN, 13 December 2026.** This page has the frozen
per-court lane and sightline map, the cover budget and one fight feature per
court. The lane words come from saved court coordinates and the existing art
tables. **No live trace, no measured lane width for courts 02–10 and no human
art review is claimed.** The measured path is the read-only `tools/court-audit.js` in the live
RapidHub project.

The base build is unchanged. No actor was added, moved or removed for this page.

## 1. How to read this

- **Spawn line:** the straight line from spawn A to spawn B. Every court must
  block this line at eye height with the base centre cover.
- **West, centre, east lanes:** three ways through a court, read from spawn A
  facing spawn B. The west lane runs along the left wall, the centre lane runs
  through the centre cover, and the east lane runs along the right wall.
- **Sightline:** a line a player can hold with a weapon. A sightline is
  **blocked** when a prop taller than 150 uu sits on it.
- **Lane width:** the free run between prop footprints. It is not a painted
  lane and it is not a collision trace.

The lane map is an atlas of intent. The live audit samples the real prop bounds,
then prints measured free runs and blocked sightlines.

## 2. Ten courts

Saved court centre and spawn positions are in `tools/court-map.json`. The floor
is 6700 × 5500 uu; the interior inset is about 6540 × 5340 uu.

| Court | Feature | West lane | Centre lane | East lane | Longest open line | High ground | Fall risk |
|---:|---|---|---|---|---|---|---|
| 01 Rapid Classic | **Ramp Pinch** | West wall lane, about 2.9k uu at the centre box | Centre box and the two low ramps | East wall lane, about 2.9k uu at the centre box | Both flank lanes; the centre box blocks the spawn line | Two 200 uu ramps and the 320 uu centre box | Low |
| 02 Tilted Block | **Street Crossfire** | Street lane under the west facade | Centre box between the two street fronts | Street lane under the east facade | The centre lane, then the facades cut both wall lanes | Facade tops are thin 82 uu shells | Low |
| 03 Container Yard | **Container S-Lane** | West wall lane behind the open containers | Centre box and the inner container pair | East lane through the stacked yard | No long straight; the S-lane turns twice | Two-high stack, top at Z about 1590 | Moderate at the stack |
| 04 Frozen Pond | **Pond Ridge** | West pond bank and pine | Open flat pond over the centre box | East pond bank and pine | The flat pond flank lanes | None walkable; snow ridges are low | Low |
| 05 Desert Ruins | **Colonnade Gate** | Open south-west sand lane | Centre box under the broken colonnade | Colonnade lane between the arches | The south-west lane; the colonnade breaks the east diagonal | Thin arch and column tops | Low |
| 06 Jungle Temple | **Temple Post** | West tree and grass lane | Centre box and the temple post | East column and plant lane | The west lane; the east columns break the far diagonal | Thin arch and column tops | Low |
| 07 Bunker | **Bunker Door Chain** | West cell-wall corridor | Centre box and the doorway chain | East container lane | Short rooms; each cell wall cuts the lane again | Container top about 295 uu above floor; cell walls are chokepoints | Moderate-low |
| 08 Foundry | **Shelf Line** | West shelf lane | Centre container and crate line | East shelf and wall-pipe lane | The centre line; the shelves cut the far lane | Shelf tops; container top about 295 uu above floor | Moderate-low |
| 09 Rooftops | **Roof Shuffle** | West roof-sign lane | Centre box between the AC units | East mast and AC lane | The deck line; AC units and mast break it | AC units low; mast about 1426 uu above floor and thin | Low |
| 10 The Pit | **Pit Ring** | West pit-column lane | Centre box inside the ring | East arch and container lane | The ring; the north arches break the far line | Container top about 295 uu above floor; thin arch tops | Moderate-low |

### Court 01 lane note

The saved bounds give `RH_Court_01_Center` as min x,y `-13133,13167`, size
`766×666×320`. It spans x `-13133..-12367`, so it is centred on the court x
`-12750`. The interior inset is about `-16020..-9480`. Both flank lanes are
therefore about **2.9k uu** at the centre box.

An earlier working note said 2.5k west and 3.3k east. That figure read the
minimum x as the box centre. The saved bounds do not support it, so it is not
used here. `tools/court-audit.js 01 --lanes` is the authority.

## 3. Cover budget

The budget is a design cap, not a live failure threshold. It keeps one court
from growing into a prop dump and leaves room for a future human pass.

| Cap per court | Value |
|---|---:|
| Culled props (the 270-prop draw set) | 60 |
| Detail props | 8 |
| All actors | 80 |

| Court | Culled props | Headroom | Detail props | Headroom | Actors | Headroom | Budget |
|---:|---:|---:|---:|---:|---:|---:|---|
| 01 | 27 | 33 | 6 | 2 | 72 | 8 | **PASS** |
| 02 | 53 | 7 | 8 | 0 | 79 | 1 | **PASS** |
| 03 | 20 | 40 | 8 | 0 | 46 | 34 | **PASS** |
| 04 | 19 | 41 | 7 | 1 | 44 | 36 | **PASS** |
| 05 | 22 | 38 | 8 | 0 | 48 | 32 | **PASS** |
| 06 | 29 | 31 | 3 | 5 | 52 | 28 | **PASS** |
| 07 | 22 | 38 | 6 | 2 | 48 | 32 | **PASS** |
| 08 | 27 | 33 | 8 | 0 | 53 | 27 | **PASS** |
| 09 | 25 | 35 | 8 | 0 | 53 | 27 | **PASS** |
| 10 | 26 | 34 | 8 | 0 | 52 | 28 | **PASS** |
| **Total** | **270** | **330** | **70** | **10** | **547** | **253** | **PASS** |

- **Tightest court:** 02. It has 7 culled props and 1 actor of headroom; its
  detail is at the cap.
- **Detail cap:** courts 02, 03, 05, 08, 09 and 10 are at the cap with 0
  headroom.
- **Most prop headroom:** court 04, with 41.
- The culled prop count is the saved 9000 uu draw set from
  [`level-optimization.md`](level-optimization.md). It is not the same as the
  actor total.
- The live audit reports actor and detail drift. It does not recount the saved
  cull set from labels, so the 270 figure stays a record, not a live count.

## 4. One fight feature per court

Each feature uses props that are already in the court. No new actor and no new
traversal is proposed. The feature is a way to read and play the existing
geometry, not a new room.

### 01 — Ramp Pinch

The two low ramps (`Wing1`, `Wing-1`, 200 uu) flank the 320 uu centre box, and
one arch sits behind each spawn view. A player can take a ramp for a short
height gain, but the arch lane pinches the rotation. The fight is a centre-box
shuffle with a hard far-wall read, not a tower.

### 02 — Street Crossfire

Two three-storey street fronts and six façade windows frame a canyon around the
centre box. The dumpsters, benches and AC units sit on the west side. The fight
is a near/far split: hold the street lane, use the centre box to cross, and do
not treat a window pane as cover. The panes sit 5–9 uu in front of the wall and
add no collision.

### 03 — Container S-Lane

Stacked containers at the north-east and south-east far wall, plus the two open
inner containers, make an S around the centre. The fight is a short turn, not a
long hold: the S hides the next lane, and the two-high stack is the only real
high ground. A player on top is exposed and has a 5.9 m drop.

### 04 — Pond Ridge

The pond is a flat snow surface, not an ice sheet. Four low snow ridges and two
60 percent pines mark the far and side edges. The fight is a wide slide: the
flanks are the longest open lines, the low banks break the ankle-level read, and
the centre box is the only hard stop. The 5 uu pond plane is not cover.

### 05 — Colonnade Gate

Broken columns and half arches make a gate on the north and east; the south-west
stays open sand. The fight is a gate hold against an open flank. The fallen
supports are hard cover; the skeletons and tumbleweeds are theme, not stops.

### 06 — Temple Post

A temple arch and two columns on the east make a hard post inside the green.
The vines, plants and base trees are decoration, not cover. The fight is a post
dance: the west lane is the long way around, and the east lane turns at the
columns.

### 07 — Bunker Door Chain

Two cell-wall runs with doorways and two open containers make a chain of short
rooms. The fight is a doorway chain: each room has one hard entry, and the
container lane is the bypass. The cell walls are chokepoints, not walkable
towers.

### 08 — Shelf Line

Warehouse shelves and a central container make a production line with hard
stops. The wall pipe above the spawn-B cover is the far read. The two catwalk
plates are at floor level, so the feature is a shelf lane, not a catwalk. The
fight is a stop-and-turn along the line.

### 09 — Roof Shuffle

AC units, two masts and roof signs break the deck into short shuffles around the
centre. The masts are the far read; they are thin and not cover. The fight is a
series of short peeks, not a long roof hold.

### 10 — Pit Ring

Arches, columns and containers ring the centre; two stone blocks tighten the
inner ring. The fight is a ring rotation: the north arches break the far line,
and the inner blocks make the last turn tight. **The Pit is a theme, not a
hole.** The floor is flat and enclosed.

## 5. High ground and fall risk

| Court | Candidate top | Height above floor | Walkable? | Note |
|---:|---|---:|---|---|
| 01 | Centre box | 320 uu (3.2 m) | Maybe | Low ramps reach 200 uu. |
| 01 | Two ramps | 200 uu (2.0 m) | Yes | Low step, no fall risk. |
| 02 | Facade top | 1150 uu (11.5 m) | **No** | Thin 82 uu shell, not a floor. |
| 03 | Two-high container | **about 590 uu (5.9 m)**; top at Z about 1590 | **Yes** | Highest walkable top; no rail. |
| 03 | One-high container | about 295 uu (3.0 m); top at Z about 1295 | Yes | Mantle-height edge. |
| 07 | Container | about 295 uu (3.0 m); top at Z about 1295 | Yes | No rail. |
| 08 | Container | about 295 uu (3.0 m); top at Z about 1295 | Yes | No rail; shelf tops are taller. |
| 09 | Mast | about 1426 uu (14.3 m); top at Z about 2426 | **No** | Thin antenna, not a platform. |
| 10 | Container | about 295 uu (3.0 m); top at Z about 1295 | Yes | No rail. |
| 05, 06, 10 | Arch and column tops | 768–1200 uu above floor | **No** | Thin stone tops, not walkable. |

**Final decision (13 December):** keep the court 03 two-high top at about
5.9 m with no rail; it is the one deliberate risk/reward top. Keep the 3 m
container tops as mantle height. Thin arch, column and facade tops stay
non-walkable. See [`level-final.md`](level-final.md).

The highest walkable top is the **court 03 two-high container at about 5.9 m**.
The courts 07, 08 and 10 container tops are about 295 uu above the floor. The
court 02 facades are thin shells. The arch and column tops are thin. The Pit is
a theme, not a hole. **The live audit must confirm every top**; a bounds height
is not a walkable-surface test.

## 6. Measurement

These commands are read-only. `court-audit all --budget` ran on 13 December
against the open RapidHub level: **10/10 courts, 0 drift, caps PASS**. The other
two are still unrun.

```bash
bun tools/court-audit.js 01 --all --svg .review/court-01-lanes.svg
bun tools/court-audit.js all --budget
bun tools/court-audit.js 08 --high-ground
```

- `--lanes` prints the free runs across the centre line and the blocked share of
  five sightlines parallel to the spawn line.
- `--budget` prints live actors, detail labels, footprint area and drift from the
  saved counts.
- `--high-ground` prints every prop top at or above 300 uu with a top area of at
  least 200 × 200 uu, including the base centre box, marked `BASE COVER`.
- `--svg` writes a top-down lane map for one court.

The tool never writes to the level. It uses `FindActors` and reads bounds. It
exits 1 if the open level is not RapidHub, if a direct spawn line is open, or if
the live actor or detail count drifted from the saved record.

## 7. Limits

- No measured lane width for courts 02–10. The table is design intent.
- No collision trace and no live sightline test. The five-line audit is a 2D
  prop-bounds check, not a bullet-path test.
- No human art review. The feature words describe existing props; they do not
  prove that the feature reads well in play.
- The cover counts are a saved record. The live audit can drift from them.
- The high-ground table is a set of candidates, not a measured walk test.

The base level remains 20/20 static. These features add no actor and pass no
release gate. See [`level-spec.md`](level-spec.md),
[`court-dressing.md`](court-dressing.md) and
[`level-optimization.md`](level-optimization.md).
