# Level factory

Makes `src/levels.js` out of a big pile of candidate levels. Steps, from the repo root:

1. **Design.** Designers each follow `levels/DESIGNERS.md` and write one file in `levels/candidates/`. They test with `node levels/try.mjs <file>`.
2. **Play.** `node levels/run.mjs` checks every candidate, plays the good ones many times with three pretend players (newcomer, casual, puzzler) and saves `levels/results.json`.
3. **Judge.** `node levels/shortlist.mjs /tmp/judge` picks a varied shortlist and draws it. Judges follow `levels/JUDGES.md` and write `levels/judging/<name>.json`.
4. **Pick.** `node levels/pick.mjs` chooses 60, puts them in order, sets the moves and star marks from the played games, and writes `src/levels.js`. Fixed choices go in `levels/pins.json`. Then play its choices properly with `node levels/run.mjs deep levels/report.json`, and finish with `node levels/pick.mjs tested`.
5. **Build and test.** `node build.mjs`, then `node tests/levels.mjs`.

## Adding a new obstacle

Put its rules in `src/logic.js`, with its goal in `goalList()` if it has one. The players need no change. Then add its grid to `LAYERS` and its goal to `GOALS` in `levels/check.mjs`, draw it in `levels/sheet.mjs`, describe it in `levels/DESIGNERS.md`, and run the steps again. Old candidates stay in the pile. Players' stars follow each level's `id`, so a new order doesn't lose them.
