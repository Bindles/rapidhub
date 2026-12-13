# Endless 1v1 ZB — companion ranked service

A standalone Bun + SQLite service for **season and lifetime ranked cards**. It
has 8 boards, verified web result uploads, player cards and a staff review
queue. It is not a live feed from the UEFN island: Verse has no public HTTP path
for independent creators, so the island cannot push a result automatically.

The island stays authoritative for gameplay. A player uploads a screenshot at
`/submit`, staff approve it at `/admin`, and the verified result updates the
boards. A moderator or an approved future integration can still post a match
directly with `POST /api/matches`.

The exact Bullseye eight-board names and score formula are unpublished. This
service uses the best-fit 8 in [../docs/ranking.md](../docs/ranking.md), and
labels them as a design choice, not verified parity.

## Stack

- Bun 1.2 or newer.
- `bun:sqlite` (built into Bun). No external packages.
- Plain HTML, CSS and JavaScript. No framework, fonts or CDNs.

## Run

```bash
export API_KEY="replace-with-a-long-random-secret"
export PORT=8787
export DATABASE_PATH="./server/data/leaderboard.sqlite"
bun run server/src/server.ts
```

Then open <http://127.0.0.1:8787>.

| Page | What it does |
|---|---|
| `/` | 8 boards with a Season / Lifetime switch and player links |
| `/submit` | Public screenshot upload; no login |
| `/result?id=...` | Pending, verified or rejected upload |
| `/player?key=...` | Verified card, card stats, season history and SVG download |
| `/admin` | Staff match entry and the pending-upload review queue |

The admin page keeps the API key in `sessionStorage` for that tab only. It never
puts the key in the URL. The review queue loads screenshots with the key header,
not a public URL.

### Environment

| Variable | Required | Default | Notes |
|---|---|---|---|
| `API_KEY` | Yes | — | At least 16 characters. Sent as `x-api-key` on staff writes. |
| `PORT` | No | `8787` | 1-65535. |
| `HOST` | No | `127.0.0.1` | Use `0.0.0.0` only behind a trusted proxy. |
| `DATABASE_PATH` | No | `server/data/leaderboard.sqlite` | The directory is created automatically. |
| `RATE_LIMIT_POST_PER_MINUTE` | No | `60` | All write requests per IP per minute; 1 or more. |
| `SUBMISSION_LIMIT_PER_MINUTE` | No | `5` | Public screenshot uploads per IP per minute; 1 or more. |
| `DISCORD_WEBHOOK_URL` | No | off | Discord webhook URL for a verified-card post. Must be `https://discord.com/api/webhooks/...` or `discordapp.com`. This does not grant roles. |
| `TRUST_PROXY` | No | off | Set to `1` only behind one trusted proxy that appends `x-forwarded-for`. |

The default bind is local-only. For a public deployment, put the service behind
TLS (Caddy, nginx or the host's proxy) and set `HOST=0.0.0.0` only on that
private network.

## Test

```bash
bun test server
```

The 43 tests use an in-memory database and a random local port. They cover
health, auth, score validation, season and career updates, duplicate match IDs,
leaderboard ordering, season rollover, player lookup, the public pages, the
per-IP write limit, lifetime boards, the new card stats, SVG cards, public
submissions, screenshot validation, staff verification/rejection, the review
queue and the separate upload limit.

## Boards

`GET /api/leaderboard?scope=season|career&season=1&board=points&limit=50`

- `scope`: `season` (default) or `career`.
- `season`: default active season; ignored for `career`.
- `limit`: 1-100, default 50.
- The 8 site boards: `points`, `wins`, `eliminations`, `kd`, `best_streak`,
  `mvp`, `time_played`, `fastest_win`.
- Legacy boards remain accepted: `losses`, `draws`, `matches`.

Rules:

- Win 3 points, draw 1, loss 0.
- `kd` is eliminations / deaths. Zero deaths keeps the raw elimination count.
- `mvp` is a win with the opponent on 0 or 1 points.
- `time_played` sums match durations.
- `fastest_win` is ascending and excludes players with no timed win. Only a
  first-to-5 win sets a time; a cap win does not.
- Ties fall back to points, wins, then `playerKey`.

Response:

```json
{
  "scope": "season",
  "season": { "id": 1, "name": "Season 1" },
  "board": "points",
  "limit": 50,
  "updatedAt": "2026-12-13T12:00:00.000Z",
  "rows": [
    {
      "rank": 1,
      "playerKey": "web:b7a8ada873623432",
      "handle": "Web Alpha",
      "points": 12,
      "wins": 4,
      "losses": 1,
      "draws": 0,
      "matches": 5,
      "eliminations": 24,
      "deaths": 9,
      "kd": 2.67,
      "winRate": 80,
      "bestStreak": 2,
      "currentStreak": 2,
      "mvp": 3,
      "winAssists": 0,
      "playStreak": 4,
      "timePlayedSeconds": 530,
      "fastestWinSeconds": 60
    }
  ]
}
```

## Player card

`GET /api/players/:key` returns:

- `player`: key, handle, timestamps.
- `season`: active season, or `null`.
- `placement`: active-season placement, or `null`.
- `career`: lifetime stats.
- `seasons`: one row per season, each with `placement`.
- `recentMatch`: last match with score, opponent, course and result, or `null`.

Stats include the card fields: `points`, `wins`, `losses`, `draws`, `matches`,
`eliminations`, `deaths`, `kd`, `winRate`, `bestStreak`, `currentStreak`,
`mvp`, `winAssists`, `playStreak`, `timePlayedSeconds`, `fastestWinSeconds`.

`GET /api/players/:key/card.svg` returns the 1200x630 share card. It has no
external fonts or images and escapes the handle.

## Public web submission

### `POST /api/submissions`

No API key. Limited to `SUBMISSION_LIMIT_PER_MINUTE` per IP per minute, and the
general write limit. The body is JSON and can be up to 4 MB because it contains
a base64 screenshot.

```json
{
  "season": 1,
  "playerHandle": "Web Alpha",
  "opponentHandle": "Web Beta",
  "playerScore": 5,
  "opponentScore": 2,
  "durationSeconds": 90,
  "course": "Rapid Classic",
  "note": "optional, 200 chars",
  "screenshot": "data:image/png;base64,..."
}
```

Validation:

- Handles are 2-32 characters and must differ.
- Scores are 0-5. `5-5` is rejected. A result below 5 needs the 180 s cap.
- The screenshot must be PNG, JPEG or WebP, match its magic bytes and be no
  larger than 2 MB.
- A submission is `pending` and does not change any stats.

The response is `201` with `submission`. It does not return the screenshot.

### `GET /api/submissions/:id`

Public status. When verified, the response also includes the player card data:

```json
{
  "submission": {
    "id": "83ceb5bc46e9",
    "status": "pending",
    "season": { "id": 1, "name": "Season 1" },
    "player": { "key": "web:...", "handle": "Web Alpha" },
    "opponent": { "key": "web:...", "handle": "Web Beta" },
    "playerScore": 5,
    "opponentScore": 2,
    "durationSeconds": 90,
    "course": "Rapid Classic",
    "submittedAt": "2026-12-13T12:00:00.000Z",
    "reviewedAt": null,
    "reviewerNote": null,
    "matchId": null,
    "hasScreenshot": true
  },
  "player": null
}
```

### `GET /api/submissions/:id/screenshot` (admin)

Returns the image bytes with the stored content type. The route needs
`x-api-key`. It is the only way to read the screenshot.

### `GET /api/submissions?status=pending` (admin)

Returns up to 100 submissions, pending first, plus counts by status.

### `POST /api/submissions/:id/verify` (admin)

Body: `{ "reviewerNote": "optional" }`.

Records the match with id `web-<submission id>`, updates season and career
stats, marks the submission `verified` and returns:

```json
{
  "submission": { "...": "verified row" },
  "match": { "...": "match response" },
  "player": { "...": "player card data" },
  "opponent": { "...": "player card data" }
}
```

A second verify returns `409 already_reviewed`. A duplicate match id is
rejected. If `DISCORD_WEBHOOK_URL` is set, the service posts the verified card
in the background; a webhook failure does not roll back the result.

### `POST /api/submissions/:id/reject` (admin)

Body: `{ "reviewerNote": "optional" }`. Marks the submission `rejected`; no
stats are recorded. A second decision returns `409`.

## Staff match entry

### `POST /api/matches` (admin)

```bash
curl -X POST http://127.0.0.1:8787/api/matches \
  -H "content-type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "matchId": "duel-2026-12-13-0001",
    "season": 1,
    "playerA": { "key": "opaque-a", "handle": "Alpha", "score": 5 },
    "playerB": { "key": "opaque-b", "handle": "Beta", "score": 3 },
    "durationSeconds": 120,
    "course": "Rapid Classic",
    "endedAt": "2026-12-13T12:00:00.000Z"
  }'
```

- Scores are integers 0-5; `5-5` is rejected.
- A score of 5 wins; the other may be 0-4.
- A result below 5 is valid only at the 180 s cap. At the cap the higher score
  wins, an exact tie is a draw. A cap win does not set a fastest win.
- Player keys must differ; `matchId` is unique and returns `409` on a duplicate.
- `playerKey` is opaque; `handle` is optional and public.
- The service updates season and career stats in one transaction and returns
  the match and the updated season points board.

## Seasons and removal

- `GET /api/seasons` returns seasons, active first, with match counts.
- `POST /api/seasons` (admin) creates one. `active: true` clears the old active
  flag.
- `DELETE /api/players/:key` (admin) removes the profile and both stat rows,
  tombstones the player's match sides, and replaces the handle on submissions.
  Match rows stay as an audit trail. A missing/wrong key returns `401`; an
  unknown player or second delete returns `404`.

## Data model

- `seasons`: one row per season, one active season.
- `players`: opaque key, optional public handle.
- `matches`: one row per submitted duel, unique `match_id`.
- `season_stats`: points, wins, losses, draws, matches, eliminations, deaths,
  MVP, time played, playstreak, best/current streak, fastest win.
- `career_stats`: the same totals across seasons.
- `submissions`: pending/verified/rejected web cards, with both keys, scores,
  course, note and review state.
- `submission_images`: screenshot MIME and bytes, one row per submission.

Existing databases are upgraded in place: the new card columns are added with
`ALTER TABLE` if missing, and the submission tables are created if absent.

## Rate limit

All writes share the per-IP bucket (`60/min` by default). Public submissions
have a second, stricter bucket (`5/min` by default). A request over a limit
returns `429` with `Retry-After` in seconds.

Reads are not limited. The check runs before the API key check, so a wrong key
uses one slot too. By default the server uses the socket address. Set
`TRUST_PROXY=1` only behind one trusted proxy that appends to
`x-forwarded-for`; the last entry is used. IPv6 clients group by /64, and
`::ffff:` IPv4 addresses use the IPv4 key. Buckets live in memory; a restart
clears them.

## Docker

Build from the `server/` folder and keep the database on a volume:

```bash
docker build -t endless-zb server
docker run --rm -p 8787:8787 -v zb-data:/data \
  -e API_KEY="replace-with-a-long-random-secret" endless-zb
```

Open <http://127.0.0.1:8787>. The image listens on `0.0.0.0`, so put it behind
TLS.

## Deploy notes

- Use a persistent volume for `DATABASE_PATH`. SQLite is a single file plus WAL.
- Run one writer instance. Do not put multiple app instances on the same file.
- Back up the database file and its `-wal` file together, or use
  `sqlite3 .backup`.
- Set a long random `API_KEY`; rotate it if it leaks.
- Terminate TLS at the proxy. Do not expose the API key in client-side code.
- Keep a proxy rate limit as a second layer.
- The service is tested locally, not hosted. A public URL, a domain and a
  backup plan are still deployment tasks.

## Security and honesty

- This is a **submission service**, not an anti-cheat system. Staff review the
  screenshot; a caller with the API key can still submit any valid score.
- Handles are public. Do not put private information in them. The pages use
  `textContent`, so handles are not treated as HTML.
- There is no player login and no proof-of-play.
- The island cannot call this service automatically. Do not describe the site
  as live island data.
- Discord roles and slash commands are **not built**. They need a bot token,
  guild, role IDs and a command registration; the optional webhook only posts a
  verified card.
- The exact Bullseye board names and score formula are unconfirmed. See
  [../docs/ranking.md](../docs/ranking.md).
