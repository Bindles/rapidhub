# Level design layer 2 — ten ideas, one record

Status: **DESIGN CLOSED, 13 December 2026.** Ten level-design ideas are
implemented as design pages, checked maps and read-only tools. **Seven are
design complete**, including the 3-court probe that read the live level; **three
still need live data**. **0 live gates are claimed.** The design is frozen; the
six final decisions are in [`level-final.md`](level-final.md).

The base level is **20/20 static**, with nine release gates and one descoped
court-cover pass. The 13 December second detail pass adds 21 extra actors (17
court, 4 hub); the six hub cover pieces remain. The design layer itself adds no
actor.

This page is the index. Each idea has its own page or tool. Read the limits
before you use a design word as a test result.

## The ten ideas

| # | Idea | What is in the repo | Status | Live evidence |
|---:|---|---|---|---|
| 01 | **Two-human duel and route record** | Six-waypoint route sheet, CSV schema and a heatmap writer | **Live blocked** | No two-human duel. No route file. |
| 02 | **Free-space probe and 3-court subset** | Read-only probe and a plan for courts 03, 08 and 10; no actor saved | **Probe done** | RapidHub was open on 13 December: 6 of 6 planned props have a free cell at offset 0,0. 0 saved. |
| 03 | **Lane and sightline map** | Court atlas, per-court lane table, read-only audit | **Design done** | No live lane trace for 02–10. |
| 04 | **Cover budget** | 60 prop / 8 detail / 80 actor caps; all 10 courts pass | **Design done** | `court-audit all --budget`: 10/10, 0 drift, caps PASS. The 270-prop draw set is a saved record. |
| 05 | **One fight feature per court** | Ten features mapped to props that are already in the level | **Design done** | No human art review. |
| 06 | **Hub first minute** | Five-beat flow, distance model and a hub map | **Design done** | No live board use, range practice or walk-through. |
| 07 | **Night cover readability** | Tint model and a 10-court live scorecard | **Live blocked** | No live score. The tint model is 4 pass / 6 review. |
| 08 | **Court 01 base clutter** | Four candidates reviewed; all kept; 0 actors changed | **Final static** | No apply; the base court is final. |
| 09 | **Playtest heatmap** | CSV schema, SVG writer and summary metrics | **Live blocked** | 0 samples. No duel run. |
| 10 | **High ground and fall risk** | Static audit and a read-only live check | **Design done** | Every walkable top still needs a live read. |

**Design done** means the design decision, the static check and the read-only
tool are in the repo. It does **not** mean the live level passed. **Live
blocked** means the next step needs the RapidHub project, a client, a human
reviewer or real playtest data.

## 1. Two-human duel and route record

The two-human run sheet in [`two-human-test.md`](two-human-test.md) checks the
duel loop from log lines. The new route record adds six waypoints per player per
duel: spawn, first cover, first contact, mid-fight, result and re-pair.

[`playtest-heatmap.md`](playtest-heatmap.md) has the exact CSV header, the event
list and the command. The writer is `tools/playtest-heatmap.js`. It is tested
with a temporary fixture, not a playtest.

No duel was run. Do not mark SP-03 to SP-07 from this layer.

## 2. Free-space probe and 3-court subset

The probe is `tools/free-space-probe.js`. It reads the live court, searches a
100 uu grid around each planned anchor, and rejects a cell that is inside a
150 uu wall margin, within 200 uu of a spawn pad, within 250 uu of the spawn
line, or within 100 uu of an existing prop. It never adds or saves an actor.

The plan is [`../tools/cover-subset-plan.json`](../tools/cover-subset-plan.json):
two low props in each of courts 03, 08 and 10. The anchors are starting points,
not placements. The live probe is the authority.

On 13 December the probe read the open RapidHub level: **6 of 6 planned props
have a free cell at offset 0,0**. **0 of 6 subset props are saved**; the subset
is optional and outside the 20/20 build. The 50-piece court cover pass stays
descoped.

Run it only when RapidHub is open:

```bash
bun tools/free-space-probe.js --plan tools/cover-subset-plan.json --json
```

If any planned prop has **NO FREE CELL**, skip that prop. Do not force it.

## 3. Lane and sightline map

[`court-lanes.md`](court-lanes.md) has the ten-court table and the atlas
[`court-fight-map.svg`](court-fight-map.svg).

![Court fight map: ten courts and the hub](court-fight-map.svg)

The map uses the saved court centres, spawn points and one fight feature per
court. The three lane bands are a diagram, not a measured trace. The hub is
6000 × 6000 uu at the origin.

Court 01 has a measured static note: the centre box min x is `-13133`, size
`766`, so it spans `-13133..-12367` and is centred on `-12750`. Both flank lanes
are about **2.9k uu**, not 2.5k west and 3.3k east. The earlier 2.5/3.3 note
read the minimum x as the centre.

The live audit is `tools/court-audit.js`. It prints free runs at the midpoint of
the spawn axis and the blocked share of five lines parallel to the spawn line.
It is a 2D prop-bounds check, not a bullet-path test.

```bash
bun tools/court-audit.js 01 --all --svg .review/court-01-lanes.svg
bun tools/court-audit.js all --budget
```

## 4. Cover budget

The budget is a design cap, not a release threshold:

| Item | Cap |
|---|---:|
| Culled props (the 270-prop draw set) | 60 |
| Detail props | 8 |
| All actors | 80 |

All ten courts pass the live record. The tightest is **court 02**: 53 culled
props and 79 actors, with 7 props and 1 actor of headroom. **Courts 02, 03, 05,
08, 09 and 10** are at the detail cap (8) with 0 headroom. **Court 04** has the most prop headroom
(41). The full table is in [`court-lanes.md`](court-lanes.md#3-cover-budget).

The live audit prints actor and detail drift, cover footprint area and the saved
record. It does not recount the 270 draw set from labels, so that number stays a
record.

## 5. One fight feature per court

Each feature uses existing props. No new actor, no new traversal and no new
rule.

| Court | Feature | Read |
|---:|---|---|
| 01 | **Ramp Pinch** | Two 200 uu ramps flank the 320 uu centre box; one arch sits behind each spawn. |
| 02 | **Street Crossfire** | Two three-storey street fronts and six windows frame a canyon. |
| 03 | **Container S-Lane** | Stacked far containers and two inner open containers turn the lane twice. |
| 04 | **Pond Ridge** | Flat snow pond, four low ridges and two pines; the flanks are the long lines. |
| 05 | **Colonnade Gate** | Broken columns and half arches gate the north and east; the south-west is open. |
| 06 | **Temple Post** | A temple arch and two columns make a hard post inside the green. |
| 07 | **Bunker Door Chain** | Two cell-wall runs with doorways make short rooms; containers are the bypass. |
| 08 | **Shelf Line** | Shelves and a central container make a production line with hard stops. |
| 09 | **Roof Shuffle** | AC units, masts and signs break the deck into short peeks. |
| 10 | **Pit Ring** | Arches, columns and containers ring the centre; two stone blocks tighten it. |

The long read is in [`court-lanes.md`](court-lanes.md#4-one-fight-feature-per-court).
The Pit is a theme, not a hole.

## 6. Hub first minute

[`hub-first-minute.md`](hub-first-minute.md) plans the first minute in the
as-built 6000 × 6000 hub. The hub is not the 9000 uu design kit.

![Hub first-minute flow](hub-first-minute.svg)

The five beats are spawn (0–3 s), cover (3–8 s), first exchange (8–20 s), board
check (20–40 s) and duel or second fight (40–60 s). The north and south benches
are about 1150 uu from the nearest pad; the crates are 2600 uu; the board is
2750 uu. The times use a **600 uu/s walking model**, not a measured run.

No live board use and no live range practice exist. The exact target positions
and overflow-pad positions are not in the docs.

## 7. Night cover readability

[`night-cover-audit.md`](night-cover-audit.md) defines a four-part live
scorecard: silhouette, cover face, spawn floor and sign. Each score is 1–5.
Every court needs at least 3 in each part, a court average of 3.5, and a named
reviewer and date.

The tint model converts the saved sRGB tint to linear light and computes
relative luminance. The rule is `Y >= 0.70` and `chroma <= 0.45`.

**4 of 10 tints pass:** 01, 03, 06 and 09. **Six are review:** 02, 04, 05, 07,
08 and 10. Court 08 is also above the chroma rule at 0.48. Court 09 is at the
0.70 threshold.

This is **not** a finding that six courts are dark. It means their saved tint is
not bright on its own. The scorecard is blank: **0 of 10 live scores**.

```bash
bun tools/night-cover-check.js --tints
bun tools/night-cover-check.js --template
```

## 8. Court 01 base clutter

[`court01-cleanup.md`](court01-cleanup.md) lists four candidates from the saved
`.review/court-01-bounds.txt`:

- `RH_Court_01_O2_Tree_1m` crosses the east interior edge by 1271 uu and covers
  the east half of the court.
- `RH_Court_01_O2_Tree_1` crosses the west wall and reaches 2957 uu inside the
  court.
- `RH_Court_01_O2_Grass_2` is a low tuft near spawn A (centre 620 uu, nearest
  edge 357 uu).
- `RH_Court_01_O2_Grass_2m` is the B-side pair (centre 640 uu, nearest edge
  390 uu).

The two trees are **kept**: the wide bounds are canopy, not trunk or collision,
and the west tree may frame the court. The two grass tufts are **kept** as low
near-field decoration. **0 actors changed.** The checker is
`tools/court01-cleanup.js`; it never writes. The design is closed; see
[`level-final.md`](level-final.md).

## 9. Playtest heatmap

[`playtest-heatmap.md`](playtest-heatmap.md) explains the manual route record
and the writer. The CSV header is:

```csv
time_s,player,court,x,y,z,event,note
```

The writer validates time, court, position and event, then writes one SVG per
court plus a summary JSON. It reports lane share, death share, median engagement
distance and time to first contact.

**0 real samples.** No duel run exists. The tool's self-test uses a temporary
fixture and ships no demo data.

## 10. High ground and fall risk

[`court-lanes.md`](court-lanes.md#5-high-ground-and-fall-risk) lists the
candidate tops:

- Court 03 two-high container: top about **590 uu (5.9 m) above the floor**;
  the highest walkable top, with no rail.
- Courts 07, 08 and 10 container tops: about **295 uu (3.0 m)** above the floor.
- Court 02 facades: thin 82 uu shells, not walkable.
- Arch and column tops: thin, not walkable.
- The Pit: a theme, not a hole.

The live check is `bun tools/court-audit.js 08 --high-ground`. It reports every
top at or above 300 uu with a top area of at least 200 × 200 uu. A bounds height
is not a walkable-surface test.

## What was added

| Path | What it is |
|---|---|
| [`court-lanes.md`](court-lanes.md) | Lanes, sightlines, cover budget, fight features and fall risk |
| [`hub-first-minute.md`](hub-first-minute.md) | Hub layout, five beats and three routes |
| [`night-cover-audit.md`](night-cover-audit.md) | Tint model, scorecard rule and live method |
| [`playtest-heatmap.md`](playtest-heatmap.md) | Route record, CSV schema and metrics |
| [`court01-cleanup.md`](court01-cleanup.md) | Four candidates and the apply gate |
| [`court-fight-map.svg`](court-fight-map.svg) | Ten-court atlas with one feature per court |
| [`hub-first-minute.svg`](hub-first-minute.svg) | Five-beat hub flow map |
| [`../tools/court-map.json`](../tools/court-map.json) | Shared court data |
| [`../tools/hub-flow.json`](../tools/hub-flow.json) | Shared hub data |
| [`../tools/night-tints.json`](../tools/night-tints.json) | Saved light tints |
| [`../tools/cover-subset-plan.json`](../tools/cover-subset-plan.json) | 3 × 2 subset plan |
| [`../tools/level-geometry.js`](../tools/level-geometry.js) | Pure geometry and colour helpers |
| [`../tools/court-audit.js`](../tools/court-audit.js) | Read-only lanes, budget and high-ground audit |
| [`../tools/free-space-probe.js`](../tools/free-space-probe.js) | Read-only free-cell probe |
| [`../tools/court01-cleanup.js`](../tools/court01-cleanup.js) | Read-only court 01 candidate report |
| [`../tools/night-cover-check.js`](../tools/night-cover-check.js) | Tint table and scorecard checker |
| [`../tools/playtest-heatmap.js`](../tools/playtest-heatmap.js) | CSV to SVG and summary |
| [`../tools/level-maps.js`](../tools/level-maps.js) | Atlas and hub map writer |
| [`../tools/level-design-check.js`](../tools/level-design-check.js) | JSON checks and all self-tests |
| [`../tools/level-final-check.js`](../tools/level-final-check.js) | Six decisions and key counts across the docs and site |
| [`night-cover-scorecard.csv`](night-cover-scorecard.csv) | Blank 10-court scorecard template |

The site section is on [`../site/level-board.html`](../site/level-board.html)
under **Design layer, delivered and closed**.

## Commands that pass now

```bash
bun tools/level-design-check.js
bun tools/level-final-check.js
bun tools/level-maps.js --check
bun tools/night-cover-check.js --tints
bun tools/night-cover-check.js --self-test
bun tools/playtest-heatmap.js --self-test
bun tools/court01-cleanup.js
bun tools/court01-cleanup.js --self-test
```

`bun tools/level-design-check.js` validates the four shared JSON files and runs
the court-audit, free-space-probe, court 01 cleanup, night scorecard and heatmap
self-tests, plus the map check. `bun tools/level-final-check.js` compares the
six decisions and the final counts in [`level-final.md`](level-final.md) with
the site copy and the board pages. `bun run check` includes both.

## Commands that need RapidHub

These are read-only. They have **not** run in this layer.

```bash
bun tools/court-audit.js all --all
bun tools/court-audit.js 01 --lanes --svg .review/court-01-lanes.svg
bun tools/free-space-probe.js --plan tools/cover-subset-plan.json --json
```

Both tools refuse a level that is not RapidHub. `court-audit` exits 1 if a
court's direct spawn line is open at eye height or if an actor or detail count
drifted. `free-space-probe` exits 1 if a planned prop has no free cell. Neither
writes to the level.

## Limits and non-claims

- **No two-human duel.** No route file and no live evidence for SP-03 to SP-07.
- **No 32-player run, no full cook and no frame result.**
- **No live lane or sightline trace.** The lane table is design intent; the
  court atlas is a coordinate map.
- **No live night score.** The tint model is not a screenshot.
- **No playtest samples.** The heatmap has no real data.
- **No subset actor changed.** Court 01 cleanup is closed; the 3 × 2 subset has
  six free cells but 0 saved; the 50 court cover pieces stay descoped.
- **No release gate passed.** The nine gates are still 0/9.
- **The 84 detail props and six hub pieces are extra.** They are outside the
  20/20 base. The 34.3 MiB publish result predates the 6 hub cover, 21 detail
  and 14 skyline actors added after 10 December.

## Next live order

1. Open **RapidHub** with no play-in session connected.
2. Run `bun tools/court-audit.js all --all`. Keep the output.
3. Read the 3-court probe result: **6 of 6 cells are free; 0 saved**. No subset
   apply is planned.
4. Run the two-human duel from [`two-human-test.md`](two-human-test.md) and
   record the six waypoints per player.
5. Take the 10 night screenshots at 1080p and fill the scorecard.
6. Keep the court 01 base clutter; no cleanup is planned.
7. Do not mark a release gate passed from a design page.

Sources: [`level-spec.md`](level-spec.md), [`level-kanban.md`](level-kanban.md),
[`court-dressing.md`](court-dressing.md),
[`cover-variety-pass.md`](cover-variety-pass.md) and
[`level-optimization.md`](level-optimization.md).
