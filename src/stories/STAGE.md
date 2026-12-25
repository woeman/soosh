# Chapter stories: the stage

Each chapter opens with one short, funny scene between the chef and the veg. One file per chapter: `1-early-morning.js` to `6-midnight.js`. `stage.js` holds the shared pieces. They all run in the same module as `src/kitchen.js` and `src/scenes.js`, so everything defined there (`K`, `ROOM`, `BOARD`, `V`, `seg`, `lerp`, `clamp`, `smooth`, `walkTo`, `place`, `stand`, `walkPose`, `carry`, `pour`, `fillCrate`, `restCrate`, `fly`, `sfx`, `THREE`) can be used. Read the scenes in `src/scenes.js` first.

## What a good one is

- One joke, told in pictures: set-up, a twist, a pay-off. Someone who has never seen the game gets it with the sound off. No words, letters or speech: only `? ! ♪ z` and picture bubbles.
- 11 to 16 seconds in all, including the last 2.6 s, when the camera glides down onto the board. The first thing of interest happens within a second.
- Gentle. Nobody is cut, hurt, squeezed or eaten, and the chef is never menacing: sleepy, kind and absent-minded. The veg are fresh produce, and their fear is sweet and funny. Their temperaments are in `src/cast/STYLE.md`.
- Classic timing: wind up, act, hold so the eye catches it, settle. Nothing teleports and nothing pops in or out in view.
- It must read on a phone held upright (390 x 844) first, then on a computer (1100 x 700). Frame the actor: a veg is only 10 cm tall, so go in close for its moment (about 0.5 m away). Few camera moves, slow and motivated; hold still for the joke.
- Every scene ends the same way: the chef asleep on his stool, the veg in their own squares, and the camera above the board. That's where play begins.

## The contract

```js
SCENES.chapter3 = (() => {           // keep your own helpers inside
  return {
    time: 'noon',                    // dawn | morning | noon | tea | dusk | midnight: the light (K.setTime)
    dur: 14, topFrom: 11.4,          // the camera leaves for the board at topFrom, and lands at dur
    cam: [[t, [x, y, z], [lookX, lookY, lookZ], fov], ...],
    start(st) {},                    // choose the cast, make props, place the chef
    update(st, t, dt, snap) {        // one moment. t is seconds; do everything from t
      K.chef.pose(p, t, dt, snap);   // always exactly once, at the end
      return cold;                   // 0..1: how far the cool room door is open (usually 0)
    },
    end() {},                        // put back anything of the kitchen's that you changed
  };
})();
```

- Skip jumps `t` straight to `topFrom`. So from `topFrom` on, `update` must show him asleep (`napPose` or `dropOff`), whatever ran before, and must not touch the veg or props: `goHome` has sent the veg home and hidden everything made with `prop`.
- Put one-off things (sounds, bubbles, changes of mood) in `st.once('name', () => ...)`. Those are ignored after a skip. Everything else must be worked out from `t`, never added up frame by frame.
- `end()` also runs when the scene is cut short. Restore moved kitchen objects there (the cat, lamps, lanterns, clock): the game uses the same kitchen afterwards.
- The kitchen: x left to right, z towards the player, metres. The counter's top is at y 0.92, x -1.75 to 1.75, z -1.13 to 0.41. The board is 0.92 wide, centred on x 0, z -0.2, top 0.945. The chef stands at z -1.4, about 1.75 tall. Cool room door x -2.55 and curtain x 2.75, both on the back wall at z -3. On the counter: rice tub (-1.34), fish bowl (-0.86), lucky cat `K.cat` (0.92), bonsai (1.34), all near z -0.85.
- His movements are `Casual_Walk`, `Sleep_on_Desk`, `Confused_Scratch` and `Shrug`; faces `awake`, `sleep`, `wide`, `happy`. For anything else, give `left` and `right` wrist targets (world points, up to 0.55 m from the shoulder) with `hold` 0..1, plus `look` [yaw, pitch, roll] and `lean`. Ease `hold` in and out. The hand itself doesn't close, so cover grips with the prop.
- `cast(st, VEG.carrot, column, row)` picks an actor near a square. Row 0 is the far edge by the chef. Only use kinds that the level has.
- `act(st, v, {...})` puts an actor somewhere, measured from their own square; `hops(...)` makes the hopping. Call `rest(v)` once they're home. Moods are `scared`, `shock`, `squeeze`, `freeze`, `phew` (bliss), `hope`, `happy`, `sleep`, `chatter`, `cry` and `hide`, but faces are small on a phone, so tell it with movement too: lean, squash, hop, tilt, turn away.
- Veg are flat pictures that face the camera. Things in front of them hide them properly.
- No new files to download, no new models. Props are simple three.js shapes with good materials, or a `picture` drawn in code. They sit beside photo-real models, so give them believable proportions, soft edges and slightly rough materials.
- Sounds: the names in `Sfx` in `src/game.js`, or make one with `Sfx.tone` and `Sfx.noise` (guard with `window.Sfx &&`). Soft and few. Notes from C D E G A.
- Keep it light: it runs on phones. No more than about 25 new meshes, and no new canvases or materials per frame.

## Looking at it

`node build.mjs && node tests/story.mjs 3 /tmp/s3.jpg "0-14/0.5"` makes a sheet of pictures, also at `1100x700`, and with `skip=4` to press Skip at that moment. Look at the sheets, not only the code.
