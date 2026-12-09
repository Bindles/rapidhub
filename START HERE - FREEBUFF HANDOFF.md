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

## What needs work

- Target 32 players, 10 simultaneous duel courts and a combat-ready waiting area. At full court capacity, 12 players remain in the waiting area.
- The map now has 10 court blockouts. Courts 11 to 14 were removed in UEFN (56 meshes and 8 spawners) and the level was saved.
- Court 1 has a first outdoor pass: dirt ground, stone perimeter, mirrored boulders, trees, low stone walls, wooden crate cover and grass tufts. Courts 2 to 10 are still white blockouts. Elevation mounds and a real grass material are still open. Screenshots are in the Freebuff project folder under `screenshots/`.
- Compile Verse, validate the island and playtest matchmaking, challenges, rematches, spawns and stats. Profile FPS, frame times and memory on the stronger PC. The previous local test ran out of video memory before gameplay.
- Commit and push completed changes to `codex/rapidhub-handoff`. Keep all map files under `Content/__ExternalActors__`.
