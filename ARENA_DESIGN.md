# Outdoor arena prototype and performance plan

RapidHub targets 10 active duel courts and a central warmup for up to 32 players. Automatic matchmaking leaves at least three players in warmup. Ten occupied courts use 20 players and leave 12 in warmup. The saved map now has 10 court blockouts: the four extra blockouts were removed from the level, which took out 56 meshes and 8 spawners.

## Court 1 outdoor pass

Court 1 uses dirt ground, a stone perimeter, mirrored boulders, pines and oaks, low stone walls, wooden crate cover, and grass tufts. Cover and trees are mirrored through the court centre, and both spawns have an open forward lane. The ground material is rocky sand, because the project has no grass material; grass is only ground-cover meshes. A real grass or terrain material, plus elevation mounds, is still open.

## Arena direction

Replace the current white-box look with original outdoor combat environments. Each court should support long approaches, medium-range cover exchanges and close shotgun fights. The current interior measures roughly 65 by 53 meters. Keep mirrored spawn access and block direct spawn-to-spawn sightlines. Use low grassy terrain, sparse trees, rocks and a few small structures with clear silhouettes. Avoid dense foliage around players and provide several routes between cover. Trees and rocks should serve gameplay rather than merely fill the scene.

Build one polished prototype first. Check cover, routes, sightlines, spawn safety and performance before applying its asset kit to other courts. Use a limited palette of reused meshes and materials, simple collision, appropriate LODs and controlled foliage density. Keep court boundaries from exposing neighboring fights. The saved courts are blockouts and still need this environment pass.

## Decide the court count with measurements

Fourteen is a capacity target, not a demonstrated performance result. Enlarging a floor alone does not establish FPS cost. Visible geometry, materials, shadows, actor and device counts, streaming, player activity and server simulation all matter. The last local client failed during startup from video memory pressure, so it does not establish the island's in-game performance.

On the stronger PC, measure the current 14-court baseline and the outdoor prototype using the same Fortnite graphics settings, resolution and hardware. Capture the warmup with several players, a duel with nearby courts occupied, and a full 32-player session. Record frame-time percentiles, GPU and game-thread time, draw calls, client memory and server performance with Spatial Profiler and runtime performance statistics. Compare with a baseline play session on Bullseye's island under the same settings. Repeat after adding outdoor assets, and inspect streaming and visibility at court edges.

If the 14-court version cannot meet the desired frame rate on target hardware after optimization, compare a reduced-court configuration before committing to it. An eight-court and 20-player variant maintains room for three warmup players with all courts occupied, but needs the map, spawn arrays, player limit and queue behavior changed together. Verify two, five, 19 and 20 players, plus challenges, rematches and disconnects.

Useful references are Epic's [draw call guidance](https://dev.epicgames.com/documentation/en-us/fortnite/reducing-draw-calls-in-fortnite) and [Spatial Profiler documentation](https://dev.epicgames.com/documentation/en-us/fortnite/spatial-profiler-in-unreal-editor-for-fortnite).
