# Hosting runbook — companion leaderboard

The service is a single Bun process with one SQLite file. It is a submission
service, not a live island feed. Keep that wording on the site.

Two ways to run it:

| Way | State | What it gives you |
|---|---|---|
| This PC plus a Cloudflare quick tunnel | **running** | A public HTTPS URL and no account. No uptime promise; the URL changes when the tunnel restarts. |
| Fly.io with `server/fly.toml` | **configured, not deployed** | A durable URL, a persistent volume and the same daily backup. Needs a Fly account. |

The static site in `site/` is a separate deploy. GitHub Pages is not available
for this private repository on the current plan, so the site is published on
Freebuff Sites: <https://endless-1v1-zb-py4qoc.freebuff.site>. See
[`deploy/sites/README.md`](../deploy/sites/README.md).

The rest of this page is the generic runbook, the Fly steps and the backup
rules.

## 1. Host shape

| Item | Requirement |
|---|---|
| Compute | One small Linux host or container service |
| Runtime | Bun 1.2 or newer, or the `server/Dockerfile` image |
| Disk | A persistent volume mounted at `/data` |
| Writer | **One** app process. Do not run replicas on the same SQLite file. |
| TLS | A reverse proxy that terminates HTTPS and forwards to the app |
| Public ports | 443 only. Keep the app port private. |
| Health | `GET /api/health` must return `200` and `"ok": true` |
| Backups | A second disk or object store outside the host |

SQLite is enough for a community board. Move to Postgres if you need more than
one writer or many writes per second.

## 2. Build the image

Build from the `server/` folder, not the repository root:

```bash
docker build -t endless-zb:1 server
```

The image:

- listens on `0.0.0.0:8787`;
- stores the database at `/data/leaderboard.sqlite`, including 2 MB-max result screenshots;
- declares `/data` as a volume;
- expects `API_KEY` at run time.

Do not bake the database or the API key into the image.

## 3. Run it

```bash
docker volume create zb-data
docker run -d --name zb-backend \
  --restart unless-stopped \
  -p 127.0.0.1:8787:8787 \
  -v zb-data:/data \
  -e API_KEY="replace-with-a-long-random-secret" \
  endless-zb:1
```

The `127.0.0.1:` prefix is deliberate: the app is reachable only by a proxy on
the same host. If the proxy runs in another container on a private network, bind
to that private address instead of `0.0.0.0`, or put a firewall in front.

| Variable | Value on the host |
|---|---|
| `API_KEY` | At least 16 characters; use a secret, not the example |
| `PORT` | `8787` |
| `HOST` | `127.0.0.1` for a same-host proxy; the image default is `0.0.0.0` |
| `DATABASE_PATH` | `/data/leaderboard.sqlite` |
| `RATE_LIMIT_POST_PER_MINUTE` | `60` unless you have a reason to change it |
| `SUBMISSION_LIMIT_PER_MINUTE` | `5` unless the community needs more; public uploads are expensive |
| `DISCORD_WEBHOOK_URL` | Optional; only a verified-card post, not commands |
| `DISCORD_BOT_TOKEN`, `DISCORD_APPLICATION_ID` | Optional; set both to turn the bot on |
| `DISCORD_GUILD_ID` | Optional; guild commands and the role grant |
| `DISCORD_ROLE_ID` | Optional; needs the guild id |
| `TRUST_PROXY` | `1` only when exactly one trusted proxy appends `x-forwarded-for` |

The bot opens an outbound gateway connection, so it needs no inbound port and no
proxy change. Without the bot variables it stays off and the site still works.
For the role grant, give the bot **Manage Roles** and keep its own role above
`DISCORD_ROLE_ID`.

With Docker, set `HOST=0.0.0.0` inside the container and publish only to
`127.0.0.1` on the host, as above. That keeps the app off the public interface
while the proxy can reach it.

## 4. TLS at the proxy

Terminate TLS at Caddy, nginx or the host's managed proxy. Forward to
`127.0.0.1:8787`.

A minimal Caddy site:

```text
leaderboard.example.com {
  reverse_proxy 127.0.0.1:8787
}
```

Rules:

- Do not expose port 8787 to the internet.
- Do not put the API key in client-side code or a URL.
- Set `TRUST_PROXY=1` only if the proxy appends the real client to
  `x-forwarded-for`. The app trusts the last hop only. With it off, every
  client shares the proxy address and one rate-limit bucket.
- Keep a proxy-level request limit as a second layer. The app already limits
  writes per IP and public uploads separately.
- Allow a 4 MB request body for `/api/submissions`; the JSON carries a base64
  screenshot. Keep a proxy body cap too. The app rejects a screenshot over 2 MB.
- `/submit` is public. `/admin`, `/api/submissions` and screenshot routes need
  the API key; do not put the key in a URL or a static build.

## 5. Health check

```bash
curl -fsS https://leaderboard.example.com/api/health
```

Expected:

```json
{"ok":true,"service":"endless-1v1-zb-backend","version":"1.2.0","time":"...","backup":{"ok":true,"lastBackupAt":"...","lastBackupBytes":147456,"lastError":null,"keep":14,"intervalHours":24}}
```

Point the host's health check at this path. A `500`, a timeout or a missing
`"ok": true` is a failed check. The route reads a table, so a closed or missing
database fails it.

The response also carries `backup`. When the newest copy is older than two
intervals, `ok` is `false`, `backup.ok` is `false` and the route answers `503`.
A broken backup shows up as an unhealthy host. `lastError` is a short code such
as `backup_failed`, never a path.

## 6. API key

Generate a key on a trusted machine:

```bash
openssl rand -hex 32
```

Store it in the host's secret store or environment file. Do not commit it. Do
not reuse a key from another service.

Rotation:

1. Generate a new key.
2. Update the environment and restart the one app process.
3. Update every staff `/admin` user and any bot.
4. Confirm a write with the new key and a `401` with the old key.

The old key stops working at restart. There is one key, not a key list.

## 7. Backup

The database is one SQLite file plus `-wal` and `-shm` files. Back up all three
together, or use SQLite's online backup.

### Built in — the service copies itself once a day

With `BACKUP_DIR` set (the default is a `backups` folder next to the database),
the service writes one copy at startup when the newest copy is older than
`BACKUP_INTERVAL_HOURS` (default 24), reads the copy back with
`PRAGMA integrity_check`, then deletes all but the newest `BACKUP_KEEP` copies
(default 14). `VACUUM INTO` takes the snapshot inside SQLite, so a write in the
WAL cannot be split across files, and the server keeps serving.

| Variable | Default | Meaning |
|---|---|---|
| `BACKUP_DIR` | `<database folder>/backups` | Where the copies go. `off` disables the loop. |
| `BACKUP_KEEP` | `14` | Files to keep, newest first. Minimum 1. |
| `BACKUP_INTERVAL_HOURS` | `24` | Hours between copies. |

`GET /api/health` answers with `"backup":{"ok":true,"lastBackupAt":"..."}` and
never the host path. A copy that fails the check is deleted and the error is
logged; the older copies stay. `lastError` is the code `backup_failed`.

Two intervals without a copy makes the health route answer `503`, so a full
disk or a bad folder cannot pass unnoticed.

The file name is `leaderboard-<ISO time>.sqlite`. In the image that folder is
`/data/backups`.

Make one on demand:

```bash
cd server
DATABASE_PATH=/data/leaderboard.sqlite BACKUP_DIR=/data/backups bun src/backup.ts
```

It prints the path, the size and the row counts it read back.

A copy on the same volume dies with the volume. Take the newest file off the
host by hand:

```bash
fly ssh sftp get /data/backups/leaderboard-2026-12-13T06-28-44-787Z.sqlite ./copy.sqlite
```

The scheduled workflow `.github/workflows/backup-offsite.yml` does the same and
keeps the file as a build artifact for 90 days. It needs `FLY_API_TOKEN` and one
manual run to confirm the file name.

Keep at least 7 daily, 4 weekly and 12 monthly copies outside the host, or a
policy your group can defend. An unread backup is not a backup.

### Fallback A — online backup with `sqlite3`

Run this only where the `sqlite3` CLI is available. The Bun slim image may not
include it, so use a separate tools image or the host. Mount the database volume
at `/data` and a backup directory at `/backups` for this command.

```bash
mkdir -p /backups
sqlite3 /data/leaderboard.sqlite \
  ".backup '/backups/leaderboard-$(date -u +%Y%m%dT%H%M%SZ).sqlite'"
```

Check the copy:

```bash
sqlite3 /backups/leaderboard-20261209T120000Z.sqlite "PRAGMA integrity_check;"
```

It must print `ok`.

### Fallback B — stop, copy the three files, start

Use this only when the built-in loop and `sqlite3` are both unavailable. It
causes a short write outage.

```bash
docker stop zb-backend
docker run --rm -v zb-data:/data -v /backups:/backups alpine:3 \
  sh -c 'set -e; cp /data/leaderboard.sqlite /backups/; for f in /data/leaderboard.sqlite-wal /data/leaderboard.sqlite-shm; do if [ -f "$f" ]; then cp "$f" /backups/; fi; done'
docker start zb-backend
```

Do not copy only the main file while the writer is running. Recent writes may
live in the WAL.

### Retention

- Run a daily backup.
- Keep at least 7 daily, 4 weekly and 12 monthly copies, or a policy your group
  can defend.
- Keep backups outside the host.
- Test a restore on a schedule. An unread backup is not a backup.

### Removal requests and backups

`DELETE /api/players/:key` removes the live profile and stats, tombstones the
player's match sides and replaces the handle on submissions. It does not delete
the submitted screenshot bytes, and it is not a ban: a later `POST /api/matches`
with the same player key creates a new profile and stats. It does not purge
backups, logs or the WAL. If a removal request must cover backups or the
screenshot, add a backup-purge step after the retention window, or restore,
delete and re-backup. Write that rule in the privacy note before launch.

## 8. Restore

1. Stop the writer.
2. Keep the broken database for inspection. Do not overwrite it in place.
3. Put the chosen backup at `DATABASE_PATH`.
4. Remove stale `-wal` and `-shm` files next to the restored file.
5. Start one writer.
6. Check `/api/health`, then a read route, then a write on a staging copy.

With a Docker volume:

```bash
docker stop zb-backend
docker run --rm -v zb-data:/data -v /backups:/backups alpine:3 \
  sh -c 'cp /data/leaderboard.sqlite /data/leaderboard.sqlite.broken && \
         rm -f /data/leaderboard.sqlite-wal /data/leaderboard.sqlite-shm && \
         cp /backups/leaderboard-20261209T120000Z.sqlite /data/leaderboard.sqlite'
docker start zb-backend
```

Then:

```bash
curl -fsS https://leaderboard.example.com/api/health
curl -fsS "https://leaderboard.example.com/api/leaderboard?season=1&board=points&limit=5"
```

Do not run the restore and a second writer at the same time.

## 9. Smoke check

Reads only, safe on production:

```bash
set -e
BASE=https://leaderboard.example.com
curl -fsS "$BASE/api/health" | grep -q '"ok":true'
curl -fsS "$BASE/api/seasons" >/dev/null
curl -fsS "$BASE/api/leaderboard?season=1&board=points&limit=5" >/dev/null
curl -fsS "$BASE/" >/dev/null
echo "smoke OK"
```

For a write smoke, use a staging database, not production:

```bash
curl -fsS -X POST "$BASE/api/matches" \
  -H "content-type: application/json" \
  -H "x-api-key: $API_KEY" \
  -d '{"matchId":"smoke-1","season":1,"playerA":{"key":"smoke-a","score":5},"playerB":{"key":"smoke-b","score":0},"durationSeconds":60,"course":"Rapid Classic"}'
```

If the write smoke is run on production, it creates a real match and two real
player rows. Do not use a real person's key for it.

## 10. Deploy on Fly.io

`server/fly.toml` is ready: one machine, a 10 GB volume at `/data`, HTTPS,
`TRUST_PROXY=1`, a 30 s health check on `/api/health` and backups in
`/data/backups`. Change `app` and `primary_region` first.

```bash
cd server
fly auth login
fly apps create endless-zb
fly volumes create zb_data --region fra --size 10 --app endless-zb
fly secrets set API_KEY="$(openssl rand -hex 32)" --app endless-zb
fly deploy
```

`fly deploy` builds `server/Dockerfile`, mounts `zb_data` at `/data` and serves
`https://<app>.fly.dev` with a managed certificate.

Size the volume for screenshots: the database holds up to 2 MB per kept result
image, and 14 copies multiply the live size. 10 GB covers roughly 1,000 kept
screenshots. Raise it with `fly volumes extend zb_data --size 20`.

Check it from outside:

```bash
curl -fsS https://endless-zb.fly.dev/api/health
```

Rules:

- Keep one machine. No `fly scale count 2`: two writers on one SQLite file
  corrupt the board.
- Never delete the volume to fix a deploy. It holds the only live copy.
- Set secrets with `fly secrets set`, never in `fly.toml`.
- To rotate the key, set it again: `fly secrets set API_KEY="$(openssl rand -hex 32)"`.

`.github/workflows/deploy-companion.yml` runs the same deploy from a button. Add
`FLY_API_TOKEN` as a repository secret first (`fly tokens create org`). It
refuses to run without the secret and checks `/api/health` after the release.

## 11. Go-live checklist

- [ ] One writer process, one persistent volume.
- [ ] `API_KEY` is long, random and stored outside the repo.
- [ ] TLS works; port 8787 is not public.
- [ ] `/api/health` passes from outside.
- [ ] `HOST` binds only where the proxy can reach it.
- [ ] `TRUST_PROXY` is correct for the proxy in use.
- [ ] `/api/health` shows `"backup":{"ok":true,...}`.
- [ ] A copy sits outside the host, not only in `/data/backups`.
- [ ] A restore was tested on a staging copy.
- [ ] The privacy note says deletion is permanent live but backups may retain
      the old data until they expire.
- [ ] The site says **submitted results**, not live island data.
