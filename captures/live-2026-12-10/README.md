# Live capture evidence — 10 December 2026

Play-in client: **Rand-oo** (`c1b093066a2f4856b387fa1b20cb5263`).

Session state at capture: **Connected**. The local install service at
`localhost:35783` was listening on `127.0.0.1` and `[::1]`; the new client log
has **0** `localhost:35783` connection errors. The client patch finished with
`NumFailedDownloads: 0` and `ErrorCode: OK`.

| File | Size | Camera / state |
|---|---:|---|
| [`court-01-live-1920.png`](court-01-live-1920.png) | 1920x1080 | Court 01 spawn A, `(-15312, 11591, 1200)`, yaw 36.7, pitch -5. Live game viewport with HUD. Spawn cover and a tree partly block the centre. |
| [`court-02-live-1920.png`](court-02-live-1920.png) | 1920x1080 | Court 02 spawn A, `(-6812, 11591, 1200)`, yaw 36.7, pitch -5. Live game viewport with HUD; Tilted Block street front and night lighting. |
| [`hub-warmup-hud-1920.png`](hub-warmup-hud-1920.png) | 1920x1080 | Hub north pad, `(0, 3500, 200)`, yaw 270, pitch -5. Live warmup view with HUD. |

All three are live `GameViewport` captures, not editor renders. The HUD is the
warmup HUD: title, score, record, season, career, board and rank. It has no
course line and no duel/result state.

Still open: live sign faces, countdown release, duel/result HUD, hub
board/training-range review, two-human tests, trailer and the full six-shot
Creator Portal set. The courts 03–10 live lighting views are in
[`../live-lighting-2026-12-10/`](../live-lighting-2026-12-10/README.md).
