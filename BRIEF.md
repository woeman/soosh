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

Expressions: scared (big glossy eyes with a watery shine, worried brows, wobbly mouth, sweat drops, the odd tear), shocked (when picked up or when a neighbour vanishes), eyes squeezed shut while falling, hopeful (when part of a possible move, or when they've become a special), and overjoyed when they escape. They shiver in little bursts, blink, and glance at the knife when it glints.

**The chef.** A round, friendly sushi chef in a white jacket, navy apron and headband. Never menacing. He's sleepy and a bit absent-minded.

## Mechanics

- 8 x 8 board (some levels have shaped boards with gaps; the gaps hold little garnishes).
- Swap two neighbours to make a line of 3+. Cascades, refills, and an automatic gentle reshuffle when there's no move left.
- Specials: 4 in a line makes a **bamboo roller** (clears its row or column); L or T makes a **wasabi puff** (clears the 3 x 3 around it); 5 in a line makes a **soy fish** (swap it with any piece to clear every piece of that kind). Special + special combos make bigger effects; fish + fish clears the board.
- Goals: free a number of one kind, melt frost (veg that came out of the cool room), or reach a score. Each level has a move count.
- Win: "All free!", then leftover moves wake up rollers as a bonus. Stars from moves left.
- Hints: after a few idle seconds, a possible move glows and its pieces look hopeful.
- 12 levels in the prototype, tested by a bot.

## Scenes (3D)

Short scenes play before some levels, then the camera glides down onto the board, which is 3D for a moment, and play carries on in 2D.

1. **Opening.** The chef brings a crate out of the cool room and tips the veg onto the board, sharpens his knife (everyone panics), then the bell rings out the front and he wanders off.
2. **Restock.** He comes back, sees the board has changed, scratches his head and goes back into the cool room for more. Frosty veg arrive.
3. **Asleep.** Night. He's asleep at the counter, the clock races, he snores. One brave veg tries to sneak off, he snorts, and it hops back.
4. **Ending.** He comes back to an empty board and can't work out where everything went.

The player can skip any scene. On a computer, I J K L turn the camera during scenes.

## Music

Cadence made original music in a cute, bouncy, Wii-menu spirit (not copies): menu "Fresh Today", the board loop "Chop Chop Shuffle" (plus calm and rush loops), the cool room in 7/8, the chef's nap "Forty Winks", and stingers for level cleared, out of moves and a combo.

## Watch it play

A "Watch it play" button on the title runs the game by itself: a little hand shows each swap, scenes play, and levels carry on. One line on screen says "Watching · tap to play".

## What ChatGPT could explore for art

Please give as many distinct art direction options as possible (8 or more), each with a short name, a few sample images, and your pick. Save them as `ART-DIRECTION.md` plus an `art-direction/` folder on your own branch.

Things worth exploring: the veg characters (face style, outline weight, how scared vs how cute, how they look when they escape); the specials (bamboo roller, wasabi puff, soy fish); the chopping board and counter (hinoki wood, indigo tiles, garnish, the knife); the chef (cute, round, sleepy, with a turnaround sheet for a simple 3D model); the kitchen (cool room door with cold mist, noren curtain, shelves, clock, a window for day and night); the title and logo for "Soosh"; frosty veg and frost on the board; UI (goal chips, move counter, win and "Chef's back!" cards).

Keep it original: no characters, logos or looks from existing games.

## Open questions

- Should escaped veg go somewhere (a garden, a boat, a little village) that fills up over time?
- Cooked food later: how does it fit with the fear story?
- More obstacles: cling wrap, a rubber band around a bunch, a bowl of soy that spreads?
- Does the chef ever get a name?
- Level map: a restaurant menu, a sushi train, a fridge door?
- Should the camera in scenes be controllable on phones too (drag to look)?
