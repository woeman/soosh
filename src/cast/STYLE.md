# The cast: style guide

Seven scared veg, seven temperaments. A player who watches the board for a minute should be able to say who is who without reading a word.

## The seven

| File | Veg | Temperament | Deepest fear | Contrast to keep |
|---|---|---|---|---|
| 0-cucumber.js | Cucumber | Pretends to be perfectly calm. Isn't. | Being sliced into rounds, and anyone noticing the sweat | The bluffer: everything starts nonchalant and cracks |
| 1-carrot.js | Carrot | Would-be hero. Volunteers first, thinks second. | The peeler, and looking scared in front of the others | The brave one: big, forward, a bit clumsy |
| 2-avocado.js | Avocado | Gentle worrier who looks after the stone in their tummy like a baby | Going from "not ripe" to "too ripe", and anything happening to the stone | The parent: soft, protective, always checking the stone |
| 3-radish.js | Radish | Tiny and furious. Fear comes out as temper. | Being grated, and being called cute | The hothead: fast, sharp, puffs of steam |
| 4-shiitake.js | Shiitake | Painfully shy. Hides under the cap. | Being looked at | The hider: small, slow, peeks out |
| 5-lemon.js | Lemon | Sour, melodramatic, bursts into tears (juice) at anything | Being squeezed | The drama: floods, big gestures, recovers instantly |
| 6-eggplant.js | Eggplant | Grand and theatrical. Faints beautifully. | An undignified end, such as a deep fryer | The aristocrat: slow, elegant, heavy-lidded, swoons |

## Tone

- Cute, gentle and funny. Fear is sweet, never gory: nobody is cut, hurt, peeled or bleeding, and no blades touch anyone. A fear is shown by the reaction to it, not by the thing happening.
- One clear idea per act. It must read in under a second at phone size, where a veg is about 35 pixels across. If it only works big, make it bigger and simpler or drop it.
- Classic timing: a small wind-up, a quick action, a hold so the eye catches it, then settle. Ease in and out. Nothing teleports.
- Original. No poses, props or jokes borrowed from existing characters. No text, letters or speech bubbles.

## Drawing rules

- Build faces from `Cast.Kit` (eyes, wide, shut, brows, mouth, blush, drop, puff). Same ink colour, same line weights. Draw something new only when the kit has no word for it.
- Arms are `Kit.arm` (ink stick, mitten in the body colour) and legs are `Kit.legs`. Limbs appear only while acting or escaping, never at rest.
- The veg must stay recognisable at every moment: this is a matching game. Never change the body's main colour (a slight flush is fine), never cover more than a third of the body for long, and never look like another veg.
- On the board, stay inside your own cell: about 1.2r from the centre in each direction, up to 1.45r upwards for a moment. Escapes may use more room.
- Resting faces matter most, because they are on screen all the time. `faces.scared` is the resting face: it must look scared and also like this character.
- No `shadowBlur`, no `filter`, no new canvases per frame, no allocation-heavy loops. Up to 64 veg are drawn 60 times a second on a phone.
- Everything is a pure function of `f`. No `Math.random()`, no stored state, no timers. For variety, use `f.seed`.

## The lifelike look

- When the pictures in `art/` load, `Produce.on` is true and `src/lifekit.js` takes over the functions of `Cast.Kit`. They take the same arguments, so write each act once, with the kit, and it works in both looks.
- The kit also gains `Kit.stream` (pouring tears) and `Kit.mitt` (a round hand). `Produce.body` draws the body or part of it, for leaves, caps and stones that move. `Produce.spot` turns picture pixels into units of r.
- They are chubby babies: round bodies, big glossy eyes set wide apart and low, tiny mouths, rosy cheeks, little feet. `EX` and `EY` in `src/lifekit.js` say where the eyes are; use `LifeKit.EX` rather than a number.
- `art/veg.webp` holds bodies without faces or feet. `Produce.feet` stands them on their own feet, unless the act draws `Kit.legs`. If a body picture changes, measure again: `EYES` and `SIZE` in `src/produce.js`, and the cut lines at the top of the carrot, avocado, radish and shiitake files.
- No outlines or flat bright fills in the lifelike look. Paint anything with a gradient through `LifeKit.pic`, which keeps a picture per size.
- Limbs take the colour of the lifelike skin.
- See your work with `node build.mjs && node tests/life.cjs <veg> out.png 60`, and at 22, the size on a phone.

## The contract

```js
Cast.add(0, {
  fear: 'hide',           // the shared mood they slip into now and then: 'chatter', 'cry' or 'hide' (or your own faces.<that>)
  faces: {                // (c, k, f) centred on the face, k = face size. Leave a mood out to use the shared face from art.js.
    scared, shock, squeeze, freeze, phew, hope, happy, sleep
  },
  idles: [act, act, act], // three nervous habits, played now and then
  on: {                   // reactions
    knife,                //   the knife glints: plays once
    picked,               //   the player's finger is on them: held for as long as that lasts
    bumped,               //   a neighbour just vanished: held for about 0.3 to 0.6 s
    hush,                 //   the chef is awake: held for several seconds. Playing dead, each in their own way
    phew,                 //   he's asleep again: held for 0.9 s
    hope,                 //   part of a possible move: held
  },
  escape,
  voice: { eep, yay },    // (S) => S.tone(from, to, seconds, wave, volume, delay) and S.noise(seconds, from, to, volume, delay, q)
});
```

An **act** is `{ dur, pose, mood, face, back, body, front }`, all optional except `dur`:

- `dur`: seconds. Idles run 1.4 to 2.8 s. For held acts it is the length of the wind-up: `f.q` reaches 1 and stays there while `f.a` keeps counting.
- `pose(f)` returns `{ x, y, rot, sx, sy }`: a shift in units of r, a turn and stretch about the feet. The game fades it in and out.
- `mood`: use a shared mood's face, or a function of `f` that returns one.
- `face(c, k, f)`: draw the whole face yourself (include `Kit.blush`). Return `false` to fall back to the mood's face.
- `back(c, r, f)` and `front(c, r, f)`: props behind and in front, centred on the body. Multiply sizes or alpha by `f.w` so they don't pop.
- `body(c, r, f)`: replaces the body, for the rare act that needs parts to move (a cap lifting, a stone popping out). Copy the shapes from `BODY` in `src/art.js` so it matches exactly.

`f` holds: `q` 0..1 through the act, `a` seconds since it began, `w` 0..1 fade in and out, `t` a running clock, `seed`, `lx`/`ly` where they're looking (-1..1), `blink` 0..1, `wob` shiver, `tear`, `sweat` flags.

An **escape** has the same drawing parts plus the journey, always written as if heading right (the game mirrors it):

- `dur`: at most 2.6 s, and it must leave the board or finish its gag by then. It fades over the last 0.3 s.
- `run(f)` returns `{ x, y, rot, sx, sy, shadow }`, with x and y in **cells** from where they started and `f.tt` seconds since they set off. They have already jumped for joy, so start at 0,0. Set `shadow: true` while on the ground.
- `fly(f)` returns `{ rot, sx, sy }`: most escapes that count towards a goal arc up to the counter in 0.58 s along a path the game sets. Same character, tiny version, `f.fly` is true and `f.q` runs 0..1.
- `trail`: `{ kind: 'dust' | 'drop' | 'spark', every, x, y, col }`, left behind as they go.
- The face is happy at last, but still theirs.

## Voices

Short, soft, never shrill: they are heard hundreds of times. Total under 0.35 s for `eep` and 0.45 s for `yay`, volumes between 0.03 and 0.1. Each has its own register, so together they sound like a choir. Stay on C D E G A (the game's bells use the same notes).

| Veg | Register | Colour |
|---|---|---|
| Eggplant | 260 to 400 Hz | sine, slow slides |
| Avocado | 330 to 530 Hz | warm sine, two gentle notes |
| Cucumber | 390 to 660 Hz | triangle, a whistle that wobbles off pitch |
| Shiitake | 520 to 790 Hz | very quiet sine, breathy noise |
| Carrot | 520 to 880 Hz | triangle, a little fanfare |
| Lemon | 780 to 1320 Hz | sine, wailing slides |
| Radish | 1040 to 1570 Hz | short triangle barks |
