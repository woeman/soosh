# Brief for level designers

Soosh is a gentle match-three on a sushi chopping board. Scared veg line up in threes to escape while the chef sleeps. No timer. Rules are in `src/logic.js`; look at `levels/candidates/original.json` for the format.

A level is JSON:

```json
{ "id": "ponds-frozen-koi", "name": "Frozen koi", "idea": "one plain sentence: what the player notices and has to work out",
  "w": 8, "h": 8, "types": [0, 1, 3, 5, 6], "goal": { "collect": { "1": 24 }, "frost": true },
  "mask": ["........"], "frost": ["...11..."] }
```

- `w` 6 to 8, `h` 6 to 9 (9 tall is a squeeze on a phone, so only when the idea needs it). Both default to 8.
- Veg: 0 cucumber, 1 carrot, 2 avocado, 3 radish, 4 shiitake, 5 lemon, 6 eggplant. `types` picks 4 to 7 of them. Four is very cascade-happy, five is lively, six is slow and tight, seven is a slog. Vary which veg appear, not only the first five.
- `mask`: `.` is a cell, space is a gap (drawn as a small garnish on the wood). At least 34 cells. Pieces fall straight down and pass through gaps.
- `frost`: `1` or `2` layers. Freeing a piece on a frosted cell takes off one layer. Frost does not move.
- `hand`: `{ "x": 3, "reach": 4 }`, at most one. The sleeping chef's hand, always two columns wide, lies on the board from the top edge. `x` is its left column (0 to w-2), `reach` the rows it covers (1 to h-2; 2 to 5 is best). Veg under it can't be swapped or matched, and specials pass over them. Any match touching it tickles him, but only the first clear after a swap counts, and he moves one step at most:
  - More cleared cells beside one side of the hand than the other: he rolls one column away from the tickle.
  - Fingertips (the two cells just below), both sides equally, or no room to roll: he pulls back one row. At reach 0 he is gone.
  - Each cell he newly rolls onto loses one layer of frost. Pulling back melts nothing.
- `goal`: `collect` (up to 3 kinds), `frost`, `hand` (send the hand away: `"hand": true`), `score`, or a mix. At most 3 goals in all. Score is the dullest goal, so use it rarely.
- No move counts. The pipeline measures those.

What makes a level great here:

- **One clear idea** you could tell a friend, visible at first glance. Frost is the strongest way to draw a picture; gaps shape how you play.
- **A decision to make.** Where do I start? Is it worth saving that roller? Layouts where specials matter (frost in corners a roller reaches, a narrow neck, a split board) beat plain boards with bigger numbers.
- **Kind finishes.** Avoid lone frosted cells in tight corners, which mean ten dull moves hunting one piece.
- **Cute and original.** Never copy a layout from another game. Names are short, plain and gentle; nothing gory, nothing about cutting.
- **A spread of difficulty**: roughly a third easy, a third middling, a third testing.
- Symmetry is pleasing, but not every level needs it.

Test with `node levels/try.mjs levels/candidates/<your file>.json [one-id]`. Aim for a score of 60 or more with a medium move count of 12 to 32. Fix or replace what fails; the score only measures how games go, so don't flatten a lovely idea to win three points.
