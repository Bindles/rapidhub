# Publish an Unlisted test release

Status: **test-release runbook, 11 December 2026.** This is not the public
launch. It gives the island a real code that works with a party invite. The
island does not appear in Discover or search. Do not choose **Listed**.

## 1. Why Unlisted

| Option | Code | Who can join | Discover | Moderation |
|---|---|---|---|---|
| Private Version | Yes | Owner only | No | No |
| Playtest | Yes | Playtest group only | No | No |
| **Unlisted release** | **Yes** | **Anyone with the code** | **No** | **Yes** |
| Listed release | Yes | Anyone | Yes | Yes |

Use Unlisted when you want a second PC to join with a normal island code and a
party invite, without a playtest group. The trade-off is moderation time.

The two-human duel is not observed yet. That is why this release uses the safe
test copy and stays out of Discover. Do not use the launch copy from
[`creator-portal.md`](creator-portal.md) for this release.

## 2. Preflight

The build on this machine on 11 December 2026:

- Verse build returned no diagnostics.
- A solo play-in session reached **Running**. P1 spawned and queued.
- The startup line read
  `rules first-to-5 cap=180.000000s result=0.200000s relobby=0.300000s reserve=8 season=1 courses=10`.
- The memory result was **35,918,334 bytes (34.3 MiB)** against a
  **300 MiB** budget.
- The project upload was **1.59 MB** against a **4 GiB** limit.
- The map was saved. The map asset was not dirty.

The two-human duel, season persistence and 32-player load are still open. Keep
those claims out of this release.

## 3. UEFN: make the private version

1. In UEFN, open `RapidHub.umap`.
2. Run **Verse > Build Verse Code**. Stop if it fails.
3. Save all: **File > Save All**.
4. End the current game. Use **End Game** in the session toolbar, or stop the
   play-in session.
5. Open **Project > Launch Memory Calculation**.
6. Click **Calculate Memory**.
7. Wait for the calculation to finish. Keep the editor open.
8. Copy the **Private Version code** from the pop-up. Keep it private.
9. Check that the result is **Within Budget**. The last result was 34.3 MiB of
   300 MiB.
10. Tick **Show in Creator Portal** if the option is shown.

Use the private version code that the memory calculation creates. The module
version from a play-in upload is not a Creator Portal private version. Do not
look for it in the Private Versions tab.

## 4. Creator Portal: create the release

1. Open <https://create.fortnite.com/projects> and sign in with the account that
   owns RapidHub.
2. Open the **RapidHub** project. The public name is **Endless 1v1 ZB**.
3. Open the **Publishing** page.
4. Open the **Releases** tab.
5. Click **Create Release** (or **Create New Release**).
6. Select the private version from step 3.
7. Fill the fields in section 5.
8. Set **Visibility** to **Unlisted**.
9. Choose **Automatically Publish** if you want the code as soon as moderation
   passes. Choose **Manually publish later** if you want to check the approved
   release first.
10. Click **Submit for review**.

Moderation has two stages: metadata and assets, then an in-island review. The
time varies. Watch the Creator Portal and the email on the Epic account. Do not
share a code until the release shows **Approved** or **Published**.

## 5. Fields for the test release

Use this copy, not the launch copy. It only states facts that exist today.

| Field | Value |
|---|---|
| Title | **Endless 1v1 ZB** |
| Short description | **Endless 1v1 ZB is a 1v1 practice island in development. It has 10 courses and a 4-target training range.** |
| Long description | **This is the first playable test build. It has 10 zero-build courses, a warmup hub, 4 training targets and a live queue. The two-player duel loop is under test. Expect changes.** |
| Primary tags | `1v1`, `Zero Build`, `PvP`, `Practice`, `Free For All` |
| Secondary tags | `Arena`, `Competitive`, `Shooter` |
| Input | Controller, keyboard/mouse, touch (configured; each path is not tested) |
| Players | 1–32 (configured; not load-tested) |
| Language | English |
| External links | None |
| Monetization | None |
| Visibility | **Unlisted** |
| Attributions | Fortnite and Epic Games assets only. No paid third-party assets. |

Do not use these sentences in this release:

- "32 players" as a tested result.
- "Zero queue" or "instant re-pair" as a tested result.
- "Season record" or "global leaderboard" as a tested result.
- Any competitor name, logo, map name or "clone".
- Any hosted URL, Discord link or island code that does not exist yet.

The title has not been checked in the live Creator Portal. If the portal says
the name is taken, stop and choose a new name before submitting.

### Age rating

Complete the IARC questionnaire in the portal. Answer for cartoon
player-vs-player combat:

- Violence: cartoon PvP shooting, no blood or gore.
- Fear: none added.
- Sexuality: none.
- Language: none added.
- Controlled substances: none.
- Crude humour: none.
- Gambling: none.
- In-island transactions: none.
- External chat: standard Fortnite platform chat only.

Use the rating the portal assigns. Do not choose a label by hand.

### Media

Upload the five existing files to their matching slots:

| Slot | File |
|---|---|
| Landscape, art and logo | `../assets/rapidhub-thumbnail.png` |
| Landscape, art only | `../assets/rapidhub-landscape-art-only.png` |
| Portrait, art and logo | `../assets/rapidhub-portrait.png` |
| Portrait, art only | `../assets/rapidhub-portrait-art-only.png` |
| Island name logo | `../assets/rapidhub-logo.png` |

All five were viewed on white and black and are badge-free. The two
art-and-logo files were regenerated on 11 December 2026 without the
**32 PLAYERS** and **NO QUEUE** badges. The art-only files and the logo already
had no gated badge. Do not use an older copy with those badges.

## 6. After approval: join with two PCs

1. In the Creator Portal, open **Publishing > Releases**.
2. Find the approved **Unlisted** release.
3. Copy the **island code**. It is the public code, not the private version
   code.
4. Share the code only with the second account. Do not post it in public.
5. On PC1: start Fortnite, enter the island code, and launch.
6. Wait in the warmup until the HUD says **Queued**.
7. On PC2: start Fortnite with the second Epic account.
8. Enter the same island code, or accept a party invite from PC1 and select
   **Join**.
9. Keep the party private or invite-only. Do not use fill.
10. Keep `WarmupReserveFrom` at **8** on the RapidHub device. At two players the
    reserve is off, so the pair can form. Do not lower it to 2.
11. Wait for the duel. The device pairs two free players automatically.

Do not use the private version code on PC2. Only the owner can use it. The
playtest code path is different; see [`two-human-test.md`](two-human-test.md).

## 7. What to check in the first session

- Two `RapidHub: UPTIME player=P... event=start` lines.
- The startup line `reserve=8`.
- One `RapidHub: DUEL event=start` with both players and a course.
- Both characters bind and the 1 s countdown runs.
- First to 5 ends the duel, or the 3:00 cap resolves it.
- Both players queue again within 2 s.
- A second duel uses a different course.

The log is in
`%LOCALAPPDATA%\FortniteGame\Saved\Logs\FortniteGame.log` on PC1. An Unlisted
release does not write to the UEFN Output Log. Save the file and run
`bun tools/duel-log-check.js <file>`.

## 8. Rollback and privacy

- To stop new players, unpublish the release in the Creator Portal. The code
  stops working.
- To remove the code from a friend, do not share it again. Anyone who already
  has it can use it until you unpublish.
- Keep the private version code and the playtest invite link out of public
  posts.
- Do not choose **Listed** until the two-human duel, the 32-player run and the
  launch copy gates pass. See [`tasklist.md`](tasklist.md).

## 9. Limits

- This runbook does not publish anything. The publish action needs the owner's
  Epic account and the Creator Portal fields.
- Moderation time is external. A code is not available until the release is
  approved.
- This release is a test. It does not prove the duel loop, persistence, scale or
  performance.
