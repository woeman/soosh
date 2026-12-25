# Soosh: design brief

## The idea

A cute, approachable match-three on a sushi preparation board. Everything on the board is fresh produce, and every piece is scared that something is about to happen to it. When three or more of a kind line up, they get their chance to escape the chopping board: they turn happy and hop away.

It's its own game, not a copy of any existing match-three. Nothing (names, art, sounds, level layouts, power-up looks) should be taken from another game.

Phone first, portrait. It should also play on a computer with the keyboard alone.

## Mood

- Cute and gentle. The fear is sweet and funny, never gory: nothing is ever cut on screen.
- No time pressure anywhere. No timers, no lives, no waiting.
- Running out of moves is soft: the chef comes back, and the player can take five more moves or try again.
- Kitchen life is a bit boring for the chef. He wanders off, comes back puzzled, naps at the counter.

## Characters

**The veg** (fresh only for now; cooked food comes later):

| Piece | Look |
|---|---|
| Cucumber | short, bumpy, dark green, little yellow flower at the tip |
| Carrot | chunky orange, leafy top |
| Avocado half | creamy green flesh, the stone as a round tummy |
| Radish | round pink-red, white tip, two leaves |
| Shiitake | brown speckled cap, face on the stem |
| Lemon | yellow, pointy ends, one leaf |
| Eggplant | glossy purple, green cap |

Expressions (all drawn in code now): scared (big glossy eyes with a watery shine, worried brows, wobbly mouth, sweat drops, the odd tear), shocked (when picked up or when a neighbour vanishes), eyes squeezed shut while falling, hopeful (when they're part of a possible move, or when they've become a special), and overjoyed when they escape. They shiver in little bursts, blink, and glance at the knife when it glints.

Each veg also has its own personality, with its own habits, reactions, escape and voice. See `src/cast/STYLE.md`.

**The chef.** A round, friendly sushi chef in a white jacket, navy apron and headband. Never menacing. He's sleepy and a bit absent-minded.

## Mechanics

- 8 x 8 board (some levels have shaped boards with gaps; the gaps hold little garnishes).
- Swap two neighbours to make a line of 3+. Cascades, refills, and an automatic gentle reshuffle when there's no move left.
- Specials:
  - 4 in a line: **bamboo roller**, clears its row or column.
  - L or T: **wasabi puff**, clears the 3 x 3 around it.
  - 5 in a line: **soy fish** (the little fish-shaped soy bottle), swap it with any piece to clear every piece of that kind.
  - Special + special combos: cross, big cross, big puff, fish + special turns a whole kind into that special, fish + fish clears the board.
- Goals: free a number of one kind, melt frost (veg that came out of the cool room), or reach a score. Each level has a move count.
- Win: "All free!", then leftover moves wake up rollers as a bonus. Stars from moves left.
- Hints: after a few idle seconds, a possible move glows and its pieces look hopeful.
- 12 levels in the prototype, tested by a bot (see `tests/bot.mjs`).

## Scenes (3D)

Short scenes play before some levels, then the camera glides down onto the board, which is 3D for a moment, and play carries on in 2D.

1. **Opening.** The chef brings a crate out of the cool room and tips the veg onto the board, sharpens his knife (everyone panics), then the bell rings out the front and he wanders off.
2. **Restock.** He comes back, sees the board has changed (some veg have gone), scratches his head and goes back into the cool room for more. Frosty veg arrive on the board.
3. **Asleep.** Night. He's asleep at the counter, the clock races, he snores. One brave veg tries to sneak off, he snorts, and it hops back.
4. **Ending.** He comes back to an empty board and can't work out where everything went.

The player can skip any scene. On a computer, I J K L turn the camera during scenes.

## Music

Cadence is making original music in a cute, bouncy, Wii-menu spirit (not copies): menu "Fresh Today", the board loop "Chop Chop Shuffle" (plus calm and rush loops), the cool room in 7/8, the chef's nap "Forty Winks", and stingers for level cleared, out of moves and a combo. The prototype plays them from `music/` per scene.

## Watch it play

A "Watch it play" button on the title runs the game by itself: a little hand shows each swap, scenes play, and levels carry on. One line on screen says "Watching · tap to play".

## What ChatGPT could explore for art

Please give as many distinct art direction options as possible (8 or more), each with a short name, a few sample images, and your pick. Save them as `ART-DIRECTION.md` plus an `art-direction/` folder on your own branch.

Things worth exploring:
- The veg characters: face style (big glossy eyes vs dot eyes), outline weight, how scared vs how cute, how they look when they escape.
- Specials: the bamboo roller, wasabi puff and soy fish as characters or objects.
- The chopping board and counter: hinoki wood, indigo tiles, garnish in the gaps, the knife.
- The chef: a cute, round, sleepy sushi chef. Turnaround sheet for a simple 3D model.
- The kitchen: cool room door with cold mist, noren curtain, shelves, a clock, a window for day and night.
- The title and logo for "Soosh".
- Frosty veg from the cool room and frost on the board.
- UI: goal chips, move counter, win and "Chef's back!" cards.

Keep it original: no characters, logos or looks from existing games.

## Where the escaped veg go

The chef's back garden, in the snow behind the kitchen, while he sleeps at the lit window. Each cleared level adds one bed, and each bed melts a circle of spring. It was picked from five pitches (a garden, a boat, a village, a hot spring, a patchwork quilt). It is a reason to come back, never a chore: nothing to water, nothing to buy, no timer, nothing lost.

## Open questions

- Cooked food later: how does it fit with the fear story (it's already cooked)?
- More obstacles: cling wrap, a rubber band around a bunch, a bowl of soy that spreads?
- Does the chef ever get a name?
- Level map: a restaurant menu, a sushi train, a fridge door?
- Should the camera in scenes be controllable on phones too (drag to look)?
