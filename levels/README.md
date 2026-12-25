# Level factory

Makes `src/levels.js` out of a big pile of candidate levels. Steps, from the repo root:

1. **Design.** Designers each follow `levels/DESIGNERS.md` and write one file in `levels/candidates/`. They test with `node levels/try.mjs <file>`.
2. **Play.** `node levels/run.mjs` checks every candidate, plays the good ones many times with three pretend players (newcomer, casual, puzzler) and saves `levels/results.json`.
3. **Judge.** `node levels/shortlist.mjs /tmp/judge` picks a varied shortlist and draws it. Judges follow `levels/JUDGES.md` and write `levels/judging/<name>.json`.
4. **Pick.** `node levels/pick.mjs` chooses 60, puts them in order, sets the moves and star marks from the played games, and writes `src/levels.js`. Fixed choices go in `levels/pins.json`. Then play its choices properly with `node levels/run.mjs deep levels/report.json`, and finish with `node levels/pick.mjs tested`.
5. **Build and test.** `node build.mjs`, then `node tests/levels.mjs`.

## Adding a new obstacle

Put its rules in `src/logic.js`, with its goal in `goalList()` if it has one. The players need no change. Then add its grid to `LAYERS` and its goal to `GOALS` in `levels/check.mjs`, draw it in `levels/sheet.mjs`, describe it in `levels/DESIGNERS.md`, and run the steps again. Old candidates stay in the pile. Players' stars follow each level's `id`, so a new order doesn't lose them.

## The daily boards

`node levels/daily.mjs` lays out the year behind **Today's board** and writes `src/daily-boards.js` (about 15 minutes on 4 cores). It uses the boards in `levels/daily/` (a `date` pins one to a day, the others are spread through their season) and fills the other days with candidates that are not among the 60 levels. Everyone gets the same deal, so each day's own deal is played by the pretend players, and its moves are set so that most casual players clear it first time. A deal that plays badly is swapped for another.

Then run `node levels/daily.mjs check`, which plays the whole year again with fresh players (add a year, such as `2027`, to test its swapped veg), `node tests/daily.mjs` and `node build.mjs`. Run it again after changing the `Game` class.
