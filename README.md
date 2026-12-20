# Soosh

A cute match-three puzzle game set on a sushi chopping board. The fruit and vegetables on the board are scared: they tremble, sweat and glance at the chef's knife. Line up three or more of a kind and they get their chance to escape, so they cheer and hop off the board.

Between some levels a short 3D scene shows the chef in the kitchen: coming back, noticing the board has changed, fetching more from the cool room, or asleep at the counter because it's a slow trade. Each scene ends with the camera gliding down onto the board, and play carries on in 2D.

There is no timer. Each level has a goal and a number of moves, and running out only offers five more moves or a fresh try.

This is a first prototype. See `BRIEF.md` for the full design brief and open questions.

## Controls

- **Swap:** drag a piece onto a neighbour, or tap one then tap a neighbour.
- **Keys:** arrows or I J K L move the yellow cursor, Space picks a piece, then a direction swaps. In a 3D scene, I J K L turn the camera and Space skips. W toggles watch mode, H shows a hint, Esc pauses.
- **Watch it play:** the game plays itself. Tap anywhere to take over.

## Specials

| Line up | You get | What it does |
|---|---|---|
| 4 in a row | Bamboo roller | Rolls along its row (or column) and frees everyone in it |
| L or T shape | Wasabi puff | Frees everyone around it |
| 5 in a row | Soy fish | Swap it with a piece and every piece of that kind escapes |

Swapping two specials together makes a bigger effect.

## Music

Original tracks from Cadence go in `music/`: `menu.mp3`, `board.mp3`, `chef.mp3`, `sleep.mp3`, and stingers `win.mp3`, `lose.mp3`, `combo.mp3`.

All art is drawn in code for now. The characters, names and setting are original.
