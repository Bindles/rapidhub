# RapidHub handoff

## Open the project

Open `RapidHub/RapidHub.uefnproject` in Unreal Editor for Fortnite. On the original PC, the working editor project is at `C:\project\uefn\fortnite\RapidHub\RapidHub.uefnproject`. The GitHub copy is at [Bindles/rapidhub](https://github.com/Bindles/rapidhub), branch `codex/rapidhub-handoff`.

## Connect Freebuff to UEFN

1. In UEFN, open **Edit → Editor Preferences → Agentic Workflows → Model Context Protocol**. Check that the server says **Running**. Its address is normally `http://127.0.0.1:8000/mcp`.
2. Keep UEFN open. In Freebuff Desktop, open **Integrations → Custom** and add an MCP server.
3. Name it `UEFN`, enter `http://127.0.0.1:8000/mcp` as the URL, and leave the bearer token blank.
4. If it says **Needs approval**, open **Review** and select **Run it and show me its tools**. Enable the tools needed for editing.
5. Ask Freebuff to list the UEFN MCP tools and report the currently open level. Confirm it identifies RapidHub before requesting edits.

Freebuff and UEFN must run on the same computer for the localhost address above. See the [Freebuff MCP guide](https://docs.freebuff.page/mcp-servers/) and [Epic's UEFN MCP guide](https://dev.epicgames.com/documentation/fortnite/uefn-mcp).

## Playtest handoff

The solo Fortnite session started with the assigned weapons, overshield, warmup targets, stats HUD and Duel Board sign. Verse reported `10 arenas / 32 lobby spawns wired`. UEFN validated the map, and its memory calculation reported about 8% of the static budget. An editor trace intersected cover on the direct sightline between the spawn pads on all 10 courts.

UEFN 44.00 briefly showed the Verse device as missing after an incremental compile. Reopening the project restored the device and its editor bindings. Check those bindings before changing or replacing `RH_RapidHub` if the prompt returns.

1. Start with four people in warmup. With a fifth active player, confirm the first duel starts and three people can keep fighting in warmup. Check respawns, first-to-three scoring, the two-minute duel timer, challenge acceptance, rematches and a mid-duel disconnect.
2. At 32 players, confirm that 10 courts can run at once with 12 players in warmup. Walk the courts to check cover collision and spawn approaches. Record FPS, frame times and memory during concurrent fights. The static memory budget result covers the cooked island assets.
3. Capture RapidHub's Verse output during multiplayer play. Run `node tools/measure-uptime.mjs <playtest-log>` to check the 85% active-play target. Sampling occurs every 60 seconds and when a player leaves. A solo warmup sample only verifies the logging path.

Commit and push completed changes to `codex/rapidhub-handoff`. Keep the map's `Content/__ExternalActors__` and `Content/__ExternalObjects__` directories with the project.
