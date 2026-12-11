# Build guide - from the Blank project to a playable hub

Order matters more than speed. The V1 engine is code-complete but has never compiled, so prove the loop in one arena before building twelve.

## Template question, answered

UEFN's Project Browser offers **Island Templates** (Blank, Battle Royale POIs, terrain), **Brand Templates**, and **Feature Examples**. There is **no 1v1 or 1v1v1 template**.

The only 1v1 template Epic ships is *Design a 1v1 Box Fight*, and it is a **Fortnite Creative** template island, not a UEFN project template: one room, two players, Class Designer loadout. It cannot be selected when creating a UEFN project, and none of its geometry survives contact with a 12-arena hub.

So: **stay on the Blank project.** The reusable unit here is not a template project, it is the **arena shell you build once and duplicate 11 times**. Restarting would also throw away the configured project path and the Verse files.

If you want a visual head start later, drag Battle Royale POI prefabs into this project. Do not create a second project from a POI template.

## Phase 0 - compile before you build anything

1. Open `C:\project\uefn\fortnite\RapidHub`.
2. Verse Explorer -> right-click the project -> **Add new Verse file to project** -> **Verse Device** -> name it `RapidHub`. Paste `verse/RapidHub.verse`.
3. Do **not** add `RapidRank` to the V1 project; it is an optional post-launch layer and is not wired into the engine. Add `PartyProbe` only if you are running the AC-14 party diagnostic.
4. Run `bun run check` in the repo; it catches source/doc drift but does not replace the compiler.
5. `Verse > Build Verse Code`.

Expect errors on the first build; the file was written against the v41+ surface without a compiler. Work through `verse/README.md` section 5 in order. **Do not build geometry until this is clean** — a compile error is much harder to read once a level is in the way.

## Phase 1 - hub plus one arena (the vertical slice)

Create and save a level as `Content/Maps/RapidHub_Main`. 1 m = 100 Unreal units, so the hub floor is 9000 x 9000 uu.

**Hub (90 x 90 m, centre of the map):**

- Floor at Z = 0, low perimeter walls, two 6 m platforms, low cover.
- 8 `Player Spawn Pad`s in a ring. The north pad has **Use as Island Start: On**; all have **Respawn Alive Player: On** and **Visible in Game: Off**.
- A central Challenge Board with a `Button` device, **Interaction Text: CHALLENGE / ACCEPT**, **Visible in Game: On**.
- Training range: 4 target dummies on the south wall's east half. This is what makes a solo lobby active; do not skip it.

Exact pieces, coordinates, materials and verification: [`hub-kit.md`](hub-kit.md).

**One arena (50 x 50 m), placed beside the hub** - exact piece list, coordinates and materials: [`arena-kit.md`](arena-kit.md).

- Floor plus four walls, **20 m tall**. No windows or gaps into another arena. The enclosure is a hard requirement: cross-arena damage breaks the product.
- `Player Spawn Pad` A in one corner, B in the opposite corner. Both **Respawn Alive Player: On**, **Use as Island Start: Off**.
- A billboard at the entrance reading `ARENA 1`.

**Loadout (place anywhere, they act on players):**

- 4-6 `Item Granter`s: AR, shotgun, SMG/mobility, shields, heals. **Receiving Players: Instigator**, **Grant on Game Start: Off**.
- One `Item Remover`: **Affected Items: All**, **Remove on Game Start: Off**.

**Devices:**

- Drag `rapid_hub_device` into the level. In Details, expand the arrays and add **exactly one** arena's A and B spawners, the lobby spawners, the granters, the remover and the button.
- Do not drag `rank_device` into the V1 level. It is not part of the shipping device set.

**Stop here and test.** Compile, launch a Private session with two accounts, and get one duel end to end: pairing, countdown, first to 3, win HUD, both back in the hub. Fix the engine while there is only one arena to reason about.

## Phase 2 - duplicate to twelve

1. Group the whole arena shell (floor, walls, both spawners, billboard) and duplicate it 11 times.
2. Arrange per `docs/map-layout.svg`:

   ```text
   A1  A2  A3  A4
   A5 [HUB]  A7
   A6 [HUB]  A8
   A9  A10 A11 A12
   ```

3. Keep 20 m between shells, and make sure no arena can see into another.
4. Renumber the billboards 1-12.
5. In the device Details, extend `ArenaSpawnA` and `ArenaSpawnB` to 12 entries **in arena order**. Arena index 0 uses `ArenaSpawnA[0]`/`ArenaSpawnB[0]`; a mis-ordered array pairs players into the wrong rooms. This is the single easiest wiring mistake to make.

## Phase 3 - Island Settings

Apply the table in `verse/README.md` section 3 exactly. The settings that break the build if missed:

- **Max Players: 32**, **Teams: Free for All**.
- **Respawn Time: 600 s** (the device owns respawns; this stops the game respawning players itself).
- **Spawn Pads** location, **Respawn Alive Player** on every pad.
- **Building/Editing: Off**.
- **Backfill / Keep Full: On**, **Minimum Players: 1** — without backfill, every arrival gets a fresh empty session and the hub never fills.
- **Overtime Player Target: 1**, **Queue Main Duration: 0 s**, **Queue Overtime Duration: 0 s** — the 3/3 s windows would add up to 6 s before the first spawn. The warmup is the queue, so keep both at 0 s.

## Phase 4 - test ladder

| Step | Players | What must be true |
|---|---|---|
| 1 | 1 | Hub spawn, loadout, HUD, challenge board says no targets, no Verse errors |
| 2 | 2 | One duel end to end, board challenge, both accept, second duel |
| 3 | 4 | Two duels at once, no double-booked arena |
| 4 | 12 | 4 duels + 4 in the hub (reserve), challenge board has targets |
| 5 | 32 | 10 arenas busy, 12 in the hub, frame time holds |

The detailed 5, 16 and 32-player runs, with settings, logs and pass criteria,
are in [`scale-test-runs.md`](scale-test-runs.md).

Add these before calling the map playable:

- **3 players, 2 in a party:** only the party sees the offer; the solo player does not; first party member at the board accepts. If the API reports solo outside Edit, confirm the open fallback is visible instead (AC-14).
- **Challenge a respawning player:** both leave the queue; the duel starts when both are alive, or both requeue after 5 s with no stuck state.
- **Slow-load arena entry:** throttle one client; the countdown waits for both characters to bind, and a client that never binds aborts back to the warmup without leaving the other player or arena stuck.
- **Challenge ignore:** an unaccepted board offer clears after 15 s; both players can re-queue and neither is held out of a duel.

Log lines to watch: `RapidHub: UPTIME ... event=leave|sample` (>= 85% at 5 players, >= 90% at 16 and 32), `RapidHub: DUEL ... event=end` plus `event=lobby` for turnaround, `RapidHub: QUEUE ...` for queue wait, and `RapidHub: WARNING ...` for missing wiring.

## Realistic effort

Hub 2-3 h, one arena shell 3-4 h, duplication and wiring 2 h, then a day of compile and playtest fixes. The 100-course content gap is separate and is the long-term moat; 12 shells is the V1 floor.
