# Design handoff — court art for Endless 1v1 ZB

For the next design pass by Astra 6.2. This file gives the job, the live-project
tool recipes, the court geometry, the rules that already hold, and the evidence
standard. It does not repeat the product spec.

Status after the 10 December 2026 pass: courts 01–10 are dressed. Court 01 has
its own pass, 02–05 add 106 theme props and 06–10 add 113 new props (221 labels
including two existing Pit arches). All 10 have an entrance sign. One point
light per court is placed and saved; the island Time of Day is fixed to
**10:00 PM** and the setting is saved; live views exist for all 10 courts (01/02
at 1920x1080, 03–10 at 800x450), and courts 03 and 10 were checked again under
the fixed night sky. Spawn-A and spawn-B editor renders were viewed for
all 10; a live sign view and a human art review are still open; all 10 sign faces
were viewed in editor renders. A 14-piece exterior skyline layer (10 court
landmarks, 4 hub landmarks) is saved outside every playable floor; its bases are
hidden by the walls. The Verse build and solo
session were verified separately; this handoff did not change gameplay.

## 1. The job

In order of value:

1. **Dress courts 06–10 (done).** Jungle Temple, Bunker, Foundry, Rooftops and
   The Pit each received 14–17 first-pass props plus six second-pass landmarks.
   Their bounds checks pass.
2. **Add the entrance signs (done).** All 10 signs exist and match the court
   names. The live centres and settings are in [`court-signs.md`](court-signs.md).
3. Lighting pass (task B-07): one palette per court, no dark spawn, safe contrast.
4. Screenshot spots (task B-10): one clean camera position per court.

Gameplay is out of scope here. The Verse build was restored and fixed
separately; a solo session booted the 10 December build on 10 December (P1 queued, 100% UPTIME at 59 s, no Verse errors), and a two-human duel is not verified.

## 2. Read first

| File | Why |
|---|---|
| [`shipping-spec.md`](shipping-spec.md) | Product contract; course names and intent |
| [`court-dressing.md`](court-dressing.md) | Exact prop lists, coordinates and checks for 02–10 |
| [`court-signs.md`](court-signs.md) | Sign settings and placement recipe |
| [`tasklist.md`](tasklist.md) | Tasks B-04, B-06, B-07, B-10 and the blockers |
| [`arena-kit.md`](arena-kit.md) | Shell dimensions, floor Z, spawn pad offsets |
| [`tools/court-check.js`](../tools/court-check.js) | The prop checker you will run per court |

## 3. Live project

Open the UEFN project `C:\Project\uefn\fortnite\RapidHub` with the editor fully
loaded. The editor serves MCP at `http://127.0.0.1:8000/mcp`. All level tools are
blocked while the editor runs a slow task; retry after about 6 seconds.

Probe the editor with `bun tools/mcp-list.js actors RH_Court_06`. It is
read-only and exits 1 when MCP is down.

Two small helpers are enough. Save them outside the repo, for example in the temp
folder, and run them with the Bun binary that the environment provides.

### Read actors

```js
// mcp_find.mjs: initialize, then call_tool FindActors and print label, class, bounds, path
const BASE='http://127.0.0.1:8000/mcp';let s=null;
async function p(b){const h={'Content-Type':'application/json',Accept:'application/json, text/event-stream'};if(s)h['Mcp-Session-Id']=s;const r=await fetch(BASE,{method:'POST',headers:h,body:JSON.stringify(b)});const id=r.headers.get('mcp-session-id');if(id)s=id;const t=await r.text();if(!t.trim())return null;try{return JSON.parse(t)}catch{return JSON.parse(t.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trim()).join(''))}}
async function rpc(m,pa,i){return p({jsonrpc:'2.0',id:i,method:m,params:pa})}
await rpc('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'handoff',version:'1'}},1);
await p({jsonrpc:'2.0',method:'notifications/initialized'});
const call=async(ts,tool,args,i)=>{const r=await rpc('tools/call',{name:'call_tool',arguments:{tool_name:tool,toolset_name:ts,arguments:args}},i);return JSON.parse(r.result.content[0].text)};
const f=await call('EditorToolset.LevelToolset','FindActors',{filter:{name:'RH_Court_06'}},2);
for(const a of f.returnValue){const b=a.bounds,r=n=>Math.round(n);
  console.log(a.label,'|',`${r(b.min.x)},${r(b.min.y)},${r(b.min.z)} .. ${r(b.max.x)},${r(b.max.y)},${r(b.max.z)}`,'|',a.actorPath);}
```

`FindActors` with `filter:{name:"RH_Court_06"}` matches every actor whose label
contains that text. `actorPath` is the `refPath` that every write tool needs.

### Asset search

Use toolset `EditorToolset.AssetToolset`, tool `FindAssets`, arguments
`{filter:{name:"Bunker",maxResults:20}}`. It returns asset path strings only.
Prefer `PlaysetProps` single-actor props. A `Playsets/PID_...` prefab spawns a
`FortPlaysetRoot` with no bounds at 0,0,0 and many child actors; do not use those
for court props.

### Create, label, move, save, remove

These exact shapes work. Other shapes return "unrecognized parameter(s)".

```json
{"assetPath":"/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_NeoTilted_Bench_01.PPID_CR_Legacy_NeoTilted_Bench_01",
 "name":"RH_Court_06_Bench_1",
 "xform":{"translation":{"x":0,"y":0,"z":1000},"rotation":{"pitch":0,"yaw":0,"roll":0},"scale3D":{"x":1,"y":1,"z":1}}}
```

`EditorToolset.LevelToolset.AddToSceneFromAsset` returns
`{"returnValue":{"refPath":"..."}}`. Then:

| Tool | Arguments |
|---|---|
| `ActorToolset.SetLabel` | `{"actor":{"refPath":"..."},"label":"RH_Court_06_Bench_1"}` |
| `ActorToolset.SetActorTransform` | `{"actor":{"refPath":"..."},"translation":{"x":..,"y":..,"z":..},"rotation":{"pitch":0,"yaw":90,"roll":0},"scale":{"x":1,"y":1,"z":1}}` |
| `LevelToolset.SaveActor` | `{"actor":{"refPath":"..."}}` |
| `LevelToolset.RemoveFromScene` | `{"actor":{"refPath":"..."}}` |

`SaveActor` returns `{"returnValue":null}` on success; only an error string means
failure. Save every actor you add or move.

The actor pivot is not the bounds centre. Place one prop, read its bounds, then
add the offset to every copy. For the `Agency_BrokenWall_Btm` panel at yaw 90 the
offset was (-11, -51); do not copy that number to other assets. Measure.

The editor can block calls with "running a slow task". Retry the same call every
6 seconds; a retry after the task finishes succeeds.

### Exterior skyline layer

[`../tools/skyline-plan.json`](../tools/skyline-plan.json) holds 14 large props
outside the court and hub floors: one per court plus four hub corners. They are
extra to the 270/53/530 base counts and do not change spawns, pads, lanes or
sight lines. The bases sit behind the walls; only the upper silhouettes read.

| Command | Use |
|---|---|
| `bun tools/skyline-pass.js` | Print the plan and checks; no editor needed |
| `bun tools/skyline-pass.js --apply` | Add missing pieces; stop if any skyline label exists |
| `bun tools/skyline-pass.js --apply --adopt` | Add missing pieces and normalize existing labels |
| `bun tools/skyline-pass.js --finish` | Place the 14 existing labels, check, set 9000 uu draw, save |
| `bun tools/skyline-pass.js --verify` | Read-only check of the saved layer |
| `bun tools/skyline-pass.js --remove` | Remove the layer; save the level afterwards |

Every piece must be at least 1800 uu tall with a top at 2500+, sit outside all
ten court rectangles and the hub ±2920 rectangle, and not overlap another
skyline piece. Use single-actor `PPID_` props, not `PID_` prefabs. A PPID that
will not reload after a rollback is consumed for that editor session; use the
same prop from another playset (`Squibbly_Comp`, `CCamp_Comp`, `Synapse_Comp`)
instead of retrying the path. `--apply` and `--finish` share one place, check and
save path. A failed check removes new actors and restores moved ones; nothing is
saved. `--finish` saves all 14 only after every check passes. Floor geometry and
plan checks live in one shared file, [`../tools/skyline-rules.js`](../tools/skyline-rules.js).

### Entrance signs

Use the device asset
`/CreativeCoreDevices/SetupAssets/PID_Device_Billboard.PID_Device_Billboard`.
Place at 400 uu west and 350 uu south of spawn pad A, yaw 45, then set these
classic device options through `CreativeDeviceTools.CreativeDeviceSubsystem`,
tool `SetClassicDeviceOption`:

| Option | Value |
|---|---|
| Text | The court name, uppercase |
| TextSize | 24 |
| TextColor | `(R=0.957,G=0.725,B=0.259,A=1.000000)` |
| ViewDistance | 6.0 |
| ShowBorder | False |
| DisplayMode | Two Sided |

Remove the border or the sign gains collision at the entrance.

## 4. Court geometry

Interior bounds and spawn-pad centres. Floor top is Z = 1000 in every court.
These bounds are the inner wall faces. The floor mesh overhangs each wall by
80 uu, so do not use the floor bounds for clearance checks. Spawn A is always the
west pad.

| Court | Name | Interior X | Interior Y | Spawn A | Spawn B |
|---:|---|---|---|---|---|
| 01 | Rapid Classic | -16020..-9480 | 10830..16170 | -15312, 11591 | -10188, 15409 |
| 02 | Tilted Block | -7520..-980 | 10830..16170 | -6812, 11591 | -1688, 15409 |
| 03 | Container Yard | 980..7520 | 10830..16170 | 1688, 11591 | 6812, 15409 |
| 04 | Frozen Pond | 9480..16020 | 10830..16170 | 10188, 11591 | 15312, 15409 |
| 05 | Desert Ruins | -16020..-9480 | -9170..-3830 | -15312, -8409 | -10188, -4591 |
| 06 | Jungle Temple | -16020..-9480 | -2670..2670 | -15312, -1909 | -10188, 1909 |
| 07 | Bunker | -16020..-9480 | 3830..9170 | -15312, 4591 | -10188, 8409 |
| 08 | Foundry | 9480..16020 | -9170..-3830 | 10188, -8409 | 15312, -4591 |
| 09 | Rooftops | 9480..16020 | -2670..2670 | 10188, -1909 | 15312, 1909 |
| 10 | The Pit | 9480..16020 | 3830..9170 | 10188, 4591 | 15312, 8409 |

Each court centre is the midpoint of its interior. Use it for the 180-degree
mirror check.

## 5. Rules that must hold

The full rule set is owned by [`court-dressing.md`](court-dressing.md) §Rules
used. Every new court must pass it. The two hard numbers are 150 uu from both
spawn pads and 250 uu from the spawn line for any prop taller than 150 uu. The
checker enforces both, plus interior bounds, overlaps and leftover scratch actors.

Do not move or delete the base kit: spawners, floor, walls, `Center`, `Wing`,
`Flank`, `Lookout`, `Approach`. You may delete `Tree_1`, `Tree_1m`, `Grass_1` and
`Grass_1m` when the theme does not want a forest, as courts 02-05 did. Mirror
additions through the court centre where practical; record any deliberate
asymmetry.

## 6. Verified asset starting points

Search before use; these paths were confirmed in the project.

Found with `FindAssets` in this project. Check each path again before you use it.
The hash suffix is part of the path; a bare name often does not load.

| Theme | Exact asset paths |
|---|---|
| Jungle | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Plant_Vines.PPID_CR_Legacy_Athena_Plant_Vines`, `.../PPID_CR_Legacy_Apollo_Settlement_Vine_01_NoFX.PPID_CR_Legacy_Apollo_Settlement_Vine_01_NoFX`, `.../PPID_CR_Legacy_Coliseum_Column_02_1a8785d5.PPID_CR_Legacy_Coliseum_Column_02_1a8785d5` |
| Bunker | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_SM_Fort_Bunker_Walls_CellWall.PPID_CR_Legacy_SM_Fort_Bunker_Walls_CellWall`, `.../PPID_CR_Legacy_SM_Fort_Bunker_Walls_CellDoorWay.PPID_CR_Legacy_SM_Fort_Bunker_Walls_CellDoorWay` |
| Foundry | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_WarehouseShelves_01.PPID_CR_Legacy_WarehouseShelves_01`, `/CR_Legacy/Creative/Maps/Prefabs/Props/PPIDs/PPID_CR_Legacy_CP_Prop_FloorQuarter02_Catwalk_6bd48f74.PPID_CR_Legacy_CP_Prop_FloorQuarter02_Catwalk_6bd48f74`, `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Athena_Prop_Utility_Dumpster_01.PPID_CR_Legacy_Athena_Prop_Utility_Dumpster_01` |
| Rooftops | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_NeoTilted_AC_Unit.PPID_CR_Legacy_NeoTilted_AC_Unit`, `.../PPID_CR_Legacy_NeoTilted_Antenna_01_Bottom.PPID_CR_Legacy_NeoTilted_Antenna_01_Bottom`, `.../PPID_CR_Legacy_NeoTilted_BuildingSign_01.PPID_CR_Legacy_NeoTilted_BuildingSign_01` |
| The Pit | `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Coliseum_Arch_01_Half_508105f5.PPID_CR_Legacy_Coliseum_Arch_01_Half_508105f5`, `.../PPID_CR_Legacy_Athena_Prop_Storage_Crate02.PPID_CR_Legacy_Athena_Prop_Storage_Crate02`, `/CR_Legacy/Playsets/PlaysetProps/PPID_CR_Legacy_Apollo_Industrial_ShippingContainer_01_Open_B.PPID_CR_Legacy_Apollo_Industrial_ShippingContainer_01_Open_B` |

Props that failed to load in the last pass, so do not retry them blind:
`PPID_CR_Legacy_Apollo_Agency_WallBanner_01`,
`PPID_CR_Legacy_CP_NeoTIlted_BasketballHoop`,
`PPID_CR_Legacy_NeoTilted_CoffeeCounter_03`. Use the exact hash-suffixed path
from `FindAssets` when a name has several variants.

## 7. Check script

Run the repo checker after every court. It is read-only and exits 1 on any failure:

```bash
bun tools/court-check.js 06 'Bench_|Sign_|Vine_'
```

The second argument is a regex for the labels you added. The checker prints one
row per prop with its bounds, size, both pad gaps and the line gap. It fails on:
outside the interior bounds, a pad gap under 150, a line gap under 250 for a prop
taller than 150, any overlap with base or new actors, leftover `RH_T_` or
`RH_TEST_` actors, or no label match. Court 02 passes 51 of 51 with this tool.

Then copy its numbers into the check table in `court-dressing.md`.


## 8. Finish each court

1. Add and save the props.
2. Run the checker. Fix every overlap and every clearance failure.
3. Add the entrance sign and save it.
4. Add the actor table, coordinates, asset names and check table to
   [`court-dressing.md`](court-dressing.md). Update the counts and blocker text
   in [`tasklist.md`](tasklist.md), [`shipping-spec.md`](shipping-spec.md) and
   [`release-kit.md`](release-kit.md).
5. Run `bun run check`. It must stay green (35 tests at handoff).

## 9. Evidence standard

This project has a hard rule: do not claim you saw something you did not see.

- Say "placed and checked by bounds", not "looks right", unless you viewed it in
  the editor and then in a session.
- Record the checks that ran and their numbers.
- Say which art was not viewed.
- Name the actors and their positions, so a human can check them.

A compile or a bounds check is not a visual review.

## 10. What "done" means for this handoff

- [x] Courts 06–10 each have a theme pass of 14–17 new props, mirrored where
  practical, inside the rules above, and each passes the check.
- [x] All 10 courts have an entrance sign with the court name.
- [x] Every court's actors are listed in its pass file and linked from
  `court-dressing.md` with coordinates.
- [x] Tasklist, spec, release kit and README agree on 10 dressed courts.
- [x] `bun run check` passes.
- [x] The report names every actor added and states what was not viewed.
