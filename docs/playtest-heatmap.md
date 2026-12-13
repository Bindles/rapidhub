# Playtest heatmap and route record

Status: **tool and schema ready, 12 December 2026. 0 real samples. No duel run
exists.** This page does not claim playtest data.

The heatmap is a route sketch for a two-human duel or a larger run. It is not a
hit map and not continuous telemetry. A person records a few waypoints from a
screen recording. The tool turns them into one SVG per court and a summary.

## 1. Why a route record

The two-human run sheet checks the duel loop from log lines. It does not show
where players moved, where they died, or which lane they used. A short route
record adds that read without a new Verse logger.

Use it with [`two-human-test.md`](two-human-test.md). Record **six waypoints per
player per duel**:

1. `spawn` — the player appears.
2. `move` — first cover reached.
3. `shot` or `hit` — first contact.
4. `move` — mid-fight.
5. `death` or `elim` — result.
6. `duel_end` — re-pair or return to the hub.

A screen recording and a stopwatch are enough. Do not claim Verse position
telemetry. The island does not log player positions.

## 2. CSV schema

Use this header exactly:

```csv
time_s,player,court,x,y,z,event,note
```

| Field | Meaning |
|---|---|
| `time_s` | Seconds from the start of the recording. A decimal is allowed. |
| `player` | A short label such as `P1` or `P2`. Do not use a display name. |
| `court` | `01`–`10`, or `hub`. |
| `x`, `y` | World position in Unreal units (uu). 100 uu = 1 m. |
| `z` | World height in uu. The court floor is at Z 1000; the hub floor is at Z 1000. |
| `event` | One of `spawn`, `move`, `shot`, `hit`, `elim`, `death`, `board`, `duel_start`, `duel_end`. |
| `note` | Short free text. Keep it plain and short. |

One row is one waypoint or one event. Keep the file in time order. The checker
does not need a row every second.

## 3. Commands

```bash
bun tools/playtest-heatmap.js --template .review/route-record.csv
bun tools/playtest-heatmap.js --in .review/route-record.csv --out .review/heatmap
```

The first command writes the header and no data. The second writes:

- one SVG per court in the file, for example `.review/heatmap-court-01.svg`;
- a summary JSON next to the SVGs, for example
  `.review/heatmap-summary.json`.

The `.review/` folder is a scratch area. Do not commit a route file with player
labels from a real session.

## 4. Summary metrics

The summary is designed to report:

| Metric | Meaning |
|---|---|
| Samples | Number of CSV rows. |
| Players | Number of distinct player labels. |
| Duration | Last time minus first time. |
| Lane share | Share of waypoints in the west, centre and east lane. |
| Death share | Share of `death` rows in each lane. |
| Median engagement distance | Median distance between opposing players at nearby samples. |
| Time to first contact | First `shot`, `hit` or `death` time. |

The lane split uses the spawn-to-spawn axis. Centre is a **±500 uu band**
around that axis; west and east are the two flanks. Keep the lane rule with the
sample so a later run can repeat it.

## 5. How to record a duel

1. Start the screen recording before the countdown.
2. Note the duel start time on the recording.
3. At each of the six beats, pause and write the time, player, court and
   position. Use the in-game map or a saved camera spot if the position is not
   obvious.
4. Keep both players on the same clock.
5. Stop after the re-pair. Do not edit the file to make a route look better.
6. Run the tool. Keep the summary with the duel log.

A route with fewer than six points per player is still useful, but it is a
partial route. The tool reports the sample count; it does not fill gaps.

## 6. Limits

- **0 real samples.** No two-human duel and no larger run exists.
- The sample is manual, not continuous. The SVG is a route sketch, not a hit
  map.
- A missing waypoint is a gap, not a zero.
- The tool does not read the Verse log. It reads the CSV only.
- No 32-player run exists. A 32-player heatmap would need a much larger sample
  and a different capture method.
- The heatmap does not prove fairness, cover quality or frame time.

## 7. Sources

- [`two-human-test.md`](two-human-test.md) is the duel run sheet and log
  checker.
- [`court-dressing.md`](court-dressing.md) has the court floors and theme
  positions.
- [`screenshot-spots.md`](screenshot-spots.md) has the spawn cameras.
- [`../tools/court-map.json`](../tools/court-map.json) has the court centres and
  spawn points used by the tool.
- [`level-spec.md`](level-spec.md) has the live gate status.
