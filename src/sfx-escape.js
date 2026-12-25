/* ===== Sound effects: escaping. Each veg's own getaway, timed to its animation in src/cast/. Built from the instruments in sfx.js. =====
   Quiet foley, under the match sounds. If you change the timing of an escape in src/cast/, change it here too. */
const escapeSounds = ({ clamp, now, tone, noise, mallet, bell }) => {
  const HOP = 0.26, BRISK = 1.3; // as in drawEscaper: a jump for joy, then the escape runs a little faster than real time
  const vary = (v, by) => v * (1 + (Math.random() * 2 - 1) * by);
  // Each veg's register. foot: how its feet sound on wood. zip: a short slide for the light versions. home: its first note in the counter.
  const VEG = [
    { foot: 330, wave: 'triangle', zip: [392, 659], home: 392 },
    { foot: 390, wave: 'triangle', zip: [523, 880], home: 587 },
    { foot: 270, wave: 'sine', zip: [330, 523], home: 330 },
    { foot: 700, wave: 'triangle', zip: [1047, 1568], home: 1047 },
    { foot: 560, wave: 'sine', zip: [523, 784], home: 523 },
    { foot: 480, wave: 'sine', zip: [784, 1319], home: 784 },
    { foot: 210, wave: 'sine', zip: [262, 392], home: 262 },
  ];
  const FISH = { foot: 440, wave: 'sine', zip: [440, 659], home: 440 };
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

  // Everything below is written in the animation's own time (tt) and this turns it into real time.
  // way(tt) is how many cells it has run: the sound moves with it, and fades once it is off the board. loud evens out the scenes.
  function stage(t, { pan = 0, side = 1 }, { way, loud }) {
    const at = tt => HOP + tt / BRISK, edge = (0.55 - side * pan) / 1.1 * 8;
    const place = tt => { const x = way(tt); return { pan: clamp(pan + side * x * 0.13, -0.8, 0.8), k: loud * (1 - 0.6 * clamp((x - edge - 0.8) / 2.5, 0, 1)) }; };
    return {
      foot(tt, vol, f = VEG[t].foot) { const p = place(tt), g = vary(f, 0.05); tone(g, g * 0.6, 0.055, 'triangle', vary(vol, 0.15) * p.k, at(tt), { pan: p.pan, attack: 0.004 }); },
      slide(f0, f1, a, b, vol, o = {}) { const p = place((a + b) / 2); tone(f0, f1, (b - a) / BRISK, o.wave || VEG[t].wave, vary(vol, 0.08) * p.k, at(a), { attack: 0.03, ...o, pan: p.pan }); },
      air(f0, f1, a, b, vol, q = 0.8, attack = 0.03) { const p = place((a + b) / 2), m = vary(1, 0.06); noise((b - a) / BRISK, f0 * m, f1 * m, vary(vol, 0.1) * p.k, at(a), q, { pan: p.pan, attack }); },
    };
  }

  const SCENES = [
    // Cucumber: strolls off whistling a tune that won't stay on pitch, looks behind, "oh", and bolts.
    { loud: 2.6, way: tt => (tt < 1.3 ? Math.min(tt, 1) * 0.85 : 0.73 + 3.2 * (tt - 1.3) + 4.4 * (tt - 1.3) ** 2), play(s) {
      const [a, b, c] = Math.random() < 0.5 ? [523, 440, 587] : [440, 523, 392];
      s.slide(a, a * 1.02, 0.1, 0.4, 0.045); s.slide(b, b * 0.97, 0.4, 0.62, 0.04); s.slide(c, c * 1.05, 0.62, 0.98, 0.045);
      [0.419, 0.838].forEach(tt => s.foot(tt, 0.1));
      s.slide(523, 740, 1.04, 1.24, 0.05); // looks back: "oh?"
      s.air(500, 1700, 1.28, 1.8, 0.09);
      range(0, 6).forEach(n => s.foot(1.3 + n * 0.1309, 0.12 - n * 0.008, 370 + n * 12));
    } },
    // Carrot: charges, catches a toe, sails up and over, lands on its feet with a boing, and marches on.
    { loud: 2, way: tt => (tt < 0.72 ? 1.4 * tt + 1.9 * tt * tt : tt < 1.52 ? 1.99 + 2 * clamp((tt - 0.72) / 0.58, 0, 1) : 4.1 + 2.2 * (tt - 1.52) + 2.2 * (tt - 1.52) ** 2), play(s) {
      range(1, 3).forEach(n => s.foot(n * 0.1848, 0.1 + n * 0.01));
      s.foot(0.72, 0.15, 620); s.air(1500, 700, 0.72, 0.86, 0.09, 1.2, 0.005); // the trip
      s.slide(523, 880, 0.76, 1.03, 0.04); s.slide(880, 440, 1.03, 1.3, 0.04); // head over heels
      s.slide(210, 95, 1.3, 1.52, 0.2, { wave: 'sine', attack: 0.005 }); s.air(600, 260, 1.3, 1.42, 0.1, 0.8, 0.005);
      s.slide(262, 523, 1.37, 1.52, 0.05); // springs back up
      range(9, 12).forEach(n => s.foot(n * 0.1848, 0.12));
    } },
    // Avocado: lifts the stone up high, pads along, tosses it (a little twinkle at the top) and catches it safely.
    { loud: 2.1, way: tt => { const go = Math.max(0, tt - 0.28); return go < 0.4 ? go * go * 3.6 : 0.576 + (go - 0.4) * 2.9; }, play(s) {
      s.slide(330, 440, 0.06, 0.3, 0.05);
      range(1, 4).forEach(n => s.foot(0.28 + n * 0.2094, 0.13));
      s.slide(330, 659, 1.15, 1.43, 0.06); s.slide(1047, 1047, 1.42, 1.72, 0.022, { attack: 0.004 }); s.slide(659, 392, 1.5, 1.75, 0.045);
      s.slide(196, 130, 1.75, 1.87, 0.17, { attack: 0.005 }); s.slide(523, 523, 1.77, 2.15, 0.055, { attack: 0.005 }); // caught: phew
      range(8, 10).forEach(n => s.foot(0.28 + n * 0.2094, 0.12));
    } },
    // Radish: winds itself up like a clockwork toy, click by click, then lets go and spins off humming and steaming.
    { loud: 3.6, way: tt => { const p = Math.max(0, tt - 0.5); return 4.2 * p * p * (p < 0.6 ? p / 0.6 : 1); }, play(s) {
      range(0, 3).forEach(n => s.foot(0.08 + n * 0.1, 0.05 + n * 0.012, 720 + n * 130));
      s.foot(0.5, 0.12, 500); s.air(1500, 2600, 0.5, 0.85, 0.06, 0.9, 0.01); // off, in a puff of steam
      s.slide(523, 1175, 0.5, 1.75, 0.03, { attack: 0.2 });
      [0.098, 0.442, 0.742, 1.037].forEach((p, n) => s.air(900 + n * 200, 1500 + n * 200, 0.45 + p, 0.65 + p, 0.075, 1.4, 0.06)); // one whirr each time it comes round
      range(1, 3).forEach(n => s.foot(0.5 + n * 0.349, 0.08));
    } },
    // Shiitake: tiptoes, freezes, lifts its cap with a tiny "hm?", puts it back, and scurries.
    { loud: 2.7, way: tt => 0.95 * clamp((tt - 0.2) / 0.6, 0, 1) + 6 * clamp((tt - 1.45) / 0.95, 0, 1) ** 1.4, play(s) {
      range(3, 6).forEach(n => s.foot(n * 0.1231, 0.075));
      s.air(1100, 1900, 0.8, 0.98, 0.05, 1.2); s.slide(523, 659, 0.92, 1.2, 0.035);
      s.air(1300, 600, 1.36, 1.5, 0.06, 1, 0.01); // the cap goes back on
      range(0, 5).forEach(n => s.foot(1.5115 + n * 0.1231, 0.1 - n * 0.006, 600));
      s.air(700, 1500, 1.5, 2.1, 0.035);
    } },
    // Lemon: squeezes itself, whizzes round like a balloon let go, sputters dry, "uh-oh", then one last squirt.
    { loud: 3.1, way: tt => { const u = 1 - (1 - clamp((tt - 0.45) / 0.95, 0, 1)) ** 1.6; return 1.2 * u + 0.78 * Math.sin(u * Math.PI * 2) + 11 * Math.max(0, tt - 1.75) ** 1.7; }, play(s) {
      s.slide(587, 784, 0.1, 0.44, 0.03, { attack: 0.1 });
      s.air(1400, 2300, 0.45, 0.62, 0.09, 1, 0.006); s.air(2100, 1100, 0.46, 1.4, 0.08, 0.9, 0.25);
      s.slide(784, 1319, 0.47, 0.82, 0.04); s.slide(1319, 659, 0.8, 1.3, 0.035);
      [1.16, 1.25, 1.35].forEach((tt, n) => s.air(1000 - n * 130, 700 - n * 100, tt, tt + 0.07, 0.1 - n * 0.02, 1.5, 0.006));
      s.slide(784, 659, 1.44, 1.7, 0.035); // hangs there
      s.air(1200, 2500, 1.75, 2.2, 0.1, 0.9, 0.01); s.slide(784, 1568, 1.75, 2.1, 0.045);
    } },
    // Eggplant: a deep bow, down and up, then a waltz: one-two-three, one turn to the bar.
    { loud: 2.5, way: tt => { const g = Math.max(0, tt - 0.75), e = Math.min(1, g / 0.5); return e * e * (3 - 2 * e) * g * 4.6; }, play(s) {
      s.air(700, 350, 0.08, 0.36, 0.05, 0.8, 0.08); s.slide(392, 262, 0.08, 0.42, 0.055, { attack: 0.06 }); s.slide(262, 392, 0.5, 0.76, 0.05, { attack: 0.06 });
      const beat = 0.92 / 3, bars = Math.random() < 0.5 ? [[262, 392, 392], [294, 440, 440]] : [[262, 330, 392], [294, 440, 392]];
      bars.forEach((bar, n) => {
        const one = 0.75 + n * 0.92; s.foot(one, 0.12);
        bar.forEach((f, k) => s.slide(f, f, one + k * beat, one + k * beat + (k ? 0.3 : 0.55), k ? 0.045 : 0.09, { attack: 0.01 }));
        s.air(500, 1000, one + 0.1, one + 0.75, 0.045, 0.8, 0.2); // the swish of the turn
      });
    } },
  ];

  // Crowd control. In any 0.6 s two different veg get their whole scene, the next few a light version, and the rest run off in silence.
  // Three of a kind move in perfect step, so one scene is enough for all of them.
  // `load` is roughly how many notes the scenes still have to play, which keeps a long cascade from using up all the notes.
  let runs = [], load = 0, seen = 0, flights = [], count = 0, last = -9;
  const recent = (list, t) => list.filter(e => t - e.at < 0.6);
  function light(v, { pan = 0, side = 1 }) {
    const d = HOP + 0.03 + Math.random() * 0.06, m = vary(1, 0.04);
    tone(v.zip[0] * m, v.zip[1] * m, 0.2, v.wave, 0.1, d, { pan: clamp(pan + side * 0.15, -0.8, 0.8), attack: 0.03 });
    noise(0.28, 600 * m, 1500 * m, 0.13, d + 0.02, 0.8, { pan: clamp(pan + side * 0.3, -0.8, 0.8), attack: 0.08 });
  }
  function runOff(t, o = {}) {
    const n = now(); runs = recent(runs, n); load = Math.max(0, load - (n - seen) * 14); seen = n;
    const full = !o.plain && SCENES[t] && load < 20 && runs.filter(e => e.full).length < 2 && !runs.some(e => e.full && e.t === t);
    if (!full && runs.filter(e => !e.full).length >= 3) return;
    runs.push({ at: n, t, full }); load += full ? 14 : 2;
    if (full) SCENES[t].play(stage(t, o, SCENES[t])); else light(VEG[t] || FISH, o);
  }

  // Up to the counter: 0.58 s in the air. Each is a slide and a breath of wind; [wind from, to, volume], and the cucumber notices the drop halfway.
  const WIND = [[500, 1100, 0.16], [600, 1700, 0.2], [400, 800, 0.15], [1300, 2100, 0.12], [900, 1500, 0.13], [1900, 1100, 0.15], [350, 700, 0.15]];
  function flyUp(t, { pan = 0 } = {}) {
    const n = now(), v = VEG[t] || FISH, w = WIND[t] || WIND[0]; flights = recent(flights, n); const k = flights.length; if (k >= 5) return;
    flights.push({ at: n });
    const m = vary(1, 0.03), [a, b] = v.zip, d = HOP + k * 0.035, vol = k < 2 ? 1 : 0.6;
    if (k < 2) noise(0.5, w[0] * m, w[1] * m, w[2] * 1.1, d, 0.8, { pan, attack: 0.2 });
    if (t === 0 && !k) { tone(a * m, 523 * m, 0.28, v.wave, 0.12, d, { pan, attack: 0.08 }); tone(523 * m, 784 * m, 0.24, v.wave, 0.13, d + 0.27, { pan, attack: 0.02 }); }
    else tone(a * m, b * m, 0.48, v.wave, 0.1 * vol, d, { pan, attack: 0.16 });
  }

  // Into the counter. Several often land at the same instant: they are spread into a quick run up the scale.
  const SCALE = [262, 294, 330, 392, 440]; // C D E G A
  const note = i => SCALE[i % 5] * 2 ** Math.floor(i / 5);
  const HOME = VEG.map(v => { let i = 0; while (note(i) < v.home - 5) i++; return i; });
  function counted(t, { pan = 0 } = {}) {
    const n = now(); if (n - last > 1) count = 0;
    const when = Math.max(n, last + 0.07); if (when - n > 0.36) return; // a crowd: enough notes are on their way
    const up = count > 5 ? 1 + (count - 1) % 5 : count, f = note((HOME[t] || 0) + up), d = when - n; count++; last = when;
    const vol = vary(0.125, 0.08) * (d ? 0.7 : 1);
    if (t === 1 || t === 3 || t === 5) bell(f, vol * 1.6, d, { pan, len: 0.45 }); else mallet(f, vol * 1.35, d, { pan, hard: 0.3, wet: 0.2 });
  }
  return { runOff, flyUp, counted };
};
