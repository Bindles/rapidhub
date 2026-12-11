# Market research - 1v1 practice islands

Snapshot: **2 December 2026**. Third-party player counts fluctuate; the structural facts (max players, map type, age) are the important part.

## The map being cloned

**Rapid Zero Build 1v1** by **bullseye** - island code `9672-8216-8367`.

| Metric | Value |
|---|---|
| Max players | **2** |
| Map type | UEFN |
| Released | 8 April 2024 |
| Last updated | 26 November 2026 (v345) |
| Minutes played | **283.6M** |
| Favorites | 329.7K |
| Like rate | 93.3% |
| Current players (FCHQ snapshot) | 268; 24-hour peak 371 |
| Description | 100 courses, updated items, season/lifetime leaderboards, piece-control scenarios, "no wait time between rounds" |

The description promises "no wait time between rounds" - but the island is still a **2-player session**. Every match requires finding, creating or joining a two-player server. That is the structural queue the clone must remove.

## Comparable islands

| Island | Max players | Scale | Like rate | What it proves |
|---|---|---|---|---|
| **1v1v1 1v1 1v1** by hypegames (`8301-9379-2032`) | **12** | 737.7M minutes, 396.9K favorites, 34.7K all-time peak | 95.1% | Multi-player 1v1 hubs with instant respawns and unlimited rounds are a mass-market format. |
| **1V1 MAP** by 1v1-1v1a (`8512-6272-4935`) | **12** | 408.9M minutes, 489.2K favorites, 19.6K all-time peak | 92.5% | A 12-player "drop in and fight" island can out-scale a 2-player practice map. |
| **1V1 WITH EVERY GUN** by hive (`6155-1398-4059`) | 16 | 16.9B minutes, 117.5K all-time peak, 7,556 live at snapshot | 92.1% | Content breadth (every gun) plus instant action is a proven retention loop. |
| **Rapid 1V1V1 Zero Build** by pharaohcm | 12 | 111 players at snapshot | 94% | The 1v1v1 variant of the Rapid format already has demand. |
| **1V1 BHE MAP** (`9333-3446-6193`) | 12 | New/small; multiple arenas + extra duel area | - | Other creators are already shipping "multiple 1v1 arenas in one island"; this is not a novel UI trick, it is an execution race. |
| **EVERY 1V1 ARENA** (`2798-2631-7885`) | 16 | 1.5K minutes, 15 favorites | - | "Many scenarios in one map" is attractive but does not guarantee traction; polish and flow matter. |
| **Piece Control 1v1** by bullseye | 2 | ~7.4K concurrent at FCHQ snapshot | 94.4% | Bullseye's course quality is the moat, not the session size. |

## What the data says

1. **The 2-player cap is the original's bottleneck, not its content.** The original still has enormous minutes because the courses are good. A clone that only copies the queue will lose; a clone that keeps course quality and removes the queue has a real angle.
2. **The market has already validated multi-arena hubs.** 12-player islands with instant respawns and unlimited rounds are doing 400M-700M+ minutes. You do not need to educate players on the format; you need to execute it better for the zero-build 1v1 niche.
3. **1v1v1 is a feature, not a replacement.** The top hubs are FFA-flavoured. A warmup hub that naturally produces 1v1v1s, then pulls pairs into dedicated 1v1 arenas, gives the best of both: constant action and a real 1v1 when one opens.
4. **Content cadence is the long-term moat.** Bullseye ships seasonal items, new biomes and 100 courses. The clone's V1 should launch with 12 strong arenas, then add variants and seasonal loot on a schedule. Twelve shells with eight layouts each gives 96 scenario combinations without 96 unique art passes.
5. **Social control is underserved.** Most 1v1 hubs are anonymous drop-in fights. A challenge board, rematches and a visible win count create rivalry and repeat sessions without needing skill-based matchmaking.

## Positioning

**Working title:** RapidHub (rename before publishing; do not use Bullseye's name or branding).

**One-line pitch:** *The zero-queue zero-build 1v1 practice hub - fight in the pit while a real 1v1 opens, then rematch the player who just beat you.*

**Differentiators:**

- **No queue screen.** Spawn into a live warmup FFA; the matchmaker pulls you out when an arena opens.
- **12 real 1v1 arenas**, not one shared pit with implicit duels.
- **First-to-3 duels** with a 2-minute cap, so rounds stay rapid and arena turnover stays high.
- **Party-aware challenge board + board-accepted rematch** for player-directed fights without an input-capturing prompt.
- **Zero-build-only loadouts** tuned to the current season (AR, shotgun, mobility/heals), with a clean inventory every spawn.
- **Bullseye-grade scenario variety**: piece-control shells, realistic POIs, aim-duel pits, indoor and vertical arenas.

## Risks the research exposes

- **Crowded category.** "1v1 hub" is not a blue ocean; the top 12-player maps are already huge. The edge must be zero-build-specific polish and course quality, not just "more players".
- **32-player performance.** The top 12-player maps chose 12 for a reason. Start with a 32-player cap but be ready to ship 24/12-player settings if low-end devices hitch.
- **Content expectations.** Players coming from Bullseye expect 100 courses and seasonal updates. Launching with 12 arenas is a content gap; the roadmap must close it quickly.
- **Name/branding.** Clone the loop, not the creator's identity, map name, thumbnails or copy. Use original art and a distinct name.

## Sources

- Fortnite.GG - Rapid Zero Build 1v1: https://fortnite.gg/island/9672-8216-8367
- FCHQ - Rapid Zero Build 1v1: https://fchq.io/map/9672-8216-8367/rapid-zero-build-1v1
- Fortnite.GG - 1v1v1 1v1 1v1: https://fortnite.gg/island/8301-9379-2032
- Fortnite.GG - 1V1 MAP: https://fortnite.gg/island/8512-6272-4935
- GGWorldMap - 1V1 WITH EVERY GUN: https://ggworldmap.com/worlds/fortnite/1v1-with-every-gun
- FCHQ - 1V1 BHE MAP: https://fchq.io/map/9333-3446-6193/1v1-bhe-map
- Fortnite.GG - EVERY 1V1 ARENA: https://fortnite.gg/island/2798-2631-7885
- FN360 - bullseye creator stats: https://fn360.gg/creator/bullseye
- Epic - Island Settings (max players 1-100, matchmaking): https://dev.epicgames.com/documentation/en-us/fortnite/island-settings-in-unreal-editor-for-fortnite
- Epic - Matchmaking Queue Controls: https://dev.epicgames.com/documentation/fortnite/matchmaking-queue-controls-in-fortnite-creative
