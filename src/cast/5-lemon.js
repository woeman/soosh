/* ===== Lemon: sour, melodramatic, and in floods of tears at anything. Over it a second later. Terrified of being squeezed. ===== */
{
  const K = Cast.Kit, { TAU, INK, clamp, smooth, part, hump } = K;
  const SKIN = '#ffdf4d', TEAR = '#8fd0ff', TEAR_EDGE = '#3f8fd0', JUICE = '#fff27a', JUICE_EDGE = '#d99a00';
  // The body leans, so the shoulders sit where its slanted sides really are. Hands held up to the face come from
  // the lower edge instead: arms swung in from the sides look like a big grin at phone size. TIP is the lower pointy end.
  const SHOULDER = [[-0.7, 0.14], [0.7, 0.1]], ELBOW = [[-0.4, 0.58], [0.46, 0.54]], TIP = [-0.9, 0.33], LEAN = 0.35;
  const mix = (a, b, q) => a + (b - a) * q;

  // ---------- parts of the face ----------
  // the most tragic brows on the board
  const tragic = (c, k, up = 0) => K.brows(c, k, 0.37 + up, 0.17 + up, { weight: 1.1 });
  // a trembling lip that is about to go
  const lip = (c, k, f, o = {}) => K.mouth(c, k, 'frown', { w: 1.05 + Math.sin(f.t * 9) * 0.07, dx: Math.sin(f.t * 23) * 0.008, dy: 0.01, ...o });
  // a wail: narrow at the top, wide and wobbling at the bottom
  function wail(c, k, f, open = 1) {
    const w = 0.19 * k, y0 = 0.15 * k, y1 = y0 + 0.3 * k * open, wob = Math.sin(f.t * 31) * 0.02 * k;
    c.fillStyle = INK; c.beginPath(); c.moveTo(-w, y1); c.bezierCurveTo(-w * 1.05, y0 - 0.02 * k, w * 1.05, y0 - 0.02 * k, w, y1); c.quadraticCurveTo(0, y1 - 0.05 * k + wob, -w, y1); c.fill();
    c.lineWidth = 0.05 * k; c.lineJoin = 'round'; c.strokeStyle = INK; c.stroke();
    if (open > 0.5) { c.fillStyle = '#ff7f8f'; c.beginPath(); c.ellipse(0, y1 - 0.075 * k + wob * 0.5, 0.1 * k, 0.05 * k, 0, 0, TAU); c.fill(); }
  }
  // a mouth sucked into a knot
  function knot(c, k, s = 1) {
    c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = 0.06 * k; c.beginPath();
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.52; c.moveTo(Math.cos(a) * 0.03 * k, 0.21 * k + Math.sin(a) * 0.03 * k); c.lineTo(Math.cos(a) * 0.125 * k * s, 0.21 * k + Math.sin(a) * 0.12 * k * s); }
    c.stroke();
  }
  // tears filling the whites of the eyes up to a level (0..1), sloshing
  function brim(c, k, level, slosh, size = 1) {
    const w = 0.135 * k * size, h = 0.155 * k * size, a = mix(1.4, -0.45, level);
    c.fillStyle = 'rgba(110,190,255,0.85)';
    [-1, 1].forEach(s => { c.beginPath(); c.ellipse(s * 0.25 * k, -0.04 * k, w, h, 0, a + slosh, Math.PI - a + slosh); c.fill(); });
  }
  // a fat tear that swells under one eye, then rolls. n: 0..1 through its life
  function roll(c, k, s, n) {
    const go = part(n, 0.55, 1);
    K.drop(c, s * (0.33 + go * 0.05) * k, (0.12 + go * go * 0.3) * k, 0.075 * k * smooth(n / 0.35), 1 - part(n, 0.85, 1));
  }

  // ---------- floods ----------
  // One fountain of tears from an eye, out to the side and down: a stream that swells, thins and breaks up into drops.
  // The water runs from share a to share b of the arc.
  const arc = (r, s, q, size) => { const p = 1 - q; return [s * (0.24 * p * p * p + 1.5 * p * p * q + 3 * p * q * q + 1.0 * q * q * q) * r, (-0.02 * p * p * p - 2.4 * size * p * p * q - 2.4 * size * p * q * q + 0.88 * q * q * q) * r]; };
  function water(c, r, s, a, b, t, size, col, fat) {
    const N = 7, end = Math.min(b, 0.86), right = [];
    c.fillStyle = col; c.beginPath();
    if (end > a) {
      for (let i = 0; i <= N; i++) {
        const q = mix(a, end, i / N), p = arc(r, s, q, size), n = arc(r, s, q + 0.02, size), dx = n[0] - p[0], dy = n[1] - p[1];
        const w = ((0.06 + 0.1 * Math.sin(Math.min(1, q * 1.5) * Math.PI / 2) + Math.sin(q * 19 - t * 24) * 0.015) * Math.sqrt(clamp((end - q) / 0.3)) + fat) * r / Math.hypot(dx, dy);
        c.lineTo(p[0] - dy * w, p[1] + dx * w); right.push(p[0] + dy * w, p[1] - dx * w);
      }
      for (let i = N; i >= 0; i--) c.lineTo(right[i * 2], right[i * 2 + 1]);
      c.closePath();
    }
    for (let i = 0; i < 3; i++) {
      const n = (t * 2.6 + i / 3) % 1, q = 0.72 + n * 0.28; if (q < a || q > b) continue;
      const p = arc(r, s, q, size), z = (0.1 - n * 0.03 + fat) * r, x = p[0] + (i % 2 ? 0.07 : -0.09) * n * r; c.moveTo(x + z, p[1]); c.ellipse(x, p[1], z, z * 1.3, 0, 0, TAU, true);
    }
    c.fill();
  }
  function fountain(c, r, s, a, b, t, size = 1) {
    if (b - a < 0.02) return;
    // filled twice, the edge a little fatter: much quicker than stroking such a wiggly shape
    water(c, r, s, a, b, t, size, TEAR_EDGE, 0.05); water(c, r, s, a, b, t, size, TEAR, 0);
    // light running along it
    const q = (t * 1.6 % 1) * 0.6; if (q < a || q + 0.1 > b) return;
    const p = arc(r, s, q, size), n = arc(r, s, q + 0.1, size);
    c.strokeStyle = '#fff'; c.lineWidth = 0.06 * r; c.lineCap = 'round'; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(n[0], n[1]); c.stroke();
  }
  // several plain tears. list: [x, y, size] in units of r
  function spray(c, r, list) {
    c.fillStyle = TEAR; c.strokeStyle = TEAR_EDGE; c.lineWidth = 0.08 * r; c.lineJoin = 'round';
    list.forEach(([x, y, z]) => { if (z < 0.02) return; x *= r; y *= r; z *= r; c.beginPath(); c.moveTo(x, y - z * 1.6); c.quadraticCurveTo(x + z * 1.2, y - z * 0.1, x, y + z); c.quadraticCurveTo(x - z * 1.2, y - z * 0.1, x, y - z * 1.6); c.stroke(); c.fill(); });
  }
  // the puddle where it lands, with a splash while the water is still coming
  function puddle(c, r, s, wet, splash, t) {
    if (wet <= 0) return;
    c.fillStyle = TEAR; c.strokeStyle = TEAR_EDGE; c.lineWidth = 0.04 * r; c.beginPath(); c.ellipse(s * 0.9 * r, 0.98 * r, 0.27 * r * wet, 0.09 * r * wet, 0, 0, TAU); c.fill(); c.stroke();
    if (splash > 0) spray(c, r, [-1, 1].map(d => { const q = (t * 3 + d * 0.25 + 1) % 1; return [s * 0.95 + d * q * 0.13, 0.88 - Math.sin(q * Math.PI) * 0.22, 0.07 * (1 - q)]; }));
  }

  // ---------- arms and hanky ----------
  // Both arms, growing out of the body. e: how far out they are. from: where they start. big: larger mittens, for the acts that are all about the hands
  function arms(c, r, e, L, R, bend = 0.15, from = SHOULDER, big = 1) {
    if (e <= 0.02) return;
    [L, R].forEach((h, i) => {
      if (!h) return;
      const [x, y] = from[i], hx = h[0] - x, hy = h[1] - y;
      c.save(); c.translate(x * r, y * r); c.scale(e, e); K.arm(c, r, 0, 0, hx, hy, SKIN, i ? bend : -bend);
      if (big > 1) { c.beginPath(); c.arc(hx * r, hy * r, 0.125 * big * r, 0, TAU); c.fill(); c.stroke(); }
      c.restore();
    });
  }
  function hanky(c, r, x, y, s, flap) {
    c.save(); c.translate(x * r, y * r); c.scale(s, s);
    c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 0.05 * r; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-0.24 * r, -0.14 * r); c.quadraticCurveTo(0, -0.2 * r, 0.24 * r, -0.14 * r);
    c.lineTo((0.31 + flap * 0.07) * r, 0.24 * r); c.lineTo(0.1 * r, (0.16 + flap * 0.05) * r); c.lineTo(0, 0.31 * r); c.lineTo(-0.1 * r, (0.16 - flap * 0.05) * r); c.lineTo((-0.31 - flap * 0.07) * r, 0.24 * r);
    c.closePath(); c.fill(); c.stroke(); c.restore();
  }

  // ---------- faces ----------
  const faces = {
    // always one wobble away from tears
    scared(c, k, f) {
      const j = (f.wob || 0) * 0.012;
      K.blush(c, k, 5);
      K.eyes(c, k, { size: 1.02, lx: f.lx, ly: f.ly, blink: f.blink, water: true, dx: Math.sin(f.t * 47) * j, dy: Math.cos(f.t * 53) * j });
      tragic(c, k); lip(c, k, f);
      roll(c, k, (f.seed | 0) % 2 ? 1 : -1, (f.t * 0.28) % 1);
    },
    shock(c, k, f) {
      K.blush(c, k, 5); K.wide(c, k, { size: 1.12, lx: (f.lx || 0) * 0.5, ly: (f.ly || 0) * 0.5 }); tragic(c, k, 0.02); wail(c, k, f, 0.8);
      spray(c, k, [[-0.5, -0.12, 0.08], [0.5, -0.12, 0.08]]);
    },
    // the sourest face there is: everything sucked into the middle
    squeeze(c, k, f) { sour(c, k, 1, f); },
    // full to the brim and not letting one drop out
    freeze(c, k, f) { full(c, k, f, 0.7); K.mouth(c, k, 'pout', { w: 1.2 }); },
    phew(c, k, f) { K.blush(c, k, 5, 1.15); K.shut(c, k, 'rest'); K.brows(c, k, 0.3, 0.2); K.mouth(c, k, 'smile', { w: 1.1 }); K.drop(c, 0.42 * k, 0.1 * k, 0.065 * k); },
    // tears forgotten, stars in the eyes, lip still going
    hope(c, k, f) { K.blush(c, k, 5, 1.2); K.eyes(c, k, { size: 1.1, lx: f.lx, ly: f.ly, blink: f.blink, star: true }); tragic(c, k, 0.02); K.mouth(c, k, 'grin', { open: 0.55, w: 0.8 }); K.drop(c, -0.45 * k, 0.12 * k, 0.065 * k); },
    // weeping, but with joy
    happy(c, k, f) {
      K.blush(c, k, 5, 1.25); K.shut(c, k, 'happy'); K.mouth(c, k, 'grin', { w: 1.1 });
      [-1, 1].forEach(s => K.drop(c, s * 0.44 * k, (-0.02 + Math.sin(f.t * 8 + s) * 0.02) * k, 0.07 * k));
    },
    // sulking in its sleep, one tear going in and out with each breath
    sleep(c, k, f) { K.blush(c, k, 5); K.shut(c, k, 'rest'); K.brows(c, k, 0.3, 0.2); K.mouth(c, k, 'pout'); K.drop(c, -0.33 * k, 0.12 * k, (0.055 + Math.sin(f.t * 1.6) * 0.02) * k); },
    // when nerves get the better of them: both taps on
    cry(c, k, f) {
      K.blush(c, k, 5);
      [-1, 1].forEach(s => {
        c.lineCap = 'round'; c.beginPath(); c.moveTo(s * 0.29 * k, 0.03 * k); c.quadraticCurveTo(s * 0.4 * k, 0.16 * k, s * 0.4 * k, 0.46 * k);
        c.strokeStyle = TEAR_EDGE; c.lineWidth = 0.17 * k; c.stroke(); c.strokeStyle = TEAR; c.lineWidth = 0.11 * k; c.stroke();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(s * 0.4 * k, (0.12 + ((f.t * 1.6 + (s > 0 ? 0.4 : 0)) % 1) * 0.3) * k, 0.03 * k, 0, TAU); c.fill();
      });
      K.shut(c, k, 'tight'); tragic(c, k); wail(c, k, f, 0.85);
    },
  };
  // e: 0 an ordinary face .. 1 fully puckered
  function sour(c, k, e, f) {
    c.save(); c.translate(0, 0.03 * e * k); c.scale(1 + e * 0.12, 1); K.blush(c, k, 5, 1 + e * 0.35); K.shut(c, k, 'tight', { dy: 0.02 }); K.brows(c, k, 0.17, 0.3, { weight: 1.25 }); knot(c, k, 1 + Math.sin(f.t * 40) * 0.05);
    // creases running into the middle
    c.lineWidth = 0.04 * k; c.beginPath(); [-1, 1].forEach(s => { c.moveTo(s * 0.29 * k, 0.21 * k); c.lineTo(s * 0.2 * k, 0.21 * k); }); c.stroke(); c.restore();
  }
  // wide eyes with the tears rising in them
  function full(c, k, f, level) {
    K.blush(c, k, 5, 1.3); K.wide(c, k, { size: 1.18, ly: -0.7, pupil: 0.95 }); brim(c, k, level, Math.sin(f.t * 5) * 0.1, 1.12); tragic(c, k, 0.05);
  }

  // ---------- nervous habits ----------
  // Wails with two fountains going, stops dead, and checks whether anyone noticed.
  const flood = {
    dur: 2.8,
    pose(f) {
      const { q } = f;
      if (q < 0.15) { const e = smooth(q / 0.15); return { sx: 1 - e * 0.06, sy: 1 + e * 0.08 }; }
      if (q < 0.6) { const e = smooth(part(q, 0.15, 0.22)); return { sx: 0.94 + e * 0.12, sy: 1.08 - e * 0.15 + Math.sin(f.a * 34) * 0.012, x: Math.sin(f.a * 11) * 0.03 }; }
      const e = smooth(part(q, 0.6, 0.66)); return { sx: mix(1.06, 1, e), sy: mix(0.93, 1, e) };
    },
    face(c, k, f) {
      const { q } = f;
      K.blush(c, k, 5);
      if (q < 0.15) { K.eyes(c, k, { size: 1.15, water: true }); tragic(c, k); K.mouth(c, k, 'o', { open: 0.8 }); }
      else if (q < 0.61) { K.shut(c, k, 'tight'); tragic(c, k); wail(c, k, f, 1.1); }
      else {
        const look = q < 0.77 ? -1 : q < 0.92 ? mix(-1, 1, smooth(part(q, 0.77, 0.8))) : mix(1, 0, smooth(part(q, 0.92, 0.95)));
        K.wide(c, k, { size: 1.15, lx: look, pupil: 1.6 }); K.brows(c, k, 0.3, 0.25); K.mouth(c, k, q < 0.92 ? 'flat' : 'smile', { w: 0.7, dx: look * 0.04 });
      }
    },
    back(c, r, f) { const wet = smooth(part(f.q, 0.24, 0.4)) * (1 - smooth(part(f.q, 0.72, 0.95))); [-1, 1].forEach(s => puddle(c, r, s, wet * f.w, f.q < 0.66 ? 1 : 0, f.t)); },
    front(c, r, f) { const b = part(f.q, 0.15, 0.25), a = part(f.q, 0.59, 0.67); [-1, 1].forEach(s => fountain(c, r, s, a, b, f.t)); },
  };
  // Tastes itself. The whole lemon is sucked in, then pings back out.
  const pucker = {
    dur: 1.9,
    pose(f) {
      const { q } = f;
      if (q < 0.62) { const e = smooth(part(q, 0.12, 0.3)); return { sx: 1 - e * 0.27, sy: 1 + e * 0.07 + Math.sin(f.a * 38) * 0.012 * e, x: Math.sin(f.a * 44) * 0.015 * e }; }
      const p = part(q, 0.62, 1), ring = Math.cos(p * 15) * (1 - p) * (1 - p); return { sx: 1 - ring * 0.22, sy: 1 + ring * 0.12 };
    },
    face(c, k, f) {
      const { q } = f;
      if (q > 0.12 && q < 0.64) return sour(c, k, smooth(part(q, 0.12, 0.3)), f);
      if (q <= 0.12) return false;
      K.blush(c, k, 5, 1.2); K.wide(c, k, { size: 1.1, pupil: 0.9 }); K.brows(c, k, 0.36, 0.3, { arch: 0.04 }); bleh(c, k, f);
    },
  };
  // tongue out
  function bleh(c, k, f) {
    c.strokeStyle = INK; c.lineCap = 'round'; c.fillStyle = '#ff7f8f'; c.lineWidth = 0.045 * k; const d = Math.sin(f.t * 30) * 0.012 * k;
    c.beginPath(); c.moveTo(-0.09 * k, 0.21 * k); c.lineTo(-0.08 * k + d, 0.34 * k); c.quadraticCurveTo(d, 0.47 * k, 0.08 * k + d, 0.34 * k); c.lineTo(0.09 * k, 0.21 * k); c.closePath(); c.fill(); c.stroke();
    c.lineWidth = 0.055 * k; c.beginPath(); c.moveTo(-0.16 * k, 0.2 * k); c.lineTo(0.16 * k, 0.2 * k); c.stroke();
  }
  // Woe! A hand to the brow. And in case you missed it: woe, the other way! Then one eye opens to see how it went down.
  const woe = {
    dur: 2.6,
    side: q => mix(-1, 1, smooth(part(q, 0.4, 0.5))),
    out: q => smooth(part(q, 0.02, 0.12)) * (1 - smooth(part(q, 0.92, 1))),
    pose(f) { const s = woe.side(f.q), e = woe.out(f.q), dip = hump(part(f.q, 0.38, 0.52), 0.5, 0.5); return { rot: s * 0.17 * e, x: -s * 0.1 * e, sy: 1 + 0.04 * e - dip * 0.12, sx: 1 + dip * 0.08 }; },
    face(c, k, f) {
      const peek = f.q > 0.76;
      K.blush(c, k, 5);
      if (peek) { K.shut(c, k, 'rest', { side: 1 }); K.wide(c, k, { side: -1, lx: -0.7, pupil: 1.3 }); K.mouth(c, k, 'pout'); }
      else { K.shut(c, k, 'rest'); wail(c, k, f, 0.75); }
      tragic(c, k, 0.02);
    },
    front(c, r, f) {
      const s = woe.side(f.q), e = woe.out(f.q) * f.w, q = (s + 1) / 2, lift = Math.sin(q * Math.PI);
      // each hand swaps between the brow and being flung wide
      arms(c, r, e, [mix(-0.2, -0.95, q), -0.48 - lift * 0.15], [mix(1.02, 0.22, q), mix(0.32, -0.48, q) - lift * 0.15], 0.25);
      if (f.q < 0.76) { const n = (f.a * 1.5) % 1; spray(c, r, [[s * (0.38 + n * 0.1), 0.12 + n * 0.45, 0.1 * e * (1 - n * n)]]); }
    },
  };

  // ---------- reactions ----------
  // The knife glints: straight up in the air, tears flying off in every direction.
  const knife = {
    dur: 1.3,
    pose(f) {
      const { q } = f;
      if (q < 0.12) { const e = smooth(q / 0.12); return { sx: 1 + e * 0.12, sy: 1 - e * 0.16 }; }
      const h = Math.sin(part(q, 0.12, 0.6) * Math.PI), land = hump(part(q, 0.58, 0.78), 0.3, 0.3);
      return { y: -0.28 * h, sx: 1 - 0.08 * h + land * 0.12, sy: 1 + 0.1 * h - land * 0.14, x: q > 0.7 ? Math.sin(f.a * 50) * 0.02 : 0 };
    },
    mood: f => (f.q < 0.72 ? 'shock' : 'cry'),
    front(c, r, f) {
      const e = smooth(part(f.q, 0.1, 0.2)) * (1 - smooth(part(f.q, 0.6, 0.74))) * f.w, n = part(f.q, 0.14, 0.55);
      arms(c, r, e, [-0.76, -0.8 + Math.sin(f.a * 40) * 0.05], [0.55, -0.86 - Math.sin(f.a * 40) * 0.05], -0.1);
      // they shrink as they fly, so none of them has to fade
      if (n > 0 && n < 1) spray(c, r, [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI * (0.9 + i * 0.24), d = mix(0.65, 1.05, 1 - (1 - n) * (1 - n)); return [Math.cos(a) * d, Math.sin(a) * d * 0.9 + n * n * 0.35 + 0.1, 0.15 * (1 - n * n) * f.w]; }));
    },
  };
  // Between finger and thumb: the one thing it always feared. Begs, hands clasped, not to be squeezed.
  const picked = {
    dur: 0.25,
    pose: f => ({ sx: 1 - 0.1 * f.q, sy: 1 + 0.05 * f.q, x: Math.sin(f.a * 11) * 0.07 * f.q }),
    face(c, k, f) {
      const z = 1.28 + Math.sin(f.a * 7) * 0.04;
      K.blush(c, k, 5); K.eyes(c, k, { size: z, water: true, lx: f.lx * 0.4, ly: -0.4, dx: Math.sin(f.a * 41) * 0.008 }); tragic(c, k, 0.05); lip(c, k, f, { w: 0.85, dy: -0.04 });
      [-1, 1].forEach(s => { const n = (f.a * 1.1 + (s > 0 ? 0.5 : 0)) % 1; roll(c, k, s * 1.12, 0.2 + n * 0.8); });
    },
    front(c, r, f) { const y = 0.6 - Math.abs(Math.sin(f.a * 7)) * 0.08, e = smooth(f.q) * f.w; arms(c, r, e, [-0.14, y], [0.14, y], 0, ELBOW, 1.4); },
  };
  // Somebody vanished: instant waterworks.
  const bumped = {
    dur: 0.22,
    pose: f => ({ sy: 1 + 0.08 * Math.sin(f.q * Math.PI) - 0.07 * smooth(f.q), sx: 1 + 0.07 * smooth(f.q), x: Math.sin(f.a * 40) * 0.02 }),
    face(c, k, f) { K.blush(c, k, 5); K.shut(c, k, 'tight'); tragic(c, k); wail(c, k, f, 1.05); },
    front(c, r, f) { [-1, 1].forEach(s => fountain(c, r, s, f.q < 1 ? 0 : 1 - f.w, 0.2 + 0.8 * smooth(f.q), f.t, 0.85)); },
  };
  // The chef is awake: the flood must not get out. Hands over the mouth, eyes filling up, swelling with the effort.
  const hush = {
    dur: 0.5,
    pose(f) { const p = smooth(f.a / 4); return { sx: 1 + 0.03 * f.q + 0.06 * p + Math.sin(f.a * 44) * 0.008 * p, sy: 1 - 0.03 * f.q + 0.05 * p }; },
    face(c, k, f) { full(c, k, f, 0.15 + 0.7 * smooth(f.a / 2.5)); },
    front(c, r, f) { const e = smooth(f.q) * f.w; arms(c, r, e, [-0.15, 0.27], [0.15, 0.28], 0, ELBOW, 1.4); },
  };
  // He's asleep again: one great honk into a hanky, and all is right with the world.
  const phew = {
    dur: 0.85,
    honk: f => hump(part(f.q, 0.18, 0.62), 0.2, 0.7),
    pose(f) { const h = phew.honk(f), end = part(f.q, 0.62, 1); return { sy: 1 - h * 0.09 + Math.sin(end * Math.PI) * 0.08, sx: 1 + h * 0.07 - Math.sin(end * Math.PI) * 0.04, y: h * Math.sin(f.a * 70) * 0.015 }; },
    face(c, k, f) {
      if (f.q > 0.62) return faces.happy(c, k, f);
      K.blush(c, k, 5, 1.2); K.shut(c, k, f.q > 0.18 ? 'tight' : 'rest'); tragic(c, k);
    },
    front(c, r, f) {
      const e = smooth(part(f.q, 0, 0.15)) * f.w, off = smooth(part(f.q, 0.6, 0.76)), x = mix(0, 0.86, off), y = mix(0.3, -0.5, off), wave = off * Math.sin(f.a * 22) * 0.06;
      if (off < 0.5) hanky(c, r, x, y, e * 1.2, phew.honk(f) * Math.sin(f.a * 60));
      arms(c, r, e, off < 1 ? [mix(-0.2, ELBOW[0][0], off), mix(0.24, ELBOW[0][1], off)] : null, [x + 0.2 * (1 - off) + wave, y - 0.05], 0.05, [ELBOW[0], [mix(ELBOW[1][0], SHOULDER[1][0], off), mix(ELBOW[1][1], SHOULDER[1][1], off)]], 1.2);
      if (off >= 0.5) hanky(c, r, x + wave, y - 0.14, e * 0.8, Math.sin(f.a * 30));
    },
  };
  // Might it be saved? Arms flung wide, ready for the big embrace.
  const hope = {
    dur: 0.35,
    pose(f) { const b = Math.abs(Math.sin(f.a * 5)); return { y: -0.06 * b * f.q, sy: 1 + 0.05 * b * f.q, sx: 1 - 0.03 * b * f.q }; },
    mood: 'hope',
    front(c, r, f) { const e = smooth(f.q) * f.w, u = Math.sin(f.a * 10) * 0.06; arms(c, r, e, [-0.98, -0.44 + u], [1.03, -0.16 + u], -0.12, SHOULDER, 1.1); },
  };

  // ---------- the escape ----------
  // It does the very thing it dreads: squeezes itself, and is off on a squirt of its own juice like a balloon let go.
  // Once round, runs dry, hangs there looking sheepish, then finds one last squirt.
  const GO = 0.45, DRY = 1.4, LAST = 1.75, END = 2.5;
  function path(tt) {
    const u = part(tt, GO, DRY), go = 1 - Math.pow(1 - u, 1.6), a = go * TAU, hang = part(tt, DRY, LAST), z = Math.max(0, tt - LAST);
    return [1.2 * go + 0.78 * Math.sin(a) + 0.12 * hang + 11 * Math.pow(z, 1.7), -0.45 * go - 0.78 * (1 - Math.cos(a)) + 0.14 * hang * hang - 5 * Math.pow(z, 1.7)];
  }
  // how hard the juice is coming, 0..1
  const jetAt = tt => (tt < GO ? 0 : tt < DRY ? smooth(part(tt, GO, GO + 0.06)) * (1 - 0.8 * part(tt, 1.05, DRY)) : tt < LAST ? 0 : smooth(part(tt, LAST, LAST + 0.05)));
  // a ragged cone of juice from the back end, straight out behind
  function jet(c, r, p, t) {
    if (p <= 0.02) return;
    c.save(); c.translate(TIP[0] * r, TIP[1] * r); c.rotate(-LEAN);
    const L = (1.25 + Math.sin(t * 60) * 0.15) * p * r, w = (0.1 + 0.26 * p) * r;
    c.fillStyle = JUICE; c.strokeStyle = JUICE_EDGE; c.lineWidth = 0.055 * r; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(0.12 * r, -0.07 * r); c.lineTo(-L * 0.8, -w); c.lineTo(-L * 0.7, -w * 0.35); c.lineTo(-L, 0); c.lineTo(-L * 0.7, w * 0.4); c.lineTo(-L * 0.85, w); c.lineTo(0.12 * r, 0.07 * r); c.closePath(); c.fill(); c.stroke();
    for (let i = 0; i < 3; i++) { const q = (t * 4 + i / 3) % 1; c.globalAlpha = 1 - q; c.beginPath(); c.arc(-L * (0.8 + q * 0.6), (i - 1) * w * (0.8 + q), 0.07 * r, 0, TAU); c.fill(); c.stroke(); }
    c.restore();
  }
  const escape = {
    dur: END,
    run(f) {
      const { tt } = f, [x, y] = path(tt);
      if (tt < GO) { const e = smooth(part(tt, 0.05, 0.3)); return { x, y, sx: 1 - 0.24 * e + Math.sin(tt * 60) * 0.012 * e, sy: 1 + 0.12 * e, shadow: true }; }
      const hang = smooth(part(tt, DRY - 0.12, DRY)) * (1 - smooth(part(tt, LAST - 0.06, LAST)));
      const [x1, y1] = path(tt + 0.01), nose = Math.atan2(y1 - y, x1 - x) + LEAN;
      const kick = smooth(part(tt, GO, GO + 0.08)), wag = Math.sin(tt * 26) * 0.1 * (1 - hang), st = 0.12 * jetAt(tt);
      return { x, y, rot: (nose * kick + wag) * (1 - hang) + Math.sin(tt * 9) * 0.08 * hang, sx: 1 + st, sy: 1 - st * 0.8 };
    },
    fly: f => ({ rot: f.q * TAU + Math.sin(f.tt * 28) * 0.14, sx: 1.08, sy: 0.93 }),
    trail: { kind: 'drop', every: 0.05, x: -0.8, y: 0.3, col: JUICE },
    face(c, k, f) {
      const { tt } = f;
      if (f.fly || (tt >= GO && tt < DRY) || tt >= LAST) return faces.happy(c, k, f);
      if (tt < GO) return sour(c, k, smooth(part(tt, 0.05, 0.25)), f);
      K.blush(c, k, 5, 1.2); K.wide(c, k, { size: 1.1, lx: 0, ly: 0.35, pupil: 1.2 }); K.brows(c, k, 0.36, 0.28); K.mouth(c, k, 'wavy', { t: f.t });
    },
    back(c, r, f) { jet(c, r, f.fly ? 1 - part(f.q, 0.8, 1) * 0.5 : jetAt(f.tt), f.t); },
    front(c, r, f) {
      const { tt } = f;
      if (!f.fly && tt < GO + 0.1) return arms(c, r, smooth(part(tt, 0, 0.15)), [-0.3, 0.5], [0.3, 0.5], -0.35);
      const u = Math.sin(f.t * 34) * 0.07; arms(c, r, 1, [-0.55, -0.75 + u], [0.95, 0.42 - u], 0.1);
    },
  };

  Cast.add(5, {
    fear: 'cry',
    faces,
    idles: [flood, pucker, woe],
    on: { knife, picked, bumped, hush, phew, hope },
    escape,
    voice: {
      // up, and then a long wail down
      eep: S => { S.tone(880, 1319, 0.09, 'sine', 0.06); S.tone(1319, 784, 0.22, 'sine', 0.06, 0.09); },
      // a gulp, then a sob that turns into joy, with a squirt
      yay: S => { S.tone(1047, 784, 0.1, 'sine', 0.045); S.tone(784, 1319, 0.24, 'sine', 0.07, 0.1); S.noise(0.16, 2600, 1300, 0.03, 0.12, 1.2); },
    },
  });
}
