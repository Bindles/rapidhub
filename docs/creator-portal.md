# Creator Portal field pack — Endless 1v1 ZB

Status: **preparation complete, 11 December 2026. Field pack and rating path are ready; portal entry, name check and rating label are external. Do not submit or publish.**

For an **Unlisted** test release, use [`publish-unlisted.md`](publish-unlisted.md).
That runbook uses the safe test copy. The launch copy in this pack stays gated
by the claim table in section 9.
Source of truth: [`shipping-spec.md`](shipping-spec.md). Copy source:
[`release-kit.md`](release-kit.md). Language source:
[`localization.md`](localization.md).

This pack is paste-ready for the **launch** submission, but most product
sentences are not usable yet. The game compiles, and a solo session booted the 10 December build on 10 December (P1 queued, 100% UPTIME at 59 s, no Verse errors). A
two-human duel, season persistence, 32-player scale, a live sign view and a
human art review are still open. The claim table in section 9 says which
sentences are usable now. **Do not paste a sentence marked No.**

## 1. Identity

| Field | Submission value | Note |
|---|---|---|
| Public title | **Endless 1v1 ZB** | Internal project name is RapidHub. Do not use RapidHub as the public title. |
| Tagline | **Zero queue. Zero build. All fight.** | Gated copy; see T-01. |
| Genre | Zero-build 1v1 / FFA practice hub | — |
| Session | 32 players, 10 courses, one live warmup | 32-player run not measured. |
| Platform | UEFN / Fortnite | — |
| Audience | Players who want constant 1v1 reps without a queue screen | — |
| Price | Free | No monetization. |

**Name availability is external.** `Endless 1v1 ZB` has not been checked in the
live Creator Portal. A public web check on 11 December 2026 found no other island
using the exact title; this is not the portal check. Confirm availability before
any public use. Do not use Bullseye's name, logo, map name, thumbnail, copy or
creator identity.

## 2. Safe-now text

This is the only copy that uses verified facts today. Use it for an internal
preview or a private build note, not for a public store listing.

> **Endless 1v1 ZB is a 1v1 practice island in development. It has 10 courses
> and a 4-target training range.**

Why it is safe: the live map has 10 course spawner pairs and 4 training target
actors (shipping spec §8). It makes no claim about the duel loop, player count,
loadout, HUD or persistence.

## 3. Launch short description

Use after every claim in section 9 for these sentences is **Yes**.

**English**

> Zero-queue zero-build 1v1. Fight the warmup until a private course opens.
> First to 5, then straight into the next duel.

**Polish**

> Zero kolejki, zero budowania, 1v1. Walcz w rozgrzewce, aż otworzy się
> prywatny tor. Do 5 eliminacji i od razu następny pojedynek.

Character count: EN 119, PL 132. Both fit a discovery card. The first two lines
are the hook; keep them if the portal truncates later text.

## 4. Launch long description

Use after every claim in section 9 for these sentences is **Yes**.

**English**

> **Endless 1v1 ZB is a zero-build 1v1 practice island with no queue screen.**
>
> Spawn into a live free-for-all warmup with a full loadout and instant
> respawns. The moment two players are free, the island opens one of 10 private
> courses and starts a first-to-5 duel. When it ends, you are straight back into
> the fight. The warmup is the waiting room, so every minute is practice.
>
> Call out the lobby from the central Challenge Board. No queue menu, no result
> screen, no two-player session cap. Just zero-build reps.
>
> **32 players. 10 courses. First to 5. No queue.**

**Polish**

> **Endless 1v1 ZB to wyspa do pojedynków 1v1 bez budowania, bez ekranu
> kolejki.**
>
> Wchodzisz do żywej rozgrzewki FFA z pełnym ekwipunkiem i natychmiastowym
> odrodzeniem. Gdy dwóch graczy jest wolnych, wyspa otwiera jeden z 10 prywatnych
> torów i zaczyna pojedynek do 5 eliminacji. Po końcu od razu wracasz do walki.
> Rozgrzewka jest poczekalnią, więc każda minuta to trening.
>
> Wywołaj przeciwnika z centralnej tablicy wyzwań. Bez menu kolejki, bez ekranu
> wyników, bez limitu dwóch graczy w sesji. Same powtórki 1v1 bez budowania.
>
> **32 graczy. 10 torów. Do 5. Zero kolejki.**

The English and Polish feature bullets in [`release-kit.md`](release-kit.md) §2
are part of this copy set. Map each bullet to a row: no queue screen and live
warmup (L-01, L-02, L-05, L-10), 10 private courses (N-01/L-03), first to 5
(L-09), 3-minute cap (L-12), instant re-pair (C-01), random course (C-02, L-10),
instant respawns (L-02), Challenge Board (L-06), season record (C-03), lifetime
record and eight boards (C-04), warmup reserve (C-10). Do not use a bullet until
its row is **Yes**.

Do not add a hosted URL, island code, Discord link, or leaderboard URL. The
companion backend runs on a temporary tunnel for staff only. The island cannot
push to it.

## 5. Tags and metadata

| Field | Submission value | Note |
|---|---|---|
| Primary tags | `1v1`, `Zero Build`, `PvP`, `Practice`, `Free For All` | Five tags. Confirm the live portal's exact tag spellings before saving. |
| Secondary tags | `Arena`, `Competitive`, `Shooter` | Three tags. |
| Input | Controller, keyboard/mouse, touch | Configured; each input path is not tested. |
| Players | 1–32 | 32-player run is not measured. |
| Language | **English** | Polish in-game text waits for the HUD localization check. |
| External links | **None** | Do not add the backend URL. It is a temporary tunnel, not a public service. |
| Monetization | **None** | No V-Bucks, passes, items or paid access. |
| Age rating | Portal/IARC rating assigned to cartoon PvP | Verify the live portal label. Do not self-assign a higher or lower label. |

**Language rule:** submit English. The site and the store copy are EN/PL, but
the island HUD is English until the UEFN localization table is loaded and a
Polish session is checked. Do not list Polish as a game language before
`F-12` passes. The Polish store copy is safe as text; it is not proof of an
in-game Polish HUD.

## 6. Content declarations

| Question | Declaration | Basis |
|---|---|---|
| Violence | Cartoon player-vs-player shooting and eliminations | Fortnite zero-build combat; no blood or gore assets added |
| Blood / gore | None added | No custom gore, dismemberment or mature art |
| Fear | None | No horror, jump scares or threat art added; standard Fortnite combat only |
| Sexuality | None | No sexual content or suggestive art added |
| Language | None | No custom strong language; standard Fortnite platform chat is not island text |
| Controlled substances | None | No drugs, alcohol or tobacco content added |
| Crude humor | None | No custom crude text, props or emotes added |
| Gambling | None | No loot boxes, wagers, casinos or paid random rewards |
| In-island transactions | None | No V-Bucks, passes, items or paid random rewards |
| External chat | None run by the island | Standard Fortnite platform chat/voice is not an island feature |
| User-generated content | None | No custom signs, builds, uploads or player text |
| Monetization | None | Free island, no purchases |
| Data collection | None added by the island | The companion backend is separate and manual; do not link it |
| Online interactions | Standard Fortnite matchmaking and platform voice | Not rated by the island; declare the platform's standard notice |

The age rating must cover cartoon PvP. Verify the current Creator Portal label
at submission; this pack does not assert a specific rating.

### Rating path

Use the Creator Portal's IARC questionnaire. Answer every category in the table,
including violence, fear, sexuality, language, controlled substances, crude
humor, gambling and in-island transactions. Do not choose a label by hand. The
rating is the label IARC assigns, including its online-interactions notice; it
may not be the lowest label. Record the returned label here before submission:
`__________`.

## 7. Five static image slots

All five files exist, have the required dimensions, and are under the 5 MB
rectangular limit. Sizes were read from the PNG headers and file bytes.

| Portal slot | Required size | File | Measured | Bytes | Status |
|---|---:|---|---:|---:|---|
| Landscape, art and logo | 1920 × 1080 | [`../assets/rapidhub-thumbnail.png`](../assets/rapidhub-thumbnail.png) | 1920 × 1080 | 697,275 | Viewed on white and black; badge-free after the 11 Dec 2026 regeneration; ready as art |
| Landscape, art only | 1920 × 1080 | [`../assets/rapidhub-landscape-art-only.png`](../assets/rapidhub-landscape-art-only.png) | 1920 × 1080 | 1,158,481 | Viewed on white and black; no badge; ready as art |
| Portrait, art and logo | 1440 × 1920 | [`../assets/rapidhub-portrait.png`](../assets/rapidhub-portrait.png) | 1440 × 1920 | 952,850 | Viewed on white and black; badge-free after the 11 Dec 2026 regeneration; ready as art |
| Portrait, art only | 1440 × 1920 | [`../assets/rapidhub-portrait-art-only.png`](../assets/rapidhub-portrait-art-only.png) | 1440 × 1920 | 1,591,436 | Viewed on white and black; no badge; ready as art |
| Island name logo | 1440 × 608, transparent | [`../assets/rapidhub-logo.png`](../assets/rapidhub-logo.png) | 1440 × 608 | 30,989 | Viewed on white and black; ready (dark outline; no player-count claim) |

Editable SVG sources sit next to each PNG. All five images were viewed on white
and black contact sheets. All five are ready as art. The two art-and-logo files
were regenerated on 11 December 2026 without the **32 PLAYERS** and **NO QUEUE**
badges. The art-only files and the logo already had no gated badge. Do not use an
older copy with those badges.

The player-count and queue badges are not in the images. If you add one later,
add it only after SP-11 and L-10 pass. A 24/8 variant is the fallback if the
32-player run misses.

**Do not** use a competitor's art, a fake gameplay screenshot, another creator's
name, or the word "Bullseye".

## 8. Six screenshots to capture

Three live 1920×1080 captures exist under `captures/live-2026-12-10/`; these are
still capture instructions for the full six-shot set. A two-human session is
required for shots 3 and 4; a dressed map is required for all court shots.
Capture at 1920 × 1080, HUD on for at least three shots.

| # | Shot | Location | Camera and action | Captures |
|---:|---|---|---|---|
| 1 | Warmup | Hub, `RH_Warmup_Start_01` | First-person at the north start pad, facing the central board; show at least three players fighting | Live warmup, hub landmark |
| 2 | Challenge | Hub, `RH_Challenge_Board` (0, 0) | Stand south of the board at about (0, −600, 200), face north; press the board as the HUD notice appears | Board interaction, notice |
| 3 | Duel start | Court 01 **Rapid Classic**, `RH_Court_01_Spawn_A` (−15312, 11591) | Over-the-shoulder from spawn A, facing spawn B; catch the 1 s countdown and the course name | Pairing, countdown, course label |
| 4 | Score | Court 02 **Tilted Block**, `RH_Court_02_Spawn_A` (−6812, 11591) | From spawn A, face east down the street; catch a 2–1 score line and a respawn | Score HUD, Tilted Block façades |
| 5 | Re-pair | Hub, `RH_Warmup_Start_05` | Behind the player at the pad, facing the board; catch the queue HUD after a result | Instant return, queue status |
| 6 | Training range | Hub, east target at (4000, −4200) | Stand at about (4000, −2600, 200), face south; show the target and the range line | 4-target training range |

All 10 courts have an entrance sign. Shots 3 and 4 need a two-human session. If
you choose a different course, it is dressed; the 10 signs match the court
names. Spawn-A and spawn-B editor renders were viewed; live views now exist for all
10 courts (01/02 at 1920×1080, 03–10 at 800×450), and all 10 sign faces were
viewed in editor renders, but a live sign view still needs an eye review. Check
the shot before you use it.

## 9. Claim-by-claim gate

Only **Yes** rows are usable in public copy. `CODED` means the code or map
exists, but the player behavior has not been observed. `DESIGN` means the
number is planned, not measured. `OPEN` means the work is not done. `BLOCKED`
means a UEFN limit, not missing work.

| ID | Public sentence | Fact and source | Status | Gate | Usable now? |
|---|---|---|---|---|---|
| N-01 | "10 courses" | Live map has 10 course spawner pairs (shipping spec §8). Count is verified; distinct art is B-04 and the copy does not say "unique". | VERIFIED | — | **Yes** |
| N-02 | "4-target training range" | Four target actors: East, West, North, South (shipping spec §8) | VERIFIED | — | **Yes** |
| N-03 | "Free" | Release kit §3: price free, monetization none | VERIFIED | — | **Yes** |
| N-04 | "English" | Shipping spec §8: HUD is English; release kit §3: submit English | VERIFIED | — | **Yes** |
| N-05 | Five static images | Release kit §4 plus file check: files exist at the required sizes; all five were viewed on white and black; the two art-and-logo files are badge-free after the 11 Dec 2026 regeneration | VERIFIED (files) | — | **Yes** |
| S-01 | "Zero-queue zero-build 1v1" | No queue screen is the design; loadout is assigned. Multi-human loop not run | CODED | SP-02, SP-03 | **No** |
| S-02 | "Fight the warmup until a private course opens" | Solo spawn and queue verified; pairing not observed | CODED | SP-04 | **No** |
| S-03 | "First to 5, then straight into the next duel" | Runtime log confirms first-to-5; end and re-pair not observed | CODED | SP-05, SP-06 | **No** |
| L-01 | "Zero-build 1v1 practice island with no queue screen" | Loadout assigned; no queue screen in code; warmup HUD viewed, duel HUD not | CODED | SP-02, A-11 | **No** |
| L-02 | "Live free-for-all warmup with a full loadout and instant respawns" | Solo spawn and queue verified; loadout, respawns and multi-player warmup not viewed | CODED | SP-02, SP-03 | **No** |
| L-03 | "Two free players open one of 10 private courses and start a first-to-5 duel" | 10 course pairs verified; pairing and duel start not observed | CODED | SP-04, SP-05 | **No** |
| L-04 | "When it ends, you are straight back into the fight" | 0.2 s result beat and re-queue are coded; not observed | CODED | SP-06 | **No** |
| L-05 | "The warmup is the waiting room, so every minute is practice" | Product design; solo queue log only | CODED | SP-03, SP-06 | **No** |
| L-06 | "Call out the lobby from the central Challenge Board" | Board actor exists; post/accept/cancel not tested | CODED | A-09 | **No** |
| L-07 | "No queue menu, no result screen, no two-player session cap" | Code path exists; HUD and result beat not viewed | CODED | SP-02, SP-06, A-11 | **No** |
| L-08 | "32 players" | 32 lobby spawns exist; no 32-player run | DESIGN | SP-11, SP-12 | **No** |
| L-09 | "First to 5" | Runtime log confirms the rule; end not observed | CODED | SP-05 | **No** |
| L-10 | "No queue" | Warmup-as-queue design; no two-human run | CODED | SP-03, SP-06 | **No** |
| L-11 | "Just zero-build reps" | Same design as S-01; no player run yet | CODED | SP-02, SP-03 | **No** |
| L-12 | "3-minute cap" | Runtime log confirms `cap=180.000000s`; the cap end is not observed | CODED | SP-05 | **No** |
| T-01 | Tagline "Zero queue. Zero build. All fight." | Same gates as S-01 and L-10 | CODED | SP-02, SP-03, SP-06 | **No** |
| M-01 | Input: controller, keyboard/mouse, touch | Release kit §3 field; each input path is not tested | CONFIGURED | input check | **No** |
| C-01 | "Instant re-pair" (if used) | 0.2 s result beat, then re-queue; not observed | CODED | SP-06 | **No** |
| C-02 | "Random course every duel" (if used) | Random free index in code; not observed | CODED | SP-07 | **No** |
| C-03 | "Season record and live rank" (if used) | Persistable season map and rank code; persistence not observed | CODED | SP-08, SP-09 | **No** |
| C-04 | "Lifetime record and eight session boards" (if used) | Career and BOARD lines render in the warmup HUD; persistence and rotation not viewed | CODED | SP-13, SP-14 | **No** |
| C-05 | "Companion leaderboard site" (if used) | Backend test suite passes (78 tests); 8 boards, verified cards, web upload and review; optional bot payload-tested; temporary HTTPS tunnel on the dev PC; no durable host | BUILT | D-08, D-09 | **No** |
| C-06 | "Polish HUD" (never use yet) | In-game HUD is English; the Polish source table exists but is not loaded in UEFN | OPEN | F-12 | **No** |
| C-07 | "Global named leaderboard" (never use) | UEFN cannot read names or enumerate `weak_map`; no supported HTTP | BLOCKED | — | **No** |
| C-08 | "Automatic island-to-backend results" (never use) | Verse has no supported public HTTP path | BLOCKED | — | **No** |
| C-09 | "100 courses" (never use) | 10 courses at launch | NOT BUILT | — | **No** |
| C-10 | "Warmup reserve keeps 3 in the hub from 8 players" (if used) | Reserve code and `WarmupReserveFrom=8`; not observed | CODED | A-08 | **No** |

The Polish short, long description and feature bullets mirror S-01 to L-12 and
C-01 to C-10. They are usable only when those rows are usable. The Polish text
itself is accurate; it does not prove a Polish HUD.

### Claims that must never appear

- "Bullseye", "Rapid Zero Build 1v1", or any competitor name, logo, map name,
  thumbnail, copy or creator identity.
- "Clone", "1:1 copy", "everything Bullseye has", or "100 courses".
- "Live global leaderboard" or "global ranked board".
- "Automatic island-to-backend results" or "real-time stats sync".
- A hosted URL, Discord invite, island code or creator support link that does
  not exist.
- "Polish HUD" or "Polish in-game" before F-12 passes.
- "Published", "live", "playable" or "verified" before the gates pass.

## 10. 20-second trailer

No trailer exists. Capture after the gates and the dress pass. Use the real
island code only after publication.

| Time | Beat | Location and action | Overlay |
|---:|---|---|---|
| 0–3 s | Spawn into the warmup | First-person at `RH_Warmup_Start_01`, board ahead; quick title card | **ENDLESS 1V1 ZB** |
| 3–8 s | Fast warmup cuts | Three hub fights at the crates and low walls; keep cuts under 1 s | **NO QUEUE** |
| 8–13 s | Duel starts | Teleport to Court 01 or 02; countdown, first exchange, first elimination | **FIRST TO 5** |
| 13–17 s | Result and re-pair | Win beat, then back in the hub at `RH_Warmup_Start_05`; show queue status | **INSTANT RE-PAIR** |
| 17–20 s | End card | Logo and key art; leave the code off until publication | **32 PLAYERS / 10 COURSES / NO QUEUE** |

Capture notes:

- Use real gameplay only. Do not mock a duel or a HUD.
- Keep the HUD readable at 1080p; do not crop the score or course label.
- "FIRST TO 5" is gated by L-09, "NO QUEUE" by L-10 and "INSTANT RE-PAIR" by
  C-01. Do not use an overlay until its row is **Yes**.
- The "32 PLAYERS" end card is gated by SP-11. If the 32-player run has not
  passed, use **10 COURSES** only; keep **NO QUEUE** out until L-10 is **Yes**.
- Do not put a fake island code, a fake URL or a "play now" link in the trailer.
- Export 1920 × 1080, 30 or 60 fps, H.264, under the portal's file limit.

## 11. Submission checklist

### Before pasting copy

- [ ] Every claim row used in the chosen copy is **Yes**.
- [ ] SP-01 to SP-15 pass; the saved two-human log is checked.
- [ ] Season and career records survive a rejoin.
- [ ] 32-player run is measured, or the copy drops the 32-player claim.
- [x] All 10 courts have a theme pass, spawn-A and spawn-B editor renders and an entrance sign (bounds-checked).
- [ ] Review all signs by eye in a live session; courts 03–10 live lighting views now exist at 800×450, court 01 and court 02 at 1920×1080, and 10 point lights are placed, but a live sign view is open. See [`live-lighting-review.md`](live-lighting-review.md).
- [x] Warmup HUD is visually reviewed at 1080p with no crosshair overlap; course, duel and result states remain open.
- [x] Five static images reviewed on white and black; all five are ready as art. The two art-and-logo files are badge-free after the 11 Dec 2026 regeneration.
- [ ] Six screenshots are real captures from the named locations.
- [ ] Trailer uses real gameplay and no fake code.

### Portal fields

The field pack is complete. The boxes below stay open until the values are
entered in the live portal.

- [ ] Title: **Endless 1v1 ZB**. Availability checked in the live portal (external).
- [ ] Tagline and descriptions pasted from this pack.
- [ ] Five primary tags and three secondary tags selected; exact portal spellings confirmed.
- [ ] Input: controller, keyboard/mouse, touch.
- [ ] Players: 1–32.
- [ ] Language: English. Polish only after F-12.
- [ ] External links: none. No backend URL.
- [ ] Monetization: none.
- [ ] Age rating and content declarations reviewed against the live portal.
- [ ] No competitor IP, no "clone", no 100-course claim.
- [ ] No global named board or automatic backend push claim.

### Preview and launch

- [ ] Private preview build passes two fresh clients in the same session.
- [ ] Three external testers play 15 minutes and reach at least six courses.
- [ ] 24-player / 8-course fallback plan documented, not applied. If the 32-player frame time misses, set island max players to 24 and `MaxActiveArenas` to 8; this is an `@editable` device setting, not a code rewrite. See [`../map/README.md`](../map/README.md).
- [ ] Island code is added only after publication; never place a placeholder code.
- [ ] Launch monitoring covers uptime, duel completion, crashes and likes for 24 hours.

## 12. Gaps and softened claims

| Item | Result |
|---|---|
| Assets | All five PNGs exist at 1920 × 1080, 1440 × 1920 and 1440 × 608; all under 5 MB. All five were viewed on white and black and are ready as art; the two art-and-logo files are badge-free after the 11 Dec 2026 regeneration. The logo has a dark outline. |
| Broken links | None in this pack; every linked file exists. |
| Softened | "10 enclosed courses" → "10 private courses"; the enclosure traces pass, but no live shot test. |
| Softened | "No menus" → "No queue menu" to avoid a false absolute. |
| Gated | "zero-build", "live warmup", "instant re-pair", "3-minute cap", "warmup reserve", "32 players", season/lifetime/boards. |
| Not claimed | Hosted backend, live Discord bot, global named board, automatic result push, Polish HUD, 100 courses. |
| External | Title availability and the live age-rating label are not checked here. A public web check on 11 December 2026 found no other use of the exact title; the Creator Portal check is still required. |
| Not produced | Six screenshots and the trailer. No file exists. |
