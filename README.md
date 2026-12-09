# RapidHub

Clone this repository outside a cloud-synced folder and open `RapidHub/RapidHub.uefnproject` in UEFN 44.00 or a compatible later version. Use the Epic account that owns the existing project. Run **Compile Verse**, then **Launch Session**.

The project includes 10 original outdoor Zero Build courts, a 32-player cap, a free-for-all warmup with fast respawns, a five-player automatic duel threshold, a challenge and rematch board, and session combat stats. At full court capacity, 20 players can duel while 12 fight in the warmup. Keep the entire `RapidHub/Content/__ExternalActors__` directory with the map because it contains the geometry and device settings.

The level uses stone walls, dirt ground, wooden cover, and a shared set of trees and boulders. Multiplayer behavior, client FPS and the 85% active-play target need an in-game capture. Run `node tools/measure-uptime.mjs <playtest-log>` on a log containing RapidHub's Verse output to summarize measured active time. Queued players can keep fighting in warmup. Respawns, frozen introductions and the post-duel pause count as inactive time.
