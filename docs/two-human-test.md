# Two-human duel test

Status: **not run.** This is the run sheet for SP-03 to SP-07 and SP-10 in
[`shipping-spec.md`](shipping-spec.md). It produces one saved log and one check
result.

The checker proves log behavior. It does not prove visuals, loadout, HUD
readability, season persistence or 32-player scale.

**Use a published code, not the local play-in.** A local UEFN `Launch Session`
play-in cannot be joined from PC2. Publish an unlisted or private test version
and enter its code on both PCs. For a private version, add PC2 to the team or
playtest group first. For a normal island code that works with a party invite,
publish an **Unlisted** release; see [`publish-unlisted.md`](publish-unlisted.md).
It still goes through moderation. Keep `WarmupReserveFrom` at **8**; do not
lower it for this test.

## 1. What you need

- The live UEFN project `C:\Project\uefn\fortnite\RapidHub` open, with
  **Verse > Build Verse Code** returning SUCCESS.
- The RapidHub device with `WarmupReserveFrom` at **8**. Set it before the build
  and publish. Do not lower it for this test.
- An unlisted or private test version published from that build. A local UEFN
  play-in session cannot be joined from PC2.
- Access for PC2: add the second Epic account to the Creator Portal team, or to
  the playtest group for a private version. An unlisted published code needs no
  extra access.
- Two Epic accounts. One PC can run one Fortnite client per account.
- Both clients on the **same unlisted or private island code**. PC1 starts the
  code; PC2 enters the same code.
- A log source that shows `RapidHub:` lines. See section 7. A published code is
  not a UEFN play-in, so its lines do not go to the UEFN Output Log.

## 2. Before the first duel

1. Set `WarmupReserveFrom` to **8** on the RapidHub device. Do not set it to 2.
2. Build the Verse code. Stop if the build fails.
3. Publish an unlisted or private test version. Do not rebuild after this step.
   If you rebuild, publish again.
4. Give PC2 access to the code. For a private version, add the second account to
   the Creator Portal team or the playtest group.
5. Start the code on PC1. Wait for player one to spawn in the warmup.
6. Enter the same code on PC2. Wait until both players stand in the warmup.
7. Open the log source (section 7). Find two lines like these:

   ```text
   RapidHub: UPTIME player=P1 event=start joined_at=...
   RapidHub: UPTIME player=P2 event=start joined_at=...
   ```

   The P numbers can differ. What matters is two distinct players.
8. In the log, confirm the startup line `RapidHub: rules ... reserve=8`.
9. If you do not see two UPTIME lines or the `reserve=8` line, stop. This is
   not a two-human session, or the log source is incomplete.

**Why 8:** at two players, `2 < 8` makes the reserve inactive, so `TryPair` can
pair. With the value at 2, `Warmup < 3 + 2` is true and pairing stops. Keep 8.

## 3. Duel A — first to 5

### 3.1 HUD course line at both spawns

Do this before the play step. It is a visual check; the log checker cannot
prove it. The code sets `COURSE · {Name}` on `CourseLabel` from
`ArenaNames[arena]` when the duel starts and keeps it through `UpdateHud`. The
line is hidden in the warmup.

| Spawn | Step | Pass rule | Status |
|---|---|---|---|
| A | The player at spawn A reads the HUD line during the countdown and the first seconds of the duel. | The line is readable and names the court that the log's `arena=` index selects. Compare it with the court entrance sign or the `ArenaNames` order; see [`court-signs.md`](court-signs.md). | **Not viewed** |
| B | The player at spawn B reads the same line at the same time. | The same court name; the line is readable at this spawn. | **Not viewed** |

Record the exact text, the spawn and the `arena=` index with the saved log. If
either spawn has no line, or the names differ, the HUD course-line check fails.
A pass needs a real duel; an editor render is not evidence.

Then run the duel:

1. Wait for `RapidHub: DUEL event=start id=1 arena=... p1=... p2=...`.
2. Play until one player reaches 5 eliminations.
3. Watch the result beat and the return to the warmup.
4. Find `RapidHub: DUEL event=end id=1 ... score=5-...`.
5. Find two `RapidHub: QUEUE event=enqueue` lines after the end, one per player.
   Each must be within 2 s of the end.

Use the automatic pairing for this duel. A challenge can enter a duel without a
queue line, so it does not test the re-pair path.

## 4. Duel B — second course

1. Wait for the next `DUEL event=start id=2`.
2. Write down `arena=`.
3. Play to 5.
4. Confirm `DUEL event=end id=2` and two enqueue lines within 2 s.
5. The arena must differ from Duel A. If it is the same, SP-07 fails.

## 5. Duel C — cap or draw

1. Start a third duel.
2. At about 2:30, stop scoring and keep the score equal.
3. Let the 3:00 cap run out.
4. The higher score wins. An exact tie is a draw.
5. Find `DUEL event=end id=3 ... duration_s=180...`. A draw line has
   `winner=draw` and two scores.

If you cannot keep the score equal, let the cap expire with a lead. That tests
the cap win. A draw needs an exact tie.

## 6. Duel D — leave and forfeit

Do this last. It removes the second player from the session.

1. Start a duel. Wait for `DUEL event=live` or a few seconds of play.
2. Close the second client. Do not use the in-game leave button if you can close
   the client. Either one is a leave.
3. The first client must get the win.
4. Find `RapidHub: UPTIME player=P2 event=leave` between the duel start and the
   end.
5. Find `DUEL event=end ... winner=P1 ...` for the player who stayed.

The log cannot show the course becoming free unless a later duel starts on the
same arena. The checker marks SP-10 PARTIAL when it cannot prove the free-course
half. A PARTIAL is not a pass for that half.

## 7. Save the log

Use a text file with `RapidHub:` lines. The checker cannot read a screenshot.

- **Client log first.** Copy
  `%LOCALAPPDATA%\FortniteGame\Saved\Logs\FortniteGame.log` from PC1. Try PC2's
  client log if PC1 has no `RapidHub:` line.
- **In-game Log.** On either client, open Escape > Island Settings > Log. Epic
  documents `Print` here, but creators report it hidden in private and public
  versions. Use it as a read check. If it shows the lines but cannot export,
  copy the `RapidHub:` lines into a text file. A screenshot is evidence only.
- **UEFN Output Log.** Use this only for a UEFN play-in session. A published
  code does not write there.

Before the duel, confirm the file shows two `UPTIME event=start` lines. If no
source shows a `RapidHub:` line, stop. The test is blocked because the checker
needs the log.

- Name the file `duel-YYYY-MM-DD.log`.
- Keep the whole file. Do not edit it. The checker ignores every line without
  `RapidHub:`.

## 8. Run the checker

```bash
bun tools/duel-log-check.js duel-2026-12-09.log
```

Exit code 0 means no FAIL. A SKIP or PARTIAL is not a pass. A SKIP means the log
did not contain that case. A PARTIAL means the log proves only part of the
criterion.

Check the checker itself first:

```bash
bun tools/duel-log-check.js --self-test
```

The self-test runs nine cases: a good log, a missing re-queue, missing
timestamps, a missing live line, impossible 0-0 and 5-5 wins, a 4-3 win before
the cap, a 4-3 cap win and a 5-5 draw. The good log leaves SP-10 PARTIAL because
no later duel reuses the arena.

Example output shape (synthetic, not a real run):

```text
duel-log-check: duel-2026-12-09.log
RapidHub lines: 42 | players: 2 | duels: 3 start(s), 3 end(s), 1 forfeit(s)
  PASS    SP-03  2 humans: P1, P2
  PASS    SP-04  3/3 valid; first id=1 P1 v P2 arena 4; 1s countdown observed, bind implied
  PASS    SP-05  2 completed duel(s): first-to-5 or cap, score and duration checked
  PASS    SP-06  2 duel(s): both players within 2.0 s; max 1.2 s
  PASS    SP-07  3 starts, 3 courses: 4, 7, 2
  PARTIAL SP-10  3: P2 left, P1 won; free not provable
Summary: 5 PASS, 0 FAIL, 0 SKIP, 1 PARTIAL
```

## 9. Pass table

| Check | Pass condition | What it does not prove |
|---|---|---|
| SP-03 | Two distinct `UPTIME event=start` players | That both clients are stable |
| SP-04 | Every start has two seen players, a course, and a live countdown of about 1 s | Character bind itself; the live line implies it |
| SP-05 | Every normal end is a first-to-5 win, a cap win or a cap draw | The HUD result text |
| SP-06 | Both players enqueue within 2 s of every normal duel end | The 0.2 s result beat feel |
| SP-07 | Two or more duels use more than one arena | That every random choice is fair |
| SP-10 | A leaver's opponent is the named winner; a later start on the same arena proves the course freed | The free-course half when no later duel exists; that is PARTIAL |

An aborted entry (`DUEL event=abort`, for example `bind_timeout` or
`entry_lost`) fails SP-05. It is a failed test, not a skip. A completed duel
must have an `event=end` line.

## 10. If a check fails

1. Keep the log. Do not edit it.
2. Write down the failed check and its line.
3. Copy the exact `RapidHub:` line and the time around it.
4. Report the `DUEL id`, the players, the arena and the score.
5. Do not call the duel loop verified until the failed check passes on a new
   run.

## 11. What this does not cover

- HUD layout and readability beyond the course line in §3.1.
- Loadout completeness.
- Season and career persistence across a rejoin (SP-08, SP-13).
- The eight session boards on screen (SP-14).
- 32-player performance (SP-11, SP-12).
- The challenge board and party notice (A-09, A-10).

Those need separate runs. [`scale-test-runs.md`](scale-test-runs.md) covers 5,
16 and 32 players. The two-human duel is the first gate, not the whole release.
