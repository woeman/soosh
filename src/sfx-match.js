/* ===== Sound effects: matching. Lining veg up, cascades, specials, frost. Built from the instruments in sfx.js. ===== */
const matchSounds = ({ clamp, now, tone, noise, mallet, bell }) => {
  const SCALE = [261.63, 293.66, 329.63, 392, 440]; // C D E G A
  // Notes are counted in steps up that scale from middle C: 0 is C, 4 is A, 5 the next C, -1 the A below.
  const note = i => SCALE[((i % 5) + 5) % 5] * Math.pow(2, Math.floor(i / 5));
  const any = a => a[Math.floor(Math.random() * a.length)];
  const about = (v, by = 0.12) => v * (1 - by + Math.random() * by * 2); // never quite the same twice
  // How many times something has sounded in the last moment, so a crowd can be thinned out.
  const crowd = gap => { let from = -9, n = 0; return () => { const t = now(); if (t < from || t - from > gap) { from = t; n = 0; } return n++; }; };
  const pops = crowd(0.07), cracks = crowd(0.07);
  // one knock on wood: a low pitch that drops, and a dull click
  const knock = (f, vol, delay = 0, pan = 0) => { tone(f, f * 0.66, 0.07, 'triangle', vol, delay, { pan, attack: 0.003 }); noise(0.025, 1500, 700, vol * 0.7, delay, 1.2, { pan, attack: 0.002 }); };
  // one knock on hollow bamboo: a short ringing tube with a breath of air in it
  const tube = (i, vol, delay = 0, pan = 0) => { const f = note(i); tone(f, f * 0.98, 0.1, 'sine', vol, delay, { pan, attack: 0.002, wet: 0.3 }); noise(0.05, f * 2.4, f * 2, vol * 1.3, delay, 7, { pan, attack: 0.002 }); };
  // a drop of water: a pitch that hops up
  const drop = (f, vol, delay, pan) => tone(f, f * 1.9, 0.08, 'sine', vol, delay, { pan, wet: 0.4, attack: 0.008 });

  return {
    select: () => { mallet(note(any([8, 9, 9])), about(0.075), 0, { hard: 0.3, len: 0.14 }); tone(420, 300, 0.05, 'triangle', 0.05, 0, { attack: 0.003 }); },
    swap: () => {
      const f = about(330, 0.06);
      noise(0.13, 500, 1100, 0.16, 0, 0.9, { attack: 0.04 });
      knock(f, about(0.17), 0.01, -0.12); knock(f * 1.22, about(0.2), 0.095, 0.12);
    },
    nope: () => { // two muffled notes stepping down, like a small shake of the head
      const i = any([2, 3]);
      mallet(note(i), about(0.12), 0, { hard: 0.1, len: 0.16 }); mallet(note(i - 1), about(0.1), 0.11, { hard: 0.1, len: 0.2 });
    },

    // A thump on the board, then a chord rolled upwards. The top note climbs a step with each cascade.
    match: ({ n = 3, chain = 0, pan = 0 } = {}) => {
      const big = clamp((n - 3) / 9, 0, 1), up = Math.min(chain, 6), v = about(0.13 + big * 0.17 + up * 0.02, 0.07), top = 5 + up;
      tone(about(165, 0.05), 62, 0.15 + big * 0.12, 'sine', 0.24 + big * 0.14, 0, { pan: pan * 0.5, attack: 0.005 });
      tone(about(392, 0.04), 235, 0.07, 'triangle', 0.13 + big * 0.1, 0, { pan, attack: 0.003 }); // the board itself, for speakers too small to thump
      noise(0.05, 900, 320, 0.26 + big * 0.14, 0, 0.9, { pan, attack: 0.003 });
      const [low, mid] = any([[5, 2], [5, 3], [4, 2], [6, 3]]), roll = about(0.016, 0.3), len = 0.32 + big * 0.2, o = { pan, wet: 0.2, len };
      mallet(note(top - low), v, 0.004, { ...o, hard: 0.2 });
      mallet(note(top - mid), v * 0.8, 0.004 + roll, { ...o, hard: 0.3 });
      mallet(note(top), v * 0.95, 0.004 + roll * 2, { ...o, hard: 0.4 });
      // more veg, more chord: a warm note underneath, one on top, then a small bell
      if (n >= 4) tone(note(top - 10), note(top - 10), len + 0.1, 'triangle', v * 0.75, 0.004, { pan: pan * 0.5, attack: 0.012 });
      if (n >= 5) bell(note(top + 3), v * 0.32, 0.01 + roll * 3, { pan, len: 0.45 + big * 0.3 });
      if (n >= 7) tone(note(top + 5), note(top + 5), 0.4, 'sine', v * 0.22, 0.01 + roll * 4, { pan, wet: 0.4, attack: 0.004 });
    },
    // One small round pluck per veg. A line of them ripples upwards; in a crowd only some are heard.
    pop: (chain = 0, k = 0, { pan = 0 } = {}) => {
      const j = pops(); if (j > 5 || (k > 11 && k % 2) || (k > 31 && k % 4)) return;
      const f = note(5 + Math.min(chain, 4) + [0, 2, 3, 5, 4, 6][j]), v = about(0.075) / (1 + j * 0.13), d = 0.045 + j * 0.042;
      tone(f, f, 0.2, 'sine', v, d, { pan, wet: 0.25, attack: 0.004 });
      if (j < 5) tone(f * 0.5, f * 0.34, 0.055, 'triangle', v * 0.9, d, { pan, attack: 0.003 });
      if (j < 3) noise(0.02, 2000, 1100, v * 0.5, d, 1, { pan, attack: 0.002 });
    },
    // A run of notes going up: three for a cascade of 2, six for 5 and over.
    cheer: (chain = 2) => {
      const c = clamp(chain, 2, 5), run = c + 1, from = 6 + (c >> 1), gap = 0.06, leap = any([[0, 2, 3, 5, 7, 8], [0, 1, 3, 5, 6, 8], [0, 2, 4, 5, 7, 8]]);
      for (let j = 0; j < run; j++) {
        const f = note(from + leap[j]), v = about(0.075 + c * 0.017) * (0.75 + j / run * 0.35), d = 0.13 + j * gap, pan = (j / (run - 1) - 0.5) * 0.5;
        if (j === run - 1) bell(f, v, d, { pan, len: 0.3 + c * 0.05 }); else tone(f, f, 0.22, 'sine', v, d, { pan, wet: 0.4, attack: 0.004 });
      }
      if (c > 3) noise(0.3, 1800, 3800, 0.035, 0.13, 0.8, { attack: 0.2 });
    },
    settle: (n = 1) => {
      const taps = clamp(Math.ceil(n / 2.5), 1, 6);
      for (let j = 0; j < taps; j++) { const f = about(240, 0.2); tone(f, f * 0.6, 0.055, 'triangle', about(0.14, 0.3), j * 0.028 + Math.random() * 0.014, { pan: Math.random() * 0.8 - 0.4, attack: 0.003 }); }
      noise(0.06, 700, 350, 0.08, 0, 0.8, { attack: 0.004 });
    },

    make: ({ s = 1, pan = 0 } = {}) => {
      if (s === 3) { // wasabi: a fizz that swells, peppery specks, two bright notes
        noise(0.3, 1500, 3600, 0.2, 0, 1.2, { pan, attack: 0.16 });
        for (let j = 0; j < 5; j++) noise(0.025, about(3200), 2400, about(0.3, 0.3), 0.05 + j * 0.04 + Math.random() * 0.02, 5, { pan: pan + Math.random() * 0.4 - 0.2, attack: 0.002 });
        mallet(note(7), 0.18, 0.06, { pan, wet: 0.3, hard: 0.5, len: 0.25 }); mallet(note(10), 0.2, 0.15, { pan, wet: 0.3, hard: 0.5, len: 0.35 });
      } else if (s === 4) { // soy fish: drops, then a small shimmer of bells
        drop(330, 0.24, 0, pan - 0.1); drop(440, 0.2, 0.09, pan + 0.1);
        [8, 10, 12, 15].forEach((i, j) => bell(note(i), about(0.14), 0.1 + j * 0.065, { pan: pan + (j - 1.5) * 0.12, len: 0.5 }));
        noise(0.25, 700, 1700, 0.12, 0, 1.5, { pan, attack: 0.1 });
      } else { // bamboo: the sticks click together, then ring as one
        [3, 5, 7].forEach((i, j) => tube(i, about(0.22), j * 0.065, pan + (j - 1) * 0.12));
        mallet(note(10), 0.17, 0.2, { pan, wet: 0.3, hard: 0.3, len: 0.35 }); mallet(note(5), 0.18, 0.2, { pan, wet: 0.3, hard: 0.2, len: 0.4 });
      }
    },
    // Down a column it's a little lower, and stays where it is. Along a row it crosses from left to right.
    roll: ({ pan = 0, col = false } = {}) => {
      const base = col ? 0 : 2; let d = 0;
      noise(0.55, 300, 620, 0.75, 0, 0.9, { pan, attack: 0.12 }); // the rumble under it
      tone(131, 196, 0.5, 'triangle', 0.13, 0, { attack: 0.1 });
      for (let j = 0; j < 7; j++) { tube(base + [0, 2, 1, 3, 2, 4, 3][j], about(0.45) * (1 - j * 0.07), d, col ? pan : clamp(-0.5 + j * 0.17 + pan * 0.3, -1, 1)); d += about(0.062 + j * 0.004, 0.15); }
    },
    puff: ({ pan = 0, r = 1 } = {}) => {
      const big = clamp(r - 1, 0, 2);
      noise(0.32 + big * 0.14, 950, 280, 1.5 + big * 0.35, 0, 1, { pan, attack: 0.025, wet: 0.2 }); // poff
      tone(150 - big * 15, 52, 0.24 + big * 0.1, 'sine', 0.32 + big * 0.08, 0, { pan: pan * 0.5, attack: 0.012 });
      noise(0.4, 3400, 2400, 0.1, 0.06, 1.6, { pan, attack: 0.08 }); // and the tingle in the nose
      for (let j = 0; j < 5 + big * 2; j++) { const f = note(any([12, 13, 14, 15])); tone(f, f, 0.12, 'sine', about(0.06, 0.3), 0.1 + j * 0.05 + Math.random() * 0.02, { pan: clamp(pan + Math.random() - 0.5, -1, 1), wet: 0.5, attack: 0.004 }); }
    },
    fish: ({ pan = 0 } = {}) => {
      noise(0.28, 700, 1900, 0.5, 0, 0.9, { pan, wet: 0.2, attack: 0.03 }); noise(0.3, 1700, 600, 0.22, 0.16, 1, { pan, attack: 0.05 });
      drop(290, 0.26, 0, pan); drop(390, 0.2, 0.1, pan);
      const from = any([5, 6]);
      for (let j = 0; j < 6; j++) bell(note(from + j * 2 - (j > 3 ? 1 : 0)), about(0.18), 0.05 + j * 0.05, { pan: clamp(pan + (j - 2.5) * 0.14, -1, 1), len: 0.5 });
    },
    crack: ({ pan = 0, last = false } = {}) => {
      const j = cracks(); if (j > 3) return;
      const v = 1 / (1 + j * 0.5), d = j * 0.03;
      [0, 0.028, 0.07].forEach((at, i) => noise(0.035, about(2300 - i * 350), 1300, about(0.7, 0.2) * v, d + at * about(1, 0.2), 3, { pan, attack: 0.002 }));
      tone(note(any([12, 13])), note(12), 0.07, 'sine', 0.07 * v, d, { pan, attack: 0.002 });
      if (last && j < 2) [10, 12, 14].forEach((i, k) => bell(note(i + any([0, 1])), about(0.08) * v, d + 0.09 + k * 0.06, { pan: pan + (k - 1) * 0.15, len: 0.35 }));
    },

    win: () => { [5, 7, 8, 10].forEach((i, j) => mallet(note(i), about(0.1), j * 0.085, { wet: 0.4, hard: 0.3, len: 0.35, pan: (j - 1.5) * 0.15 })); bell(note(12), 0.06, 0.36, { len: 0.5 }); },
    lose: () => { [[4, 0], [3, 0.15], [2, 0.34]].forEach(([i, d], j) => mallet(note(i), about(0.12) * (1 - j * 0.12), d, { wet: 0.3, hard: 0.1, len: 0.3 })); tone(180, 120, 0.12, 'sine', 0.08, 0.34); },
  };
};
