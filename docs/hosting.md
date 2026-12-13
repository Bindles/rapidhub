# Hosting runbook — companion leaderboard

This is a provider-agnostic runbook for one small host. It stops before the
deploy. It does not name a host, a registry or a domain, and it makes no claim
that a deployment exists.

The service is a single Bun process with one SQLite file. It is a submission
service, not a live island feed. Keep that wording on the site.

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
| `DISCORD_WEBHOOK_URL` | Optional; only a verified-card post, not roles or commands |
| `TRUST_PROXY` | `1` only when exactly one trusted proxy appends `x-forwarded-for` |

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
{"ok":true,"service":"endless-1v1-zb-backend","version":"1.1.0","time":"..."}
```

Point the host's health check at this path. A `500`, a timeout or a missing
`"ok": true` is a failed check. The route reads the database, so it catches a
missing or locked volume.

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

### Option A — online backup with `sqlite3`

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

### Option B — stop, copy the three files, start

This is the safe fallback when `sqlite3` is not available. It causes a short
write outage.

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

## 10. Go-live checklist

- [ ] One writer process, one persistent volume.
- [ ] `API_KEY` is long, random and stored outside the repo.
- [ ] TLS works; port 8787 is not public.
- [ ] `/api/health` passes from outside.
- [ ] `HOST` binds only where the proxy can reach it.
- [ ] `TRUST_PROXY` is correct for the proxy in use.
- [ ] Daily backup runs and an integrity check passes.
- [ ] A restore was tested on a staging copy.
- [ ] The privacy note says deletion is permanent live but backups may retain
      the old data until they expire.
- [ ] The site says **submitted results**, not live island data.
