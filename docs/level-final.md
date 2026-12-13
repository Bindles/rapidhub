# Level design — final static record

Status: **DESIGN FINAL (static), 13 December 2026.** The required level build is
**20/20 static**. The ten courts, the hub, the 32 lobby spawns, the ten signs,
the ten point lights and the 270 base court props are **frozen**. **No base actor was
added, moved or removed for this record.** A separate 14-piece exterior skyline
layer (10 court, 4 hub) is saved outside every playable floor; it is extra to the
frozen base. The nine release gates are separate and **0/9**. Live checks remain open; this page does not claim one.

**Second detail pass, 13 December 2026.** The table includes the 17 court
props and 4 hub props saved by the second detail pass. The live level has **70
court detail props**, **547 court actors** and **84 detail props** in total (70
court + 14 hub). The pass check passes 21/21 and the court detail bounds check
passes 70/70. See [`detail-pass-2.md`](detail-pass-2.md). This adds
detail-layer props only; the 270 base court props, the caps and the six
decisions do not change.

This page closes the static design. It records the decisions for the open
questions in [`level-next-layer.md`](level-next-layer.md) and sets the change
freeze. The gate list is in
[`level-kanban.md`](level-kanban.md#3-release-gates-9).

## 1. Final record

| Item | Final value | Evidence |
|---|---:|---|
| Required level cards | **20/20 static** | [`level-kanban.md`](level-kanban.md) |
| Courts | **10** | 10 shells and 10 A/B spawner pairs |
| Court floor | **6700 × 5500 uu** | Walls 900 uu, Z 1000–1900 |
| Base court props | **270** | 223 theme, 47 base natural |
| Court detail props | **70** | `detail-bounds` 70/70 |
| Court actors | **547** | 72 / 79 / 46 / 44 / 48 / 52 / 48 / 53 / 53 / 52 |
| Hub | **6000 × 6000 uu**, top Z 1000 | Floor and 500 uu boundary walls |
| Lobby spawns | **32** | 8 start pads + 24 overflow pads |
| Hub cover | **6 extra pieces** | Four crates and two benches; outside the 270 |
| Hub detail props | **14 extra pieces** | 10 prior + 4 from the 13 December pass |
| Skyline layer | **14 extra pieces** | 10 court + 4 hub; outside every floor; 620 RH actors |
| Entrance signs | **10 of 10** | Text matches `ArenaNames`; editor faces viewed |
| Court lights | **10** | One per court, Z 2800; Time of Day 10:00 PM |
| Publish memory | **34.3 MiB of 300 MiB (11.4%)** | Result 44; predates the 6 hub cover, 21 detail and 14 skyline pieces; static memory, not a cook |
| Release gates | **0 of 9** | Live or human checks; not design work |

The six hub cover pieces are extra. They are outside the 20/20 build and the
34.3 MiB result. The 14 skyline pieces are also extra; their labels, assets,
positions, yaw and scale are in [`../tools/skyline-plan.json`](../tools/skyline-plan.json).
Revert with `bun tools/skyline-pass.js --remove`, then save the level. The
50-piece court cover pass is **descoped**.

## 2. Six final decisions

### 1. Court 01 clutter: keep all four

**Decision: no change.** Keep `RH_Court_01_O2_Tree_1m`, `RH_Court_01_O2_Tree_1`,
`RH_Court_01_O2_Grass_2` and `RH_Court_01_O2_Grass_2m`.

The tree bounds are canopy, not trunk or collision. The west tree may be the
tree line that frames the court; the east tree may fill the sky over the lane.
No A/B render exists, so a move or delete would be an unverified change to the
approved base court. The two grass tufts are 207 uu tall, 620 and 640 uu from
the spawns, and are not on the spawn line. They add near-field green and carry
no cover role.

Reopen only for a live spawn view that shows a tree filling a lane or a tuft
reading as cover. The apply gate in [`court01-cleanup.md`](court01-cleanup.md)
still applies: one actor, before and after renders, a revert transform and a
court check.

### 2. Three-court cover subset: not applied

**Decision: close the 3 × 2 subset for launch.** The base courts ship with the
270 props. The free-space probe read RapidHub on 13 December: 6 of 6 cells are
free, and **0 of 6 subset props** are saved.
The 50-piece court cover pass is descoped. The free cells do not change the
decision.

Reopen only as a future human placement pass after the two-human duel and the
32-player run, or if a human art review finds a court with no mid-map cover.

### 3. Night palette: frozen for the live scorecard

**Decision: keep the ten saved tints.** The tint model is **4 pass / 6 review**:
courts 02, 04, 05, 07, 08 and 10 are below `Y 0.70`; court 08 is also above
`chroma 0.45`. That is a model result, not a dark-court finding. The live
scorecard is blank, **0 of 10**.

Do not change a tint before the live score. If a court scores below 3 or below a
3.5 average, change one thing on that court only: a low rim light at the cover
edge, or a lighter cover face. Do not raise the global brightness. The method is
in [`night-cover-audit.md`](night-cover-audit.md).

### 4. High ground: keep one risk top

**Decision: keep the court 03 two-high container top** at about **5.9 m** with
no rail. It is the one deliberate risk/reward top. The container tops in courts
07, 08 and 10 are about 3 m, at mantle height. The court 02 facades, the mast and
the arch and column tops stay non-walkable.

Reopen only if the live high-ground audit finds an unintended walkable top, or
if the drop blocks a spawn line. The audit is read-only:
`bun tools/court-audit.js 08 --high-ground`. See
[`court-lanes.md`](court-lanes.md#5-high-ground-and-fall-risk).

### 5. Hub path and lane table: frozen as design intent

**Decision: keep the five-beat hub path, the 600 uu/s model and the per-court
lane table.** No new geometry. The hub path is a coordinate plan; the lanes are
design intent. The live walk and the `court-audit` trace measure them and win
if they disagree.

The path is in [`hub-first-minute.md`](hub-first-minute.md). The lanes are in
[`court-lanes.md`](court-lanes.md).

### 6. Cover budget: freeze the caps

**Decision: keep 60 culled props / 8 detail props / 80 actors per court.** All
ten courts pass the saved record. Court 02 is tightest at 53 culled props and 79
actors. Courts 02, 03, 05, 08, 09 and 10 are at the detail cap with 0 headroom.
The caps are a freeze
rule; the headroom is not a request to fill it. No court prop is added for
launch except the 13 December second detail pass (17 court props). The six hub
pieces are outside these caps.

## 3. Change freeze

No static level change until one of these happens:

- a named release gate fails,
- a human art review asks for a change, or
- a platform limit forces one.

A change then needs all of these:

1. One actor at a time.
2. A before and after render from the same camera.
3. The exact old transform in a revert list.
4. The court or hub check, and the detail bounds check.
5. A doc update that keeps the counts and the evidence current.

This keeps the release evidence stable. A design page cannot pass a gate, and a
change made to pass a gate is not evidence.

## 4. What remains open

These need a live client, two humans, 32 clients or a named reviewer. They are
not static design work.

| Item | Why it is open |
|---|---|
| Two-human duel (L-14/B-09, SP-03–SP-07) | No second human client; no `DUEL event=start` with two players |
| Live night scorecard | 0 of 10 rows scored; 20 shots (two per court) are needed; no HUD-off capture path |
| Live sign view (L-16) | Editor faces viewed; no live 1080p sign view |
| Hub board use and range (L-15) | No live board press and no live target hit |
| 1080p captures | Three exist: court 01, court 02, hub HUD |
| 32-player run and full cook (L-17) | No 32-client run and no full cook; the 24/8 fallback is a plan |
| Human art review (B-04) | No named reviewer |
| Final level sign-off (L-18) | Needs L-11, L-14/B-09 and L-17 |

The live order is in [`level-next-layer.md`](level-next-layer.md#next-live-order)
and [`level-kanban.md`](level-kanban.md#8-next-actions-live-only).

## 5. Static checks

These passed on 13 December 2026:

```bash
bun tools/level-design-check.js
bun tools/level-final-check.js
bun tools/level-maps.js --check
bun run check
```

`bun run check` runs the Verse static checks, the Polish HUD check, the uptime
model, the level-design checks, the final-decisions check and the companion
server test suite. The local Markdown link check covers the `.md` links in this
record; the site page is served and checked separately.

## 6. Sources

- [`../site/level-final.html`](../site/level-final.html) is the site rendering of
  this record.
- [`level-kanban.md`](level-kanban.md) is the 30-card board and the 9 gates.
- [`level-spec.md`](level-spec.md) is the level contract.
- [`court-dressing.md`](court-dressing.md) has the live actor counts.
- [`level-optimization.md`](level-optimization.md) has the memory and frame record.
- [`cover-variety-pass.md`](cover-variety-pass.md) has the 6 / 50 split.
