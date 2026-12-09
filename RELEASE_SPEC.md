# RapidHub release spec and roadmap

RapidHub is a 32-player Zero Build island. Players fight in Reload warmup as soon as they have a loadout. They keep fighting while the island finds an opponent. Bullseye’s Rapid Zero Build is the reference for duel pacing, cover readability, and quick exchanges at rifle and shotgun range. RapidHub uses original arenas and art.

## Player experience

| Area | Release behavior |
| --- | --- |
| Reload warmup | Free-for-all combat, fast respawns, practice targets for solo players, and an unobtrusive HUD. Four players can stay and fight without an automatic duel. |
| Automatic duels | At five combat-ready warmup players, queue two into an available court. Keep at least three combat-ready players in warmup when taking an automatic pair. Run at most ten duels, leaving at least twelve places in warmup at full population. |
| Manual duels | The Duel Board posts and accepts challenges. Players may explicitly opt into a duel below five players. Both players accept a rematch, and an expired offer returns them to the automatic rotation. |
| Courts | Ten original interiors around 65 × 53 m. Both sides get comparable approach distances, cover from the immediate opponent spawn, an elevated position, and a route around center cover. Themes may vary while the combat footprint stays familiar. |
| Duel rules | First to three points or the higher score after two minutes of live combat. A tied timer is a draw. A disconnect resolves the duel and frees its court. Both players return promptly to warmup and can read the result while moving and fighting. |
| Stats | Separate real duel and Reload eliminations and deaths, score, duel record, streaks, damage, sweeps, fastest win, season record, and career record. Exact shot accuracy for the shipped loadout is required. Count each actual shot once. A shotgun blast that hits an eligible player counts as one hit even when multiple pellets or damage events connect. A fired miss counts only toward attempts. Dry fire, canceled fire, reloads and button presses do not count. |

## Release evidence

1. **Editor and packaging.** Open the saved project on the current UEFN version. Compile Verse, confirm all 20 court and 32 warmup spawn references, validate the map, and launch the saved build in Fortnite. Keep debug test players off in the candidate.
2. **Five-player test.** Start with four fight-ready players and add a fifth. Confirm the automatic pair and three-player reserve in the log. Play a scored duel and check respawn, timeout, disconnect, challenge, mutual rematch, expired rematch, and return to warmup. Rejoin to check season and career records. Check both sides of each court in Fortnite for collision, mantle routes, cover, readability, and shots crossing the perimeter.
3. **Weapon test.** For each shipped weapon, reconcile the hit and shot counters against a scripted hit/miss sequence in Fortnite. Include held fire, tapped fire, partial shotgun hits, shield and health in one shot, dry fire, reload cancellation, weapon switching, respawn, and a shot blocked by cover. Verify that accuracy resets at the documented session boundary and that a player with zero shots sees an empty value.
4. **Full-lobby test.** Run 32 human players and fill all ten courts at once. Confirm 12 players remain assigned to warmup. Record client frame times, FPS, hitching, and memory in the warmup and a duel. Compare on the same hardware and graphics settings as the reference island. Capture a representative round with completed duels and show at least 85% weighted combat-ready time. Record the lowest player window alongside that result.
5. **Release.** Deliver a private candidate and keep the verification record with the handoff. Submit the public Fortnite release after the candidate meets the spec and the owner confirms the publishing details.

## Implementation roadmap

| Step | Status |
| --- | --- |
| Preserve the ten-court build, warmup, and persisted data | Saved in GitHub. Editor validation and spawn bindings verified at `5a45249`. |
| Close queue and challenge edge cases and improve release telemetry | Queue and challenge changes are implemented. The log checker passed valid and invalid fixtures. Runtime confirmation is pending. |
| Implement and verify exact hit and shot counts | Release requirement. The current weapon API exposes damage and firing state. A tracked loadout needs a confirmed shot event or a custom firing path that owns shot execution and hit resolution. |
| Launch and smoke-test the candidate | Pending a compatible UEFN install. The previous install rejected the launch command. |
| Run human multiplayer, 32-player performance, and uptime checks | Pending multiplayer test access. |
| Resolve any failed checks and ship the agreed candidate | Pending test results. |

Run `node tools/measure-uptime.mjs <playtest-log>` to measure the latest round. For the 32-player capture, add `--full-lobby` to require ten concurrent live duels, a completed duel, and valid warmup-reserve telemetry. A solo capture can verify logging and warmup access.
