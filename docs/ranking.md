# Ranked cards and the eight boards

Status: **implemented in the companion service on 13 December 2026; tested,
live on a temporary HTTPS tunnel from the dev PC.** This page is the ranked-system record. Research sources and the
unconfirmed original fields are in [`parity-research.md`](parity-research.md).

## 1. What Bullseye confirms

The public announcement, the announcement image and Bullseye's own clips
confirm:

- **Season and lifetime** records.
- **8 in-game boards**, up from 2.
- A **Season Score Leaderboard** with player names and a score, shown in
  Fortnite.
- A **Lifetime Eliminations** board.
- A verified **player card**: "Card verified - stats updated" and "Recorded as
  [name] (kept from your earlier card)".
- Card fields: player, season, lifetime score, wins, losses, win rate,
  eliminations, deaths, K/D, best streak, current streak, MVP, win assists,
  playstreak, time played, recent match.
- Easier submissions, automatic Discord roles, instant Discord updates,
  `/stats` and `/leaderboard`.

### 1.1 What the sources print

| Board name | Where it is printed |
|---|---|
| Season Score | Announcement image: "SEASON SCORE LEADERBOARD" |
| Lifetime Eliminations | Announcement image: "LIFETIME ELIMINATIONS" |
| Lifetime Score | Bot card: a Lifetime block with a Score row |
| Season Eliminations | Bullseye's walkthrough clip |
| Lifetime Wins | Bullseye's walkthrough clip |
| Lifetime Win Streak | Bullseye's walkthrough clip |

What the six prove varies. **Season Score** is the only name printed on a
current in-game 1v1 board. **Lifetime Eliminations** sits in an "over the years"
panel, so it shows the naming pattern, not today's set. **Lifetime Score** is a
bot-card row, not a board. The other three come from an auto-generated summary
of a **Piece Control** clip, not from text on screen. **Season Wins** and
**Season Win Streak** follow the pattern and are printed nowhere I found.

So the eight-name set is the best-supported model, not a verified list. Only one
of the eight is confirmed on screen today.

Four stat families in two scopes give eight boards: **Score**, **Wins**,
**Eliminations** and **Win Streak**, each as a season board and a lifetime board.
That structure fits every fact found and is what this build shows.

The clip title also says "Time Played", and the bot card has a Time played row.
With four slots per scope this build leaves Time played off the boards. If a
source prints a Time Played board on the 1v1 island, the set must change.

Still unpublished:

- the **score formula**;
- the printed names on the 1v1 island for the two open names;
- the season reset cadence;
- the submission command and channel;
- the Discord role names.

One conflict stays open: Bullseye's 15 October short says "six different
leaderboards", while the written announcement says eight. This page follows the
written announcement, so the count is likely but not proven on the 1v1 island.

## 2. What this build implements

| Bullseye part | This build | Evidence |
|---|---|---|
| Season and lifetime | One season scope and one career scope on every board | API tests |
| 8 boards | Score, wins, eliminations and win streak, each as a season and a lifetime board | 4 site tabs × Season / Lifetime, API tests |
| Season Score board | `points`; our rule is 3 per win and 1 per draw | Tested; the formula is ours |
| Player card | Web SVG card and `/player` page with the confirmed fields | Tested; viewed |
| Verified card | Pending upload, staff review, verified badge, share card | Tested end-to-end |
| Recent match | Last match on the card and player page | Tested |
| Discord updates | Optional webhook on verification | Built; not exercised without a webhook |
| Discord roles, `/stats`, `/leaderboard` | Optional gateway bot: `/stats`, `/leaderboard`, `/claim` and a role grant on a verified card | Payload tests with a fake REST client; no live token |
| Automatic island push | Not possible with the current UEFN tools | Documented gap |

Only Season Score is confirmed on the current 1v1 board. The other seven names
and the score formula are a best-fit design. Do not put "exact Bullseye parity"
on the site or in store copy while those items are open.

### 2.1 Board rules

The eight boards are four stat families in two scopes:

| Season | Lifetime |
|---|---|
| Season Score | Lifetime Score |
| Season Wins | Lifetime Wins |
| Season Eliminations | Lifetime Eliminations |
| Season Win Streak | Lifetime Win Streak |

The site has one tab per family and a **Season / Lifetime** switch, so it shows
exactly those eight.

- `points`: 3 for a win, 1 for a draw, 0 for a loss. **This is our rule, not a
  copy.** The real season board shows four- and five-figure scores (16,000 and
  7,044 in the announcement image), so 3/1/0 will not reproduce Bullseye's
  numbers.
- `wins`: first-to-5 wins; a cap win (for example 4-3 at 180 s) also counts.
- `eliminations`: all eliminations in a submitted result.
- `best_streak`: longest run of wins. Bullseye calls the board "Win Streak"; no
  source says whether it ranks the best or the current run, so this build ranks
  the best run.

Season ties fall back to points, wins, then player key.

The extra board ids (`kd`, `mvp`, `time_played`, `fastest_win`) and the legacy
ids (`losses`, `draws`, `matches`) stay in the API for the card, the Discord
fields and older clients. They are not one of the eight.

### 2.2 Card rules

| Field | Rule |
|---|---|
| Score | Season points or lifetime points |
| Wins / losses / win rate | Win rate is wins divided by all matches, including draws |
| Elims / deaths / K/D | Sums; K/D is elims divided by deaths |
| Best / current streak | Consecutive wins |
| MVP | Dominant wins, opponent 0-1 |
| Win assists | Always 0 in 1v1; the field is kept because the original card shows it |
| Playstreak | Consecutive UTC days with at least one verified match |
| Time played | Sum of match durations |
| Placement | Rank by season points, wins, then key |

## 3. The modern upload

The upload path is a web form, not a Discord screenshot:

```text
/submit -> screenshot + handles + score
        -> pending submission (private screenshot)
        -> staff review at /admin
        -> verified: stats update, SVG card and player page
        -> rejected: no stats
```

- The screenshot is required. It is stored in SQLite and served only to staff.
  PNG, JPEG and WebP are accepted up to 2 MB.
- A public upload is limited to 5 per IP per minute by default; the general
  write limit is 60 per minute.
- Both handles map to stable opaque `web:` keys, so a player keeps one card
  across submissions. There is no login; the screenshot review is the trust
  step.
- `/result?id=...` shows pending, verified or rejected.
- `/player?key=...` shows the card, stats, season history and the SVG download.
- `/api/players/:key/card.svg` returns the 1200x630 share card.
- `DISCORD_WEBHOOK_URL` posts a verified card to a channel. It does not answer
  commands.
- The optional Discord bot answers `/stats` and `/leaderboard` from the same
  database. `/claim` links a Discord user to a card; staff verification then
  grants the role. It runs only when the bot environment variables are set, and
  the web upload stays the main path.

## 4. Run it

```bash
export API_KEY="replace-with-a-long-random-secret"
export DATABASE_PATH="./server/data/leaderboard.sqlite"
bun run server/src/server.ts
```

Open <http://127.0.0.1:8787>. Upload at `/submit`, review at `/admin`, open a
card at `/player`. The seed Season 1 is created on first start.

Optional:

```bash
export SUBMISSION_LIMIT_PER_MINUTE=5
export DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..."
export DISCORD_BOT_TOKEN="..."
export DISCORD_APPLICATION_ID="..."
export DISCORD_GUILD_ID="..."
export DISCORD_ROLE_ID="..."
```

## 5. Honest limits

- The island cannot call this service. A result is submitted after the match.
- There is no player login and no anti-cheat. Staff review the screenshot.
- The bot code and payloads are tested, but no live Discord token, guild or
  role ran here. The role grant needs **Manage Roles** above the granted role.
  `/claim` uses the submission id from the public result link, so keep that link
  private until the card is claimed.
- The service runs on a temporary HTTPS tunnel from this PC, with a local
  database and a daily backup. It has no durable host and no uptime promise.
- The score formula, the board names beyond Season Score as printed on the 1v1
  island, and the 8-vs-6 count remain unconfirmed.

## 6. Sources

- Announcement, 15 October 2026, 1v1 channel, with the image that prints
  "SEASON SCORE LEADERBOARD" and "LIFETIME ELIMINATIONS":
  https://communities.epicgames.com/thread/new-leaderboards/vetH
- Same announcement on X:
  https://x.com/BullseyeFNC/status/2110803222063411672
- Walkthrough clip that names Season Score, Season Eliminations, Lifetime Wins
  and Lifetime Win Streak (the Piece Control map uses the same board system):
  https://www.snapchat.com/@bullseyefnc/spotlight/W7_EDlXWTBiXAEEniNoMPwAAYbGxjdHN3c3l0AaFvkWNeAaFvkTkoAAAAAA
- Bullseye short on the release, which says "six different leaderboards" and
  shows the card-submission flow:
  https://www.youtube.com/shorts/uA34dyHHmlM
- Winter tournament rules, **not** the season formula: 2 points per
  elimination and 10 per win, plus 100 bonus score at 100 points:
  https://communities.epicgames.com/thread/piece-control-2v2-winter-tournament/n8lF
