# Localization

The leaderboard site and the store copy are **English and Polish**. The island HUD is **English only**
until the Verse strings have Polish entries in the project's localization table.

## What is shipped

| Surface | English | Polish |
|---|---|---|
| Leaderboard site | Yes, default | Yes; switch `EN / PL`, `?lang=pl`, choice saved in the browser |
| Store copy | Yes | Yes, in [`release-kit.md`](release-kit.md) |
| Island HUD | Yes | **Code ready**; Polish table at [`localization-pl.csv`](localization-pl.csv); UEFN dashboard import and a live Polish check pending |

The site translates every label, board note, status line, empty state and footer. Season names come
from the database and are not translated. Player handles are not translated.

## Island HUD strings

Verse text is declared with `<localizes>`, but a translation shows only when the project has an entry
for the active culture. The UEFN tools available to this workspace have no localization table tool. The
table below is the readable copy; [`localization-pl.csv`](localization-pl.csv) is the import source.

| Signal | English | Polish |
|---|---|---|
| Warmup | `ENDLESS 1v1 ZB · warmup FFA · duels auto-match` | `ENDLESS 1v1 ZB · rozgrzewka FFA · pojedynki automatyczne` |
| Challenge posted | `Challenge posted · Use board to cancel` | `Wyzwanie dodane · Anuluj przy tablicy` |
| Duel starting | `Get ready · First to {Target}` | `Przygotuj się · Do {Target}` |
| Win | `Victory · {MyScore}–{TheirScore}` | `Zwycięstwo · {MyScore}–{TheirScore}` |
| Forfeit win | `Victory · Opponent left` | `Zwycięstwo · Przeciwnik wyszedł` |
| Loss | `Defeat · {MyScore}–{TheirScore}` | `Porażka · {MyScore}–{TheirScore}` |
| Draw | `Draw · {Score}–{Score}` | `Remis · {Score}–{Score}` |
| No targets | `No challengers free · Keep fighting` | `Brak wolnych przeciwników · Walcz dalej` |
| Courts full | `Courts full · Keep fighting` | `Wszystkie tory zajęte · Walcz dalej` |
| Duel aborted | `Duel cancelled · Returning to warmup` | `Pojedynek anulowany · Powrót do rozgrzewki` |
| Offer unavailable | `Offer unavailable · Keep fighting` | `Oferta niedostępna · Walcz dalej` |
| Board busy | `Board busy · Keep fighting` | `Tablica zajęta · Walcz dalej` |
| Board cooldown | `Board on cooldown · Keep fighting` | `Tablica chwilowo niedostępna · Walcz dalej` |
| Challenge cancelled | `Challenge cancelled` | `Wyzwanie anulowane` |
| Pending challenger | `Challenge accepted · Waiting for respawn` | `Wyzwanie przyjęte · Czekanie na odrodzenie` |
| Pending target | `Waiting for challenger to respawn` | `Czekanie na odrodzenie przeciwnika` |
| Challenge lost | `Challenge ended · Back in rotation` | `Wyzwanie zakończone · Powrót do kolejki` |
| Open challenge | `Accept challenge at the board · {Seconds}s` | `Przyjmij wyzwanie przy tablicy · {Seconds}s` |
| Course | `COURSE · {Name}` | `TOR · {Name}` |
| Season | `SEASON {SeasonNo} · {Wins}W {Losses}L {Draws}D · {Points} pts · #{Rank} of {Players}` | `SEZON {SeasonNo} · {Wins}W {Losses}P {Draws}R · {Points} pkt · #{Rank} z {Players}` |
| Last season | `LAST SEASON {SeasonNo} · {Wins}W {Losses}L {Draws}D · {Points} pts · last rank #{Rank} of {Players}` | `OSTATNI SEZON {SeasonNo} · {Wins}W {Losses}P {Draws}R · {Points} pkt · ostatnia pozycja #{Rank} z {Players}` |
| Last season, no rank | `LAST SEASON {SeasonNo} · {Wins}W {Losses}L {Draws}D · {Points} pts · final rank not recorded` | `OSTATNI SEZON {SeasonNo} · {Wins}W {Losses}P {Draws}R · {Points} pkt · końcowa pozycja nie została zapisana` |
| Career | `CAREER · {Wins}W {Losses}L {Draws}D · {Elims}E/{Deaths}D · best elim run {Best} · fastest {Fastest}` | `KARIERA · {Wins}W {Losses}P {Draws}R · {Elims}E/{Deaths}Ś · najlepsza seria elim {Best} · najszybciej {Fastest}` |
| Board | `BOARD · {Title} · {Line}` | `TABLICA · {Title} · {Line}` |
| Duel score | `{MyScore}–{TheirScore} · First to {Target} · {Seconds}s` | `{MyScore}–{TheirScore} · Do {Target} · {Seconds}s` |
| Combat | `Score {Score}   ·   Duel {Real}E/{RealDeaths}D   ·   Reload {Reload}E/{ReloadDeaths}D` | `Punkty {Score}   ·   Pojedynek {Real}E/{RealDeaths}Ś   ·   Rozgrzewka {Reload}E/{ReloadDeaths}Ś` |
| Performance | `{Wins}W {Losses}L {Draws}D   ·   Elim streak {Streak} (best {Best})` | `{Wins}W {Losses}P {Draws}R   ·   Seria elim {Streak} (najlepsza {Best})` |
| Damage | `Damage {Dealt} dealt · {Taken} taken` | `Obrażenia {Dealt} zadane · {Taken} otrzymane` |
| Personal bests | `Sweeps {Sweeps} · Fastest win {FastestWin}s` | `Czyste zwycięstwa {Sweeps} · Najszybsza wygrana {FastestWin}s` |
| Board title — points | `POINTS` | `PUNKTY` |
| Board title — wins | `WINS` | `WYGRANE` |
| Board title — elims | `ELIMS` | `ELIMINACJE` |
| Board title — deaths | `DEATHS` | `ŚMIERCI` |
| Board title — elim run | `ELIM RUN` | `SERIA ELIM` |
| Board title — fastest | `FASTEST` | `NAJSZYBSZY` |
| Board title — matches | `MATCHES` | `MECZE` |
| Board title — draws | `DRAWS` | `REMISY` |
| Board empty | `no scores` | `brak wyników` |

The board titles and `no scores` are now `<localizes>` constants in `BoardTitle` and
`SessionBoardText` (`BoardPointsTitle` through `BoardDrawsTitle`, and
`BoardNoScoresText`). `BuildAll` returned no diagnostics. The dashboard import is
the remaining step before the Polish HUD can be checked.

## CSV import source

[`localization-pl.csv`](localization-pl.csv) is the import source. It has 43 data
rows: 38 localizable strings (29 HUD lines, 8 board titles and the `no scores`
line) and five non-translated formats (`P{State.PIndex}`, `—`, `{Value}`,
`{100000 - Value}s`, `{Seconds}s`). Columns: `surface`, `english`,
`polish`, `placeholders`, `status`.

| Status | Meaning |
|---|---|
| `ready` | A `<localizes>` constant. Add the Polish text in the Localization Dashboard. |
| `needs-verse-localizes` | A plain string in Verse. No rows use this status after the 11 Dec board-title change. |
| `keep` | Not translated: player label, empty-value dash or numeric value format. |

The CSV keeps the exact Verse spacing, including the triple spaces in the combat and
performance lines.

## Static check

`bun tools/localization-check.js` reads the CSV, `verse/RapidHub.verse` and this
page. It fails if a `<localizes>` string has no ready row, if a ready row has no
string, if a placeholder is missing or extra, or if this page and the CSV
disagree. It runs in `bun run check`.

## Editor step

1. Open the project in UEFN.
2. Open **Tools > Localization Dashboard** (or the project's Verse localization table).
3. Add **Polish** as a culture.
4. Load the Polish text from [`localization-pl.csv`](localization-pl.csv), or the table above.
5. Compile and start a session with the game language set to Polish.
6. Check every line on the HUD, including the win, loss, draw and forfeit lines.

Do not mark the island as Polish in the Creator Portal language list until step 6 passes.

## Rules

- Keep placeholders exact: `{Seconds}`, `{Target}`, `{Score}`, `{Name}` and the rest.
- The CSV must keep 43 data rows plus the header.
- Every `{...}` token on the English side must appear the same number of times on the Polish side. No
  missing or extra tokens.
- No empty Polish value for a `ready` row.
- Last run: 43 rows, 0 placeholder mismatches, 0 empty `ready` rows; all 38 localizable strings have Polish text and a matching `<localizes>` constant. `bun tools/localization-check.js` passes.
- Keep the score dashes `–`, not a hyphen.
- Use `W` for wins, `P` for losses and `R` for draws in Polish. `W` is the same letter in both languages,
  but `P` replaces `L`.
- Do not translate player handles, season names or the product name.
