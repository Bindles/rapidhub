# RapidHub handoff for GPT‑6.2 Sol

Open `RapidHub/RapidHub.uefnproject` from the private `Bindles/rapidhub` repository on branch `codex/rapidhub-handoff`. On the original PC the live editor project is at `C:\project\uefn\fortnite\RapidHub\RapidHub.uefnproject`. Compare the live project and checkout before replacing either one. The level depends on the saved `Content/__ExternalActors__` and `Content/__ExternalObjects__` packages as well as the map and Verse file.

## What to preserve

- Ten original courts with a consistent 65 × 53 m fighting area, a 32-player cap, and an always-playable Reload warmup. Use Bullseye’s rapid Zero Build pacing as the reference for first contact, cover spacing, and the move from rifle to shotgun range. Keep original geometry, prop placement, and art.
- Automatic matchmaking begins with five combat-ready warmup players and reserves at least three. The Duel Board supports opt-in challenges and mutual rematches. First to three wins, or play to the higher score when the two-minute clock expires. A tied timer result is a draw. Keep the result visible after returning to live warmup.
- Season and lifetime records use two persistent Verse maps. Preserve the published data shape. Session HUD totals split real duel and Reload eliminations. Career eliminations use the real duel elimination counts rather than points awarded for a self-elimination. Exact shot accuracy remains open.

## Verification to finish

The saved project reopened and compiled cleanly. The loaded device had all 20 arena and 32 warmup spawn bindings, and test-player debug settings were off. This PC reported that a newer UEFN version was available and refused `Launch Session`. Use an updated UEFN install for the next runtime test.

1. Reopen UEFN if `RH_RapidHub` temporarily shows as missing after an incremental Verse build. Check the spawn bindings on the recovered device before saving it.
2. Run a human playtest with five players. First confirm a lobby of four stays in Reload. Add a fifth and confirm two enter a court and three remain fight-ready. Check a first-to-three result, a timeout, a disconnect, the loadout, rematch acceptance and decline by expiry, board challenge acceptance, and stats after rejoining.
3. Walk the alternate lanes in all ten courts. Editor traces found solid cover on each direct spawn line. Confirm players can mantle the steps, use both side routes, and keep shots contained within their court.
4. Profile at 32 players, then run `node tools/measure-uptime.mjs <playtest-log>` on the UEFN log. The tool reports the latest round, peak logged participation and duel starts. Verify 10 concurrent courts, 12 warmup players, sustained FPS, and at least 85% active play with real duels in the capture.

See [the Freebuff handoff](START%20HERE%20-%20FREEBUFF%20HANDOFF.md) for the localhost MCP setup and [arena notes](ARENA_DESIGN.md) for the layout.
