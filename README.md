# Soosh

A cute match-three puzzle game set on a sushi chopping board. The fruit and vegetables on the board are scared: they tremble, sweat and glance at the chef's knife. Line up three or more of a kind and they get their chance to escape, so they cheer and hop off the board.

Each of the six chapters opens with a short 3D story, and between some levels the chef comes back, notices the board has changed and fetches more from the cool room. Each scene ends with the camera gliding down onto the board, and play carries on in 2D.

There is no timer. Each level has a goal and a number of moves, and running out only offers five more moves or a fresh try.

While you play, the chef sleeps at his counter behind the board. He breathes and snores, and a noisy run of matches makes him stir or sit up for a look round, so everyone on the board freezes until he drops off again. That is only for show: it never costs a move.

## Today's board

**Today's board** on the title screen is one fresh board a day, the same for everyone, picked by the date on your device. Even the veg that drop in later are the same for the same moves. There are no streaks, stars or scores to keep up, and a missed day is never mentioned. Clearing it puts a small tick beside the date until tomorrow, and you can play it again as often as you like. Leave half way and it waits for you until midnight.

A year has 366 boards. About 50 belong to a date, such as a fir tree on 25 December, and most of the rest follow the seasons. Each year they come back with the veg swapped round.

## Chapter stories

| Chapter | Story |
|---|---|
| Early morning | The chef tips out the crate, but one carrot won't let go |
| Mid-morning | He counts the veg, and one carrot keeps getting counted twice |
| Lunch lull | His sleeping hand flops onto the board, and a furious radish takes it on |
| Tea time | Eggplant mistakes his tea for a hot spring |
| Closing up | He leaves, a party starts, and he comes back |
| Midnight | Sleepwalking, he finds four runaways and tucks them in |

They have no words, take about 16 seconds and can be skipped. Pick a chapter's first level to see its story again; trying the same level again doesn't replay it. `src/stories/STAGE.md` explains how to make one, and `node tests/story.mjs 4 /tmp/tea.jpg "0.5-15/0.5"` draws a sheet of pictures from one.

## The back garden

Freed veg don't just vanish. They slip out of the back door into the chef's snowy garden, and each level you clear gives one of them a bed there. The bed melts its own circle of spring in the snow. Two stars bring a small friend along, three stars hang a lantern, and every few levels something bigger turns up: a water spout, a string of lights, a scarecrow dressed as the chef, a teapot house. The garden goes on down the hill for as many levels as there are.

**Garden** on the title screen opens it at any time. One of the veg is hiding somewhere silly. Tap a veg to say hello, or tap the door to knock: everyone ducks and the chef comes out to look. Nothing there needs tending and nothing is ever lost.

![The back garden](docs/garden-computer.jpg)

See `BRIEF.md` for the full design brief and open questions.

![Soosh title screen](docs/title.jpg)

## Play it

Serve this folder and open it in a browser (phone or computer), for example `python3 -m http.server 8000`, then http://localhost:8000. The 3D kitchen loads its models from `models/` and three.js from `vendor/`, which browsers block when the page is opened straight from disk. If the kitchen can't start, the game skips it and still plays.

On an older phone, turn off **Chef moves while you play** in **Sound**. The game also lowers the kitchen's picture quality by itself when frames get slow.

- **Swap:** drag a piece onto a neighbour, or tap one then tap a neighbour.
- **Keys:** arrows or I J K L move the yellow cursor, Space picks a piece, then a direction swaps. In a 3D scene, I J K L turn the camera and Space skips. W toggles watch mode, H shows a hint, Esc pauses. In the garden, I J K L look around, Space knocks and Esc leaves.
- **Watch it play:** the game plays itself. Tap anywhere to take over. You can also hand a level over from the pause menu.
- **Watch only:** add `?watch=1` to the address for a show with no buttons, in five styles, with the best stories, boards and garden walks (see `watch/README.md`). It never touches your stars.
- **Help:** the first level shows the move, **How to play** in the pause menu explains the specials, and if you pause to think a hand shows a move that helps.
- **Stars:** the more moves left over, the more stars. The three stars under the move counter show how many are still in reach.
- **Unfinished levels** are kept (up to six), so you can close the game and carry on.

## The veg

Each one is scared in its own way. Cucumber pretends to be calm, Carrot wants to be the hero, Avocado looks after its stone like a baby, Radish is tiny and furious, Shiitake is painfully shy, Lemon bursts into tears and Eggplant faints beautifully. They each have their own faces, three nervous habits, reactions (to the knife, your finger, a neighbour vanishing and the chef waking up), escape and voice. When the chef sits up, every one of them plays dead differently. With reduced motion turned on, the nervous habits stop and the escapes are a simple leap.

![The seven drawn veg and all their faces, used when the pictures can't load](docs/cast.png)

## Install it on a phone

Open the hosted game in Chrome, then menu > Add to Home screen > Install. It opens full screen with its own icon and always loads the newest published version, so it needs a connection to start. The settings are in `manifest.webmanifest`. The icons are drawn with the game's own art: after changing `src/art.js`, redraw them with `node tests/icons.mjs`.

## Specials

| Line up | You get | What it does |
|---|---|---|
| 4 in a row | Bamboo roller | Rolls along its row (or column) and frees everyone in it |
| L or T shape | Wasabi puff | Frees everyone around it |
| 5 in a row | Soy fish | Swap it with a piece and every piece of that kind escapes |

Swapping two specials together makes a bigger effect.

## The chef's sleepy hand

On some levels the sleeping chef's hand has flopped onto the board. The veg under it are stuck. A match beside it tickles him, and he rolls one column away, melting a layer of frost where his warm palm lands. A match at his fingertips makes him pull back a row, until he's gone. Only the match you make yourself moves him; cascades just make his fingers twitch. A faint outline shows where he'll land.

In a level, `hand: { x, reach }` sets the left column of his hand (it's two wide) and how many rows it covers from the top. `goal: { hand: true }` makes getting rid of him a goal. `tests/hand-levels.json` has three examples. Twelve levels use him, from level 21 on.

## Music

`index.html` looks for these files next to it and plays them if they're there:

| Scene | File |
|---|---|
| Menu | `music/menu.mp3` |
| Board | `music/board.mp3` |
| Chef scene (cool room) | `music/chef.mp3` |
| Sleeping chef | `music/sleep.mp3` |

Stingers: `music/win.mp3`, `music/lose.mp3`, `music/combo.mp3`. The names are set in `MUSIC_FILES` near the top of `src/game.js`. In the game, **Sound** also lets you pick a file for each slot to try one out.

## Folder layout

```
index.html        the whole game in one page (built from src/)
build.mjs         puts src/ together into index.html: node build.mjs
src/shell.html    the page: screens, buttons, HUD
src/style.css     the look of the menus and HUD
src/logic.js      board rules (no drawing)
src/levels.js     the 60 levels, written by levels/pick.mjs
src/daily.js      today's board: which one, and dealing it the same for everyone
src/daily-boards.js  the 366 daily boards, written by levels/daily.mjs
src/art.js        every picture, drawn in code: veg, faces, board, knife, frost
src/produce.js    the lifelike look: swaps the drawn veg, board, knife and frost for the pictures in art/
src/lifekit.js    lifelike eyes, brows, mouths, limbs, tears and steam, in place of the drawn kit in src/cast/cast.js
src/lifehand.js   the chef's sleepy hand, painted to match
src/lantern.css   the warm look of the menus and HUD, on top of style.css
art/              pictures of the veg (without faces), the specials, the knife and the board
src/cast/         who the veg are: one file each for their faces, habits, reactions, escape and voice (see STYLE.md)
src/game.js       play, animation, music slots, watch mode, keys
src/sfx.js        sound effects made in code: the instruments and the small everyday sounds
src/sfx-match.js  what matching, cascades and specials sound like
src/sfx-escape.js each veg's getaway, timed to its animation in src/cast/
src/kitchen.js    the 3D chef and kitchen: models, lights, steam, snow, poses
src/scenes.js     the smaller chef scenes, and the live kitchen behind the board
src/stories/      the six chapter stories, one file each (see STAGE.md)
src/beds.js       who lives in the garden: one bed per cleared level, kept in the save
src/garden.js     the back garden: the 3D place, arrivals, visits, and a painted version for when 3D can't start
models/           chef, kitchen props and textures
vendor/           three.js 0.170 and its loaders (MIT licence)
music/            tracks from Cadence (see Music below)
manifest.webmanifest, icons/   what a phone needs to install the game
tests/bot.mjs     plays every level, and the sleepy hand examples, with the bot and checks the rules hold
tests/daily.mjs   checks today's board for every date, and that everyone gets the same one
tests/story.mjs   pictures of a chapter story at chosen moments
tests/beds.mjs    checks garden beds, old saves and long level lists
tests/levels.mjs  checks the levels are well formed, winnable and fair
watch/            the show at ?watch=1: its styles, cameras and player (see watch/README.md); watch.json lists them
levels/           the level factory: candidates, pretend players, judges' scores (see levels/README.md)
tests/play.mjs    opens the page (give it the address) in a headless browser and takes screenshots
tests/cast.mjs    draws every face, act and escape of one veg on a sheet: node tests/cast.mjs 4 /tmp/shiitake
tests/crowd/     a table for AI playtesters: opens the game with a clock they control, so they can look, touch and wait
tests/life.cjs    the same for the lifelike veg: node tests/life.cjs 4 /tmp/shiitake.png, or moods for every face
tests/crowd/marathon.mjs  a robot that plays every level in the real page and checks picture, counters and rules after each move
tests/sounds.mjs  renders the sound effects to WAV files and measures how loud and long they are
tests/icons.mjs   draws the app icons from src/art.js
tests/shrink.mjs  makes a 3D model smaller for the web (see the note at its top)
docs/             screenshots
BRIEF.md          design brief
```

To change the game, edit the files in `src/` and run `node build.mjs`. To check the rules and level balance: `node tests/bot.mjs 40` and `node tests/levels.mjs`. To make or reorder levels, see `levels/README.md`.

The veg were made for this game with GPT Image, and the specials, knife and board with Meshy's image tools (`art/`), put on screen by `src/produce.js`. The veg pictures have no faces: the faces, arms, tears and steam are drawn in code by `src/lifekit.js`, so each veg can act the part written for it in `src/cast/`. If the pictures can't load, the game plays with veg drawn wholly in code (`src/art.js`). The chef and the kitchen props are 3D models made for this game with Meshy, then shrunk for phones (meshopt and WebP). The chef's face is one picture with four expressions, `models/chef-face.webp`, which `src/kitchen.js` projects onto his head. The characters, names and setting are original.

## Music

Each chapter has its own tune, and so does the garden, all made in Cadence for this game. Only the tune that is playing is downloaded.

| File in `music/` | Tune | Key |
|---|---|---|
| `ch1-early-morning.mp3` | First Light | D |
| `ch2-mid-morning.mp3` | Lunchtime Rush | C |
| `ch3-lunch-lull.mp3` | Market Basket | G |
| `ch4-tea-time.mp3` | Tea Break | F |
| `ch5-closing-up.mp3` | Dinner Service | B flat |
| `ch6-midnight.mp3` | Midnight Snack | E flat |
| `garden.mp3` | Snowmelt Garden | E |

Lunchtime Rush and Market Basket were written for each other's chapters. They are swapped because nobody comes in at lunch.

To change one, replace the file and run `node build.mjs`. The sound effects move to the tune's key: if the new tune is in another key, change `TUNE_KEY` in `src/game.js`. If a file is missing, chapters play `board.mp3` and the garden plays `sleep.mp3`. Tunes loop, so the end should run straight into the start. Aim for about -16.5 LUFS, like the others, and under 1 MB each.

## After Hours

Choose **Soosh: After Hours** on the title screen, or open [the After Hours entry](after-hours/index.html). This edition has the new 3D kitchen opening, a first carrot escape and a freezer follow-on. The chopping board sits fully on the walnut counter throughout the landing. You can skip the opening or turn it off in Settings. It streams a local 3.4 MB MP4 and goes directly to the puzzle if playback is unavailable.

Classic Soosh keeps its own local save. After Hours has separate saved progress, so its revised opening puzzles cannot overwrite classic stars or settings. The owner's previous private-site save remains with that site because browser saves are per site.

To rebuild or test the After Hours edition:
```sh
node after-hours/build.mjs
cd after-hours && node tests/opening.cjs && node tests/spatial-intro.cjs
```
