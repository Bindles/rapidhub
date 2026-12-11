# Endless 1v1 ZB — companion leaderboard service

A small standalone backend for season standings. It accepts **submitted** match
results and ranks them. It is not a live feed from the UEFN island: Verse has no
public HTTP path for independent creators, so the island cannot push to this
service automatically.

The island stays authoritative for gameplay. A moderator, Discord bot, or an
approved future integration sends a finished match to `POST /api/matches`.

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

### Match entry page

Open <http://127.0.0.1:8787/admin>. Paste the API key, pick the season, fill in the
duel and submit. The key is kept in that browser tab only, and is never put in the
URL. The page shows the saved result and the updated points board.

| Variable | Required | Default | Notes |
|---|---|---|---|
| `API_KEY` | Yes | — | At least 16 characters. Sent as `x-api-key` on writes. |
| `PORT` | No | `8787` | 1-65535. |
| `HOST` | No | `127.0.0.1` | Use `0.0.0.0` only behind a trusted proxy. |
| `DATABASE_PATH` | No | `server/data/leaderboard.sqlite` | The directory is created automatically. |
| `RATE_LIMIT_POST_PER_MINUTE` | No | `60` | Write requests allowed per IP per minute; 1 or more. |
| `TRUST_PROXY` | No | off | Set to `1` only behind one trusted proxy that appends `x-forwarded-for`. |

The default bind is local-only. For a public deployment, put the service behind
TLS (Caddy, nginx, or the host's proxy) and set `HOST=0.0.0.0` only on that
private network.

## Rate limit

`POST /api/seasons`, `POST /api/matches` and `DELETE /api/players/:key` are
limited per IP address. The default is 60 write requests per minute. A request over the limit returns `429`
with `Retry-After` set to the wait in seconds:

```json
{
  "error": {
    "code": "rate_limited",
    "message": "Too many write requests from this address. Try again in 30 seconds."
  }
}
```

Reads are not limited. The check runs before the API key check, so a wrong key
uses one slot too. By default the server uses the socket address. Set
`TRUST_PROXY=1` only behind one trusted proxy that appends to
`x-forwarded-for`; the last entry is used, so a client cannot pick its own key.
IPv6 clients are grouped by /64, and `::ffff:` IPv4 addresses use the IPv4 key.
Buckets live in memory: a restart clears them, and each process counts on its
own. A fixed window allows up to twice the limit across a window boundary.

## Test

```bash
bun test server
```

The tests use an in-memory database and a random local port. They cover health,
auth, score validation, season and career updates, duplicate match IDs,
leaderboard ordering, season rollover, player lookup, the page, and the per-IP
write limit (a burst gets `429` while normal writes pass, the window resets,
IPv6 uses /64, and proxy mode reads the last hop).

## API

All write routes need `x-api-key` and are rate limited per IP. Reads are public.

### `GET /api/health`

```json
{
  "ok": true,
  "service": "endless-1v1-zb-backend",
  "version": "1.0.0",
  "time": "2026-12-09T12:00:00.000Z"
}
```

### `GET /api/seasons`

Returns seasons, newest active first. Each row has `id`, `name`, `active`,
`startsAt`, `endsAt`, `createdAt` and `matchCount`.

### `POST /api/seasons` (admin)

Creates a season. Set `active: true` to make it the current season and clear the
old active flag. `id` is optional; the next integer is used when omitted.

```bash
curl -X POST http://127.0.0.1:8787/api/seasons \
  -H "content-type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"name":"Season 2","active":true}'
```

### `GET /api/leaderboard`

```text
/api/leaderboard?season=1&board=points&limit=50
```

- `season` defaults to the active season.
- `board` defaults to `points`.
- `limit` is 1-100, default 50.
- Boards: `points`, `wins`, `losses`, `draws`, `eliminations`,
  `best_streak`, `fastest_win`, `matches`.
- `fastest_win` is ascending and excludes players with no timed win. Only a
  first-to-5 win sets a time; a win at the 180 s cap does not. Every other board
  is descending.
- Ties fall back to points, wins, then `playerKey`.

Response:

```json
{
  "season": { "id": 1, "name": "Season 1" },
  "board": "points",
  "limit": 50,
  "updatedAt": "2026-12-09T12:00:00.000Z",
  "rows": [
    {
      "rank": 1,
      "playerKey": "opaque-player-1",
      "handle": "Alpha",
      "points": 9,
      "wins": 3,
      "losses": 1,
      "draws": 0,
      "matches": 4,
      "eliminations": 17,
      "deaths": 10,
      "kd": 1.7,
      "bestStreak": 2,
      "fastestWinSeconds": 60
    }
  ]
}
```

### `POST /api/matches` (admin)

```bash
curl -X POST http://127.0.0.1:8787/api/matches \
  -H "content-type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{
    "matchId": "duel-2026-12-09-0001",
    "season": 1,
    "playerA": { "key": "opaque-a", "handle": "Alpha", "score": 5 },
    "playerB": { "key": "opaque-b", "handle": "Beta", "score": 3 },
    "durationSeconds": 120,
    "course": "Rapid Classic",
    "endedAt": "2026-12-09T12:00:00.000Z"
  }'
```

Validation:

- Scores are integers from 0 to 5.
- `5-5` is rejected.
- A score of 5 wins; the other score may be 0-4.
- A result below 5 is only valid at the 180-second cap. At the cap, the higher
  score wins and an exact tie is a draw. This supports the island's 3:00 cap.
  A cap win counts as a win but does not set a fastest win.
- The two player keys must differ.
- `matchId` is unique; a duplicate returns `409`.
- `playerKey` is opaque to this service. `handle` is optional and public; it is
  for the site only.
- `endedAt` must be a valid date. It is stored as ISO 8601.

A win is 3 points, a draw is 1, a loss is 0. The service updates season stats
and career stats in one transaction. It returns the created match and the
updated points leaderboard:

```json
{
  "match": {
    "matchId": "duel-2026-12-09-0001",
    "season": 1,
    "result": "a",
    "winnerKey": "opaque-a",
    "scoreA": 5,
    "scoreB": 3,
    "course": "Rapid Classic",
    "durationSeconds": 120,
    "endedAt": "2026-12-09T12:00:00.000Z"
  },
  "leaderboard": {
    "season": { "id": 1, "name": "Season 1" },
    "board": "points",
    "limit": 100,
    "updatedAt": "2026-12-09T12:00:01.000Z",
    "rows": []
  }
}
```

### `GET /api/players/:key`

Returns the player, career totals, and one row per season. `key` is the opaque
`playerKey`.

### `DELETE /api/players/:key` (admin)

Removes a player on request. The route needs `x-api-key` and counts against the
per-IP write limit.

```bash
curl -X DELETE http://127.0.0.1:8787/api/players/opaque-a \
  -H "x-api-key: $API_KEY"
```

```json
{
  "removed": {
    "matches": 4,
    "seasonStats": 2,
    "careerStats": 1,
    "players": 1
  }
}
```

The route runs in one transaction. It deletes the player row and both stat rows.
Match rows stay as the audit trail, but the player's key and handle are replaced
with an opaque tombstone on both match sides and on the winner field. The other
player's rows, stats and match side are not changed. A missing or wrong key
returns `401`; an unknown player or a second delete returns `404`.

Deletion is permanent in the live database. It is not a ban: a later
`POST /api/matches` with the same player key creates a new profile and stats,
while the old match rows stay tombstoned. A restore from backup brings the data
back. Backups and WAL files can keep the old rows until they expire, so a
removal request may also need a backup-purge step. See [`../docs/hosting.md`](../docs/hosting.md).

## Data model

- `seasons`: one row per season, one active season.
- `players`: opaque key, optional public handle.
- `matches`: one row per submitted duel, unique `match_id`.
- `season_stats`: per season, per player. Points, wins, losses, draws, matches,
  eliminations, deaths, best streak and fastest win.
- `career_stats`: lifetime totals across seasons.

`matches` is the audit trail. If a result is wrong, delete the match and rebuild
the two players' stats in a maintenance task. The only player-data removal route
is `DELETE /api/players/:key`; it removes the profile and stat rows and replaces
the player's match references with an opaque tombstone. It does not delete the
match row.

## Docker

Build from the `server/` folder and keep the database on a volume:

```bash
docker build -t endless-zb server
docker run --rm -p 8787:8787 -v zb-data:/data \
  -e API_KEY="replace-with-a-long-random-secret" endless-zb
```

Open <http://127.0.0.1:8787>. The image listens on `0.0.0.0`, so put it behind TLS.

## Deploy notes

- Use a persistent volume for `DATABASE_PATH`. SQLite is a single file plus WAL.
- Run one writer instance. SQLite is enough for a community leaderboard; do not
  put multiple app instances on the same file.
- Back up the database file and its `-wal` file together, or use `sqlite3 .backup`.
- Set a long random `API_KEY`; rotate it if it leaks.
- Terminate TLS at the proxy. Do not expose the API key in client-side code.
- The service rate limits write routes per IP (default 60/min). Keep a proxy
  limit too, as a second layer.
- For a larger service, move to Postgres. The API shape can stay the same.

## Security and honesty

- This is a **submission service**, not an anti-cheat system. A caller with the
  API key can submit any valid score. Use it from a trusted moderator or bot.
- Player removal deletes the profile and stats and tombstones the match sides.
  It does not purge backups or logs. A restore can bring removed data back.
- Handles are public. Do not put private information in them. The page uses
  `textContent`, so handles are not treated as HTML.
- There is no player login and no proof-of-play in this version.
- The island cannot call this service automatically. Do not describe the site
  as live island data.
