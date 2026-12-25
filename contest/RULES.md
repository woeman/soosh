# Obstacle contest

Read `BRIEF.md` first. Each team builds one new obstacle for Soosh, fully playable, on its own branch. Will plays the best three and picks the winner, which then goes into the real game.

## What to build

- The rule, in `src/logic.js` (pure, no drawing, uses only `this.rand()` for chance, and is copied properly in `clone()` so hints and the bot see it).
- The art, in `src/art.js`, drawn in code in the same style: soft gradients, brown ink outline, little shine. It must read at a glance at 40 px a cell.
- The play, in `src/game.js`: animation, sound made with `Sfx`, a goal picture for the HUD if it is a goal, and how the veg react to it. The veg are the stars: their faces and their relief are where the charm is.
- `Logic.TRY_LEVELS`, exactly three levels, exported beside `LEVELS` (same format): 1 teaches it with no words and is nearly impossible to lose, 2 is a proper level, 3 is clever and mixes it with a shaped board or frost. No scenes. Do not change `LEVELS`.
- A one-off wordless or near wordless tip card on level 1 (12 words at most), like the `tip: 'specials'` card.

## Must hold

- Original. No name, look or rule lifted from another match-three. If the obvious version already exists elsewhere, find the twist that only makes sense on this chopping board.
- Fresh produce only. Cute and gentle, never gory. No timers and nothing that punishes thinking for a long time. Things may happen after a move, never while the player waits.
- Fair: the player can see what will happen next and why. It must never leave a board with no move; adjust `findMoves` and `doShuffle` if you need to.
- It adds a decision. The player should pick different swaps because of it, not just take longer.
- Works with cascades, bamboo rollers, wasabi puffs, soy fish, combos, frost, holes in the board, the hint, watch mode, the keyboard and dragging. The end-of-level bonus must still finish.
- `prefers-reduced-motion` is respected and a level without the obstacle plays exactly as before.
- Cheap to draw: cache anything static, no blur or shadow per frame.
- Code in the style of the file around it, kept to the obstacle. Do not touch the kitchen, scenes, menus, music or `after-hours/`, and do not commit `index.html` or pictures.

## Checking

    node contest/bot.mjs 40                                     rules hold, win rates for three kinds of player, real levels unchanged
    node contest/build.mjs <key> "<Name>" try-<key>.html --lite
    node contest/look.mjs try-<key>.html /tmp/<key> '[{"eval":"Off.quick(0)"},{"wait":900},{"shot":"start"}]'

Aim for casual win rates of about 95%, 75% and 55%. Look at your own pictures: before, during and after the obstacle is dealt with, on a phone (390 x 844) and once at 1280 x 800. Fix what looks poor.

## Entries

`contest/entries/<key>.patch` holds each team's work. To play one: `git apply contest/entries/hand.patch`, then build it as above. The finalists are `hand`, `nori` and `band`; `wrap`, `soy` and `snail` were entered too. `contest/index.html` is the page Will used to choose between the three.
