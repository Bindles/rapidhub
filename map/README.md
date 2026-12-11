# RapidHub — UEFN project source

This is the UEFN source for **Endless 1v1 ZB**. The project file and the public title differ:
`RapidHub` is the internal project name; `Endless 1v1 ZB` is the island name.

## Open it

1. Install Unreal Editor for Fortnite (UEFN) 44.00 or newer.
2. Open [`RapidHub.uefnproject`](RapidHub.uefnproject).
3. Open [`Content/RapidHub.umap`](Content/RapidHub.umap).
4. Run **Verse → Build Verse Code**. The last live build returned SUCCESS on 10 December 2026.

The same device source is in [`Content/RapidHub.verse`](Content/RapidHub.verse) and in the
[`verse/` working copy](../verse/RapidHub.verse). See the [build guide](../docs/build-guide.md) and the
[shipping spec](../docs/shipping-spec.md).

## What is in the map

- One **60 m × 60 m** hub with 8 start pads, 24 overflow pads, one Challenge Board and four
  training targets (East, West, North and South).
- Ten enclosed courts with **900 uu (9 m)** walls, one entrance sign and one point light each:
  Rapid Classic, Tilted Block, Container Yard, Frozen Pond, Desert Ruins, Jungle Temple, Bunker,
  Foundry, Rooftops and The Pit.
- Ten A/B course spawner pairs, for ten private duels at once.

The live island settings are:

| Setting | Value |
|---|---|
| Max Players | 32 |
| Minimum Players | 1 |
| Overtime Player Target | 1 |
| Queue Main / Overtime | 0 s / 0 s |
| Backfill / Keep Full | On |
| Social Joining | On |
| Respawn Time | 600 s (the device owns respawns) |
| Building / Editing | Off |
| Time of Day | 10:00 PM |
| Warmup Reserve | `WarmupReserveFrom = 8` (keep 3 in the hub from 8 players) |
| Test Players on Start | On, 3 players (debug). **Turn off for any real test.** |

### 24/8 fallback

If the 32-player / 10-arena run misses the frame-time target, set **Max Players** to
**24** and `MaxActiveArenas` to **8**. `MaxActiveArenas` is an `@editable` device
property, so this is a setting change, not a code rewrite. Save the level and
rebuild; the reserve, scoring and course names do not change. Only eight of the
ten courses are used. The 32/10 run must still be measured before this fallback
is chosen.

## What is not included

- `Saved/` — local autosaves, logs and editor state.
- `.lore/` — the local editor cache (273 MB on the build machine).
- Built or cooked artifacts.

The source is 7.3 MB and contains 632 `.uasset` files, one `.umap` and one `.verse` file. The binary
assets are UEFN assets; open them with the matching UEFN version.

## Status

The Verse device compiles and a solo session runs. The two-human duel, season persistence and the
5/16/32-player runs are **not done**. There is no public island code. See the
[root README](../README.md) for the full status.

UEFN Test Players spawn, but they are not `player` agents in Verse (`participants=4 players=1`), so
the matchmaker cannot use them. Turn **Test Players on Start** off before a two-human or scale run;
the run sheets in [`docs/two-human-test.md`](../docs/two-human-test.md) and
[`docs/scale-test-runs.md`](../docs/scale-test-runs.md) assume human clients only.

## License

Original Verse code, documentation and original art are MIT-licensed; see [`../LICENSE`](../LICENSE).
The project references Fortnite Creative assets and Epic Games trademarks; those remain subject to
Epic's terms. It is not affiliated with or endorsed by Epic Games. See [`../NOTICE.md`](../NOTICE.md).
