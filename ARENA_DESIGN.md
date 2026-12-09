# Outdoor arena prototype and performance plan

RapidHub has 10 duel courts and a central warmup for up to 32 players. Automatic matchmaking leaves at least three players in warmup. Ten occupied courts use 20 players and leave 12 in warmup.

## Outdoor courts

The courts use rocky sand, stone perimeters, boulders, scattered trees, wooden cover and grass tufts. Court 1 has additional scenery from the prototype. Courts 2–10 reuse a smaller set of assets while preserving their existing two-sided cover and raised positions. The warmup uses the same materials and keeps its spread of spawn pads, low cover and platforms.

## Arena direction

Each court should support long approaches, medium-range cover exchanges and close shotgun fights. The current interior measures roughly 65 by 53 meters. Check spawn access, direct spawn-to-spawn sightlines, collision and routes between cover in a live test. Sparse foliage keeps opponents readable.

## Profile the ten-court build

Capture the warmup with several players, a duel with nearby courts occupied, and a full 32-player session. Record frame times, GPU and game-thread time, draw calls, client memory and server performance using Spatial Profiler and runtime performance statistics. Compare with a session on Bullseye's island under the same hardware, resolution and graphics settings. Run `node tools/measure-uptime.mjs <playtest-log>` on the RapidHub Verse log to check the 85% target. Verify the five-player transition, full court capacity, challenges, rematches and disconnects.

Useful references are Epic's [draw call guidance](https://dev.epicgames.com/documentation/en-us/fortnite/reducing-draw-calls-in-fortnite) and [Spatial Profiler documentation](https://dev.epicgames.com/documentation/en-us/fortnite/spatial-profiler-in-unreal-editor-for-fortnite).
