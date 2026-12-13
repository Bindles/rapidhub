# Ranked cards and the eight boards

Status: **implemented in the companion service on 13 December 2026; tested,
not hosted.** This page is the ranked-system record. Research sources and the
unconfirmed original fields are in [`parity-research.md`](parity-research.md).

## 1. What Bullseye confirms

The public announcement and the official card confirm:

- **Season and lifetime** records.
- **8 in-game boards**, up from 2.
- A **Season Score Leaderboard** with player names, shown in Fortnite.
- A verified **player card**: "Card verified - stats updated" and "Recorded as
  [name] (kept from your earlier card)".
- Card fields: player, season, lifetime score, wins, losses, win rate,
  eliminations, deaths, K/D, best streak, current streak, MVP, win assists,
  playstreak, time played, recent match.
- Easier submissions, automatic Discord roles, instant Discord updates,
  `/stats` and `/leaderboard`.

The announcement image is the only source for the card layout. The exact names
of **seven of the eight boards**, the score formula, the submission command, the
role names and the season reset cadence are **not published**.

## 2. What this build implements

| Bullseye part | This build | Evidence |
|---|---|---|
| Season and lifetime | One season scope and one career scope on every board | API tests |
| 8 boards | Score, wins, eliminations, K/D, best streak, MVP, time played, fastest win | 8 site tabs, API tests |
| Season Score board | `points`, 3 per win and 1 per draw | Tested |
| Player card | Web SVG card and `/player` page with the confirmed fields | Tested; viewed |
| Verified card | Pending upload, staff review, verified badge, share card | Tested end-to-end |
| Recent match | Last match on the card and player page | Tested |
| Discord updates | Optional webhook on verification | Built; not exercised without a webhook |
| Discord roles, `/stats`, `/leaderboard` | Not built; these need a bot token, guild and role IDs | Documented gap |
| Automatic island push | Not possible with the current UEFN tools | Documented gap |

The exact seven board names and score formula above are a **best-fit design**,
not a verified copy. Do not put "exact Bullseye parity" on the site or in store
copy until an in-game check records the real board names and formula.

### 2.1 Board rules

- `points`: 3 for a win, 1 for a draw, 0 for a loss. This is the season score
  and the lifetime score.
- `wins`: first-to-5 wins; a cap win (for example 4-3 at 180 s) also counts.
- `eliminations`: all eliminations in a submitted result.
- `kd`: eliminations divided by deaths. Zero deaths keeps the raw elimination
  count, so a clean 5-0 is 5.00.
- `best_streak`: longest run of wins in the scope.
- `mvp`: wins where the opponent scored 0 or 1. In 1v1 there is no separate MVP
  vote, so this is a repeatable definition.
- `time_played`: the sum of submitted match durations.
- `fastest_win`: the fastest first-to-5 win. A cap win does not set a time.

Season ties fall back to points, wins, then player key. The eight boards are
shown with a **Season / Lifetime** switch. The legacy boards (`losses`, `draws`,
`matches`) remain in the API for compatibility but are not one of the eight
site tabs.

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
- `DISCORD_WEBHOOK_URL` posts a verified card to a channel. It cannot grant
  roles or answer slash commands.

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
```

## 5. Honest limits

- The island cannot call this service. A result is submitted after the match.
- There is no player login and no anti-cheat. Staff review the screenshot.
- Discord roles, `/stats` and `/leaderboard` need a Discord bot. The webhook
  only posts a card.
- The service is tested locally, not hosted at a public URL.
- The exact Bullseye eight board names, score formula and submission syntax
  remain unconfirmed.
