# RapidHub

See the [release spec and roadmap](RELEASE_SPEC.md) for the gameplay contract and test criteria.

Clone this repository outside a cloud-synced folder and open `RapidHub/RapidHub.uefnproject` in UEFN 44.00 or a compatible later version. Use the Epic account that owns the existing project. Run **Compile Verse**, then **Launch Session**.

Fight in Reload warmup as soon as you spawn. Automatic duels begin when five players are in warmup and leave at least three there. At full capacity, 20 players duel across 10 original outdoor Zero Build courts while 12 fight in warmup. Use the Duel Board to post or accept a challenge or accept a rematch.

Duels are first to three eliminations or the higher score when the two-minute clock expires. A tie is a draw. Duel eliminations earn three session points, Reload eliminations earn one, and a duel win earns five. The HUD shows separate duel and Reload elimination and death totals, duel record, streaks, damage, sweeps, fastest completed win, and season and lifetime duel records. Keep `RapidHub/Content/__ExternalActors__` and `RapidHub/Content/__ExternalObjects__` with the map to retain its geometry, devices, and folders.

The ten original courts use a common fight footprint with outdoor and urban variations. Multiplayer behavior, client FPS and the 85% active-play target need an in-game capture. Run `node tools/measure-uptime.mjs <playtest-log>` on a log containing RapidHub's Verse output to summarize measured active time. Queued players can keep fighting in warmup. Respawns, frozen introductions and the post-duel pause count as inactive time.
