# Soosh

A cute match-three puzzle game set on a sushi chopping board. The fruit and vegetables on the board are scared: they tremble, sweat and glance at the chef's knife. Line up three or more of a kind and they get their chance to escape, so they cheer and hop off the board.

Between some levels a short 3D scene shows the chef in the kitchen: coming back, noticing the board has changed, fetching more from the cool room, or asleep at the counter because it's a slow trade. Each scene ends with the camera gliding down onto the board, and play carries on in 2D.

There is no timer. Each level has a goal and a number of moves, and running out only offers five more moves or a fresh try.

This is a first prototype. See `BRIEF.md` for the full design brief and open questions.

## Play it

Open `index.html` in a browser (phone or computer). Everything is in that one file. The 3D scenes load three.js from a CDN, so they need an internet connection; without it the game skips them and still plays.

- **Swap:** drag a piece onto a neighbour, or tap one then tap a neighbour.
- **Keys:** arrows or I J K L move the yellow cursor, Space picks a piece, then a direction swaps. In a 3D scene, I J K L turn the camera and Space skips. W toggles watch mode, H shows a hint, Esc pauses.
- **Watch it play:** the game plays itself. Tap anywhere to take over.

## Install it on a phone

Open the hosted game in Chrome, then menu > Add to Home screen > Install. It opens full screen with its own icon and always loads the newest published version, so it needs a connection to start. The settings are in `manifest.webmanifest`. The icons are drawn with the game's own art: after changing `src/art.js`, redraw them with `node tests/icons.mjs`.

## Specials

| Line up | You get | What it does |
|---|---|---|
| 4 in a row | Bamboo roller | Rolls along its row (or column) and frees everyone in it |
| L or T shape | Wasabi puff | Frees everyone around it |
| 5 in a row | Soy fish | Swap it with a piece and every piece of that kind escapes |

Swapping two specials together makes a bigger effect.

## Music

`index.html` looks for these files next to it and plays them if they're there:

| Scene | File |
|---|---|
| Menu | `music/menu.mp3` |
| Board | `music/board.mp3` |
| Chef scene (cool room) | `music/chef.mp3` |
| Sleeping chef | `music/sleep.mp3` |

Stingers: `music/win.mp3`, `music/lose.mp3`, `music/combo.mp3`. The names are set in `MUSIC_FILES` near the top of `src/game.js`. In the game, Sound & music also lets you pick a file for each slot to try one out.

## Folder layout

```
index.html        the whole game in one page (built from src/)
build.mjs         puts src/ together into index.html: node build.mjs
src/shell.html    the page: screens, buttons, HUD
src/style.css     the look of the menus and HUD
src/logic.js      board rules and levels (no drawing)
src/art.js        every picture, drawn in code: veg, faces, board, knife, frost
src/game.js       play, animation, sound effects, music slots, watch mode, keys
src/scenes.js     the 3D chef scenes (three.js)
music/            tracks from Cadence
manifest.webmanifest, icons/   what a phone needs to install the game
tests/bot.mjs     plays all 12 levels with the bot and checks the rules hold
tests/play.mjs    opens the page in a headless browser and takes screenshots
tests/icons.mjs   draws the app icons from src/art.js
BRIEF.md          design brief
```

To change the game, edit the files in `src/` and run `node build.mjs`. To check the rules and level balance: `node tests/bot.mjs 40`.

All art is drawn in code for now, so there are no image files yet. The characters, names and setting are original.

## After Hours

Choose **Soosh: After Hours** on the title screen, or open [the After Hours entry](after-hours/index.html). This edition has the new 3D kitchen opening, a first carrot escape and a freezer follow-on. The chopping board sits fully on the walnut counter throughout the landing. You can skip the opening or turn it off in Settings. It streams a local 3.4 MB MP4 and goes directly to the puzzle if playback is unavailable.

Classic Soosh is unchanged and keeps its existing local save. After Hours has separate saved progress, so its revised opening puzzles cannot overwrite classic stars or settings. The owner's previous private-site save remains with that site because browser saves are per site.

To rebuild or test the After Hours edition:
```sh
node after-hours/build.mjs
cd after-hours && node tests/opening.cjs && node tests/spatial-intro.cjs
```
