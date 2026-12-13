// The eight board names. One owned table: scope, stat family, EN and PL.
//
// Sources for the names are in docs/ranking.md. Season Score is printed on the
// current in-game board. Season Eliminations, Lifetime Wins and Lifetime Win
// Streak come from Bullseye's walkthrough clip. Lifetime Eliminations is on an
// older board in the announcement image. Lifetime Score is a bot-card field.
// Season Wins and Season Win Streak follow the same pattern and are not printed
// in a source yet.
export const BOARD_TITLES = {
  "season:points": { en: "Season Score", pl: "Punkty sezonu" },
  "season:wins": { en: "Season Wins", pl: "Wygrane sezonu" },
  "season:eliminations": {
    en: "Season Eliminations",
    pl: "Eliminacje sezonu",
  },
  "season:best_streak": {
    en: "Season Win Streak",
    pl: "Seria wygranych w sezonie",
  },
  "career:points": { en: "Lifetime Score", pl: "Punkty kariery" },
  "career:wins": { en: "Lifetime Wins", pl: "Wygrane kariery" },
  "career:eliminations": {
    en: "Lifetime Eliminations",
    pl: "Eliminacje kariery",
  },
  "career:best_streak": {
    en: "Lifetime Win Streak",
    pl: "Seria wygranych w karierze",
  },
};

export function boardTitle(scope, board, lang) {
  const entry = BOARD_TITLES[`${scope}:${board}`];
  if (!entry) return "";
  return entry[lang] || entry.en;
}
