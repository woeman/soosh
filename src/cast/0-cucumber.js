/* ===== Cucumber: perfectly calm. Honestly. Everything starts cool and cracks, and the sweat drop always gives it away. ===== */
(() => {
  const K = Cast.Kit, { smooth, part, hump, clamp, TAU, INK } = K, sin = Math.sin;
  const L = [-0.58, 0.42], R = [0.58, 0.42]; // where the arms join
  const skin = () => Produce.on ? '#6fae3c' : '#79c25c';
  // a spot on the face (in k) as a spot on the body (in r)
  const at = (x, y) => { const P = Art.FACE[0]; return [P.x + x * P.k, P.y + y * P.k]; };
  const mix = (a, b, q) => a + (b - a) * q;

  // ---------- the bits this character is made of ----------
  // the sweat drop: swells at the temple, hangs there, then runs down the cheek
  function sweat(c, k, t, s = 1) {
    const q = (t * 0.3) % 1, run = smooth(part(q, 0.55, 0.95));
    K.drop(c, (Produce.on ? 0.53 + run * 0.05 : 0.5) * k, (-0.3 + run * 0.42) * k, 0.095 * k * s * smooth(part(q, 0, 0.2)), 1 - part(q, 0.88, 1));
  }
  // cool: white eyes under heavy green lids, one brow up. The more it cracks (0..1), the wider the eyes and the higher the brows.
  // (The kit's heavy lids sit on dark eyes, which turn into sunglasses at phone size.) o: crack, lx, ly
  function cool(c, k, f, o = {}) {
    if (Produce.on) return coolLife(c, k, f, o);
    const crack = o.crack || 0, w = (0.155 + crack * 0.025) * k, h = (0.165 + crack * 0.045) * k, y = -0.04 * k, p = 0.072 * k;
    const lx = clamp(o.lx == null ? (f.lx || 0) : o.lx, -1, 1), ly = clamp((o.ly == null ? (f.ly || 0) : o.ly) * 0.5 + 0.35, -1, 1);
    const lid = clamp(mix(0.48, 0.12, crack) + (f.blink || 0)), a = Math.asin(1 - 2 * lid); // how far the lid is down, and the angle where it meets the eye
    c.lineCap = c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 0.05 * k;
    [-0.25, 0.25].forEach(x => {
      x *= k; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); c.fill(); c.stroke();
      const px = x + lx * (w - p * 1.2), py = y + ly * (h - p * 1.2);
      c.fillStyle = INK; c.beginPath(); c.arc(px, py, p, 0, TAU); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(px - p * 0.3, py - p * 0.2, p * 0.32, 0, TAU); c.fill();
      c.fillStyle = '#6bb450'; c.beginPath(); c.ellipse(x, y, w, h, 0, Math.PI + a, TAU - a); c.closePath(); c.fill(); c.stroke();
    });
    K.brows(c, k, 0.3 + crack * 0.12, 0.25, { side: -1 }); K.brows(c, k, 0.36 + crack * 0.05, 0.3, { side: 1, arch: 0.05 });
  }
  function coolLife(c, k, f, o) {
    const crack = o.crack || 0, lx = clamp(o.lx == null ? (f.lx || 0) : o.lx, -1, 1), ly = clamp((o.ly == null ? (f.ly || 0) : o.ly) * 0.5 + 0.3, -1, 1), b = f.blink || 0;
    if (b > 0.45) K.shut(c, k, 'rest');
    else if (crack > 0.5) K.wide(c, k, { size: 1.02, pupil: 1.12, lx, ly: ly - 0.2, squint: Math.max(0.2, b * 1.5), slant: -0.34 });
    else K.eyes(c, k, { size: 1.02, lx: lx * 1.2, ly, lid: Math.max(mix(0.46, 0.3, crack * 2), b) });
    if (crack > 0.5) K.brows(c, k, 0.46, 0.23, { weight: 1.45 });
    else { K.brows(c, k, 0.27, 0.23, { side: -1, weight: 1.15 }); K.brows(c, k, 0.35, 0.3, { side: 1, arch: 0.05, weight: 1.15 }); }
  }
  // the resting smile, held far too long: teeth clenched, one corner already slipping
  function fake(c, k, t) {
    if (!Produce.on) return fine(c, k, t);
    c.save(); c.translate(0, 0.07 * k); c.scale(0.68, 0.68);
    const j = sin(t * 17) * 0.012, sh = () => { c.beginPath(); c.moveTo(-0.22 * k, (0.2 + j) * k); c.bezierCurveTo(-0.1 * k, 0.27 * k, 0.1 * k, 0.21 * k, 0.21 * k, (0.33 - j) * k); c.bezierCurveTo(0.2 * k, 0.43 * k, 0.1 * k, 0.37 * k, 0, 0.385 * k); c.bezierCurveTo(-0.12 * k, 0.4 * k, -0.2 * k, 0.33 * k, -0.22 * k, (0.2 + j) * k); c.closePath(); };
    c.lineJoin = c.lineCap = 'round'; sh(); c.strokeStyle = INK; c.lineWidth = 0.055 * k; c.stroke(); c.fillStyle = '#fbf1e4'; c.fill();
    c.strokeStyle = 'rgba(90,40,30,0.75)'; c.lineWidth = 0.014 * k; c.beginPath(); c.moveTo(-0.17 * k, 0.3 * k); c.bezierCurveTo(-0.08 * k, 0.34 * k, 0.08 * k, 0.28 * k, 0.19 * k, 0.36 * k);
    [[-0.12, 0.24, 0.37], [-0.03, 0.25, 0.385], [0.06, 0.25, 0.375], [0.14, 0.28, 0.385]].forEach(([x, y0, y1]) => { c.moveTo(x * k, y0 * k); c.lineTo(x * k, y1 * k); }); c.stroke(); c.restore();
  }
  // the smile that says everything is fine, with a quiver at the corner that says it isn't
  function fine(c, k, t, w = 1) {
    c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = (Produce.on ? 0.045 : 0.055) * k; const j = sin(t * 17) * 0.012 * k;
    c.beginPath(); c.moveTo(-0.15 * w * k, 0.21 * k); c.bezierCurveTo(-0.07 * w * k, 0.32 * k + j, 0.0, 0.2 * k - j, 0.06 * w * k, 0.27 * k); c.quadraticCurveTo(0.12 * w * k, 0.32 * k, 0.17 * w * k, 0.19 * k + j); c.stroke();
  }
  // both arms. Hands are [x, y] in units of r, or null; they grow out of the body as the act fades in.
  // ba and bb bend the elbows: outwards is + for a lowered left hand and - for a raised one, and the other way round on the right.
  function arms(c, r, f, a, b, ba = 0.25, bb = -ba) {
    const g = clamp(f.w * 1.2); c.globalAlpha *= clamp(f.w * 3);
    if (a) K.arm(c, r, L[0], L[1], mix(L[0], a[0], g), mix(L[1], a[1], g), skin(), ba);
    if (b) K.arm(c, r, R[0], R[1], mix(R[0], b[0], g), mix(R[1], b[1], g), skin(), bb);
  }
  // a whistled note
  function note(c, x, y, s, a) {
    c.save(); c.globalAlpha *= clamp(a); c.translate(x, y); c.rotate(0.15); c.fillStyle = c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = s * 0.28;
    c.beginPath(); c.ellipse(0, 0, s * 0.5, s * 0.38, -0.4, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(s * 0.4, 0); c.lineTo(s * 0.4, -s * 1.5); c.quadraticCurveTo(s * 0.6, -s * 1.0, s * 1.05, -s * 0.9); c.stroke(); c.restore();
  }
  // the cucumber's own yellow blossom
  function blossom(c, x, y, s) {
    if (Produce.on) return LifeKit.pic(c, 'cukeflower', x, y, s * 1.15, s * 1.15, q => {
      const { radial, blob } = LifeKit; blob(q, 0.03, 0.08, 0.95, 0.95, radial(q, 0.03, 0.08, 0.35, 0.95, [[0, 'rgba(20,30,5,0.5)'], [1, 'rgba(20,30,5,0)']]));
      for (let i = 0; i < 6; i++) { q.save(); q.rotate(i / 6 * TAU + 0.2); q.beginPath(); q.moveTo(0, 0); q.bezierCurveTo(-0.42, -0.3, -0.26, -0.68, 0, -0.92); q.bezierCurveTo(0.26, -0.68, 0.42, -0.3, 0, 0); q.fillStyle = radial(q, 0, 0, 0.1, 0.95, [[0, '#d98a08'], [0.4, '#f8c81c'], [1, '#ffe95e']]); q.fill(); q.strokeStyle = 'rgba(140,84,6,0.65)'; q.lineWidth = 0.04; q.stroke(); q.beginPath(); q.moveTo(0, -0.2); q.lineTo(0, -0.7); q.strokeStyle = 'rgba(190,120,8,0.5)'; q.stroke(); q.restore(); }
      blob(q, 0, 0, 0.24, 0.24, radial(q, -0.07, -0.08, 0.02, 0.26, [[0, '#ffd45a'], [0.6, '#e8940f'], [1, '#a85f08']]));
    });
    c.save(); c.translate(x, y); c.lineJoin = 'round'; c.fillStyle = '#ffd84a'; c.strokeStyle = '#a8741a'; c.lineWidth = s * 0.14; c.beginPath();
    for (let i = 0; i < 5; i++) { const a = (i + 0.5) / 5 * TAU - Math.PI / 2; c.arc(Math.cos(a) * s * 0.55, sin(a) * s * 0.55, s * 0.4, a - 1.9, a + 1.9); }
    c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#f08a24'; c.beginPath(); c.arc(0, 0, s * 0.3, 0, TAU); c.fill(); c.restore();
  }
  // where a spot on the board ends up once the pose has turned the body (both in units of r), so a prop can stay put on the ground
  function onBoard(p, f, x, y) {
    if (f.still) return [x, y];
    const a = -(p.rot || 0) * f.w, dx = x - (p.x || 0) * f.w, dy = y - (p.y || 0) * f.w - 0.9;
    return [dx * Math.cos(a) - dy * sin(a), dx * sin(a) + dy * Math.cos(a) + 0.9];
  }
  const blush = (c, k, m) => K.blush(c, k, 0, m);

  // ---------- faces ----------
  const faces = {
    // resting: trying so hard to look relaxed
    scared(c, k, f) { blush(c, k); const j = (f.wob || 0) * sin(f.t * 47) * 0.012; cool(c, k, f, { crack: 0.75, lx: (f.lx || 0) * 1.7 + j * 6 }); fake(c, k, f.t); sweat(c, k, f.t, 1.2); },
    // composure gone, smile still on
    shock(c, k, f) { blush(c, k); K.wide(c, k, { size: 1.15, lx: (f.lx || 0) * 0.4, ly: (f.ly || 0) * 0.4, pupil: 0.85 }); K.brows(c, k, 0.36, 0.3, { arch: 0.03 }); K.mouth(c, k, 'teeth', { t: f.t, w: 1.05 }); sweat(c, k, 1.2, 1.15); },
    // falling: one eye shut, one eye checking how far
    squeeze(c, k, f) { blush(c, k); K.shut(c, k, 'tight', { side: -1 }); K.wide(c, k, { side: 1, ly: 0.8, size: 0.95 }); K.brows(c, k, 0.36, 0.3, { side: 1 }); K.mouth(c, k, 'teeth', { t: f.t, w: 0.9 }); },
    // playing dead, but one eye has to look
    freeze(c, k, f) {
      blush(c, k); const q = (f.t * 0.42) % 1, open = hump(part(q, 0.45, 0.95), 0.1, 0.9);
      K.shut(c, k, 'rest', { side: -1 });
      if (open > 0.15) { K.wide(c, k, { side: 1, squint: 1 - open, lx: sin(part(q, 0.5, 0.9) * TAU), size: Produce.on ? 0.98 : 1.1 }); K.brows(c, k, 0.36, 0.3, { side: 1 }); } else K.shut(c, k, 'rest', { side: 1 });
      K.mouth(c, k, 'flat', { w: 0.8 }); sweat(c, k, f.t, 1.1);
    },
    // knew it would be fine all along
    phew(c, k) { blush(c, k, 1.15); K.shut(c, k, 'rest'); K.brows(c, k, 0.3, 0.24); K.mouth(c, k, 'smirk', { w: 1.2 }); },
    // could be persuaded to leave
    hope(c, k, f) { blush(c, k, 1.1); K.eyes(c, k, { size: 1.12, lx: f.lx, ly: f.ly, blink: f.blink, star: true }); K.brows(c, k, 0.28, 0.24, { side: -1 }); K.brows(c, k, 0.37, 0.32, { side: 1, arch: 0.05 }); K.mouth(c, k, 'smirk', { w: 1.3 }); },
    happy(c, k) { blush(c, k, 1.25); K.shut(c, k, 'happy'); K.brows(c, k, 0.27, 0.24, { side: -1 }); K.brows(c, k, 0.35, 0.3, { side: 1, arch: 0.05 }); K.mouth(c, k, 'grin'); },
    // even asleep: one brow up, half a smile, still sweating
    sleep(c, k, f) { blush(c, k); K.shut(c, k, 'rest'); K.brows(c, k, 0.33, 0.28, { side: 1, arch: 0.04 }); K.mouth(c, k, 'smirk', { w: 0.9 }); sweat(c, k, f.t * 0.6, 0.85); },
    // the passing mood: eyes sliding about, lips pursed, nobody here
    hide(c, k, f) { blush(c, k); const g = clamp(sin(f.t * 1.7) * 3, -1, 1); K.wide(c, k, { lx: g, squint: 0.25 }); K.brows(c, k, 0.35, 0.26); K.mouth(c, k, 'o', { w: 0.75, open: 0.6, dx: g * 0.03 }); sweat(c, k, f.t, 1.1); },
  };

  // ---------- three nervous habits ----------
  // whistles a tune, eyes sliding away, until the sweat drop spoils it
  const whistle = {
    dur: 2.7,
    pose: f => { const caught = part(f.q, 0.58, 0.64); return caught ? { y: -0.12 * hump(part(f.q, 0.58, 0.7), 0.4, 0.5), sy: 1 + 0.05 * (1 - part(f.q, 0.7, 1)) } : { rot: sin(f.a * 5.2) * 0.1 }; },
    face(c, k, f) {
      const q = f.q; blush(c, k);
      if (q < 0.6) { cool(c, k, f, { lx: mix(0, -2.2, smooth(part(q, 0.15, 0.4))), ly: -0.6 }); K.mouth(c, k, 'o', { w: 0.95, open: 0.75 + sin(f.a * 10) * 0.12, dx: -0.02 }); }
      else { K.wide(c, k, { size: 1.12, lx: 0.95, ly: mix(-0.7, 0.6, part(q, 0.62, 0.9)) }); K.brows(c, k, 0.36, 0.3); fine(c, k, f.t, 1.15); }
    },
    front(c, r, f) {
      for (let i = 0; i < 3; i++) { const p = part(f.q, 0.08 + i * 0.16, 0.36 + i * 0.16); if (p > 0 && p < 1) note(c, (-0.76 - p * 0.24) * r, (0.1 - p * 0.95 + sin(p * 9) * 0.05) * r, 0.24 * r * f.w, hump(p, 0.2, 0.7)); }
      const run = smooth(part(f.q, 0.62, 0.95)); // the one big drop
      const [dx, dy] = at(0.55, -0.32); K.drop(c, (dx + run * 0.06) * r, (dy + run * 0.95) * r, 0.17 * r * smooth(part(f.q, 0.3, 0.6)) * f.w, 1);
    },
  };

  // leans on a chopstick like a cane; it slips; nobody saw that
  const slip = q => smooth(part(q, 0.42, 0.52)) * (1 - smooth(part(q, 0.68, 0.8)));
  const lean = {
    dur: 2.6,
    pose: f => { const s = slip(f.q), up = smooth(part(f.q, 0.68, 0.8)); return { rot: mix(0.17, 0, up) + s * (0.2 + sin(f.a * 24) * 0.04), x: -0.1 - s * 0.16 + up * 0.1 }; },
    face(c, k, f) {
      const q = f.q; blush(c, k);
      if (q < 0.42) { cool(c, k, f, { lx: -0.8 }); K.mouth(c, k, 'smirk', { w: 1.25 }); }
      else if (q < 0.76) { K.wide(c, k, { size: 1.2, lx: 0.4, ly: 0.5 }); K.brows(c, k, 0.37, 0.31); K.mouth(c, k, 'o', { w: 1.3, open: 1.1 }); }
      else { cool(c, k, f, { lx: -1.5, crack: 0.3 }); fine(c, k, f.t); }
      if (q > 0.5) K.drop(c, 0.5 * k, (-0.3 + 0.2 * part(q, 0.76, 1)) * k, 0.12 * k * part(q, 0.5, 0.58));
    },
    front(c, r, f) {
      const q = f.q, s = smooth(part(q, 0.42, 0.52)), up = smooth(part(q, 0.7, 0.82)), p = lean.pose(f);
      const fall = s * (1 - up), top = onBoard(p, f, mix(0.86, 0.98, fall), mix(0.12, 0.5, fall)), foot = onBoard(p, f, mix(0.98, 0.22, fall), 1.05);
      c.save(); c.globalAlpha *= f.w; c.lineCap = 'round';
      (Produce.on ? [['#35100a', 0.15, 0], ['#a02c1a', 0.11, 0], ['#d9604a', 0.035, -0.022]] : [[INK, 0.19, 0], ['#d2452f', 0.11, 0]]).forEach(([col, w, d]) => { c.strokeStyle = col; c.lineWidth = w * r; c.beginPath(); c.moveTo((top[0] + d) * r, top[1] * r); c.lineTo((foot[0] + d) * r, foot[1] * r); c.stroke(); }); c.restore();
      const flap = fall * sin(f.a * 30) * 0.2;
      arms(c, r, f, [mix(-0.62, -0.98, fall), mix(0.72, -0.1, fall) + flap], top, mix(0.7, 0.1, fall));
    },
  };

  // pats itself down from top to bottom: all still in one piece?
  const PATS = [[-0.36, -0.8], [0.44, -0.8], [-0.6, 0.12], [0.68, 0.16], [-0.5, 0.72], [0.4, 0.74]];
  const pat = {
    dur: 2.7,
    pose: f => { const n = part(f.q, 0.08, 0.68) * 6, hit = n > 0 && n < 6 ? Math.abs(sin(n * Math.PI)) : 0, proud = smooth(part(f.q, 0.72, 0.82)); return { sy: 1 - hit * 0.06 + proud * 0.06, sx: 1 + hit * 0.05, rot: n > 0 && n < 6 ? (n % 2 < 1 ? -0.05 : 0.05) * hit : 0 }; },
    face(c, k, f) {
      const n = Math.min(5, Math.floor(part(f.q, 0.08, 0.68) * 6)), p = PATS[n]; blush(c, k);
      if (f.q < 0.72) { K.wide(c, k, { size: 1.12, lx: p[0] * 1.6, ly: p[1] * 1.3 }); K.brows(c, k, 0.37, 0.27); K.mouth(c, k, 'wavy', { t: f.t }); sweat(c, k, 1.2, 1.1); }
      else { cool(c, k, f, { lx: 0.3 }); K.mouth(c, k, 'smirk', { w: 1.3 }); sweat(c, k, 1.2 + part(f.q, 0.72, 1) * 1.7, 1.2); }
    },
    front(c, r, f) {
      const n = part(f.q, 0.08, 0.68) * 6, hips = smooth(part(f.q, 0.68, 0.76));
      // each hand rests where it patted, then hops down to its next spot while the other one pats
      const hand = side => {
        const m = clamp((n - side) / 2, 0, 2.99), i = Math.floor(m), A = PATS[i * 2 + side], B = PATS[Math.min(2, i + 1) * 2 + side], g = i < 2 ? smooth(part(m - i, 0.45, 0.95)) : 0;
        const out = (side ? 1 : -1) * 0.3 * sin(g * Math.PI);
        return [mix(mix(A[0], B[0], g), side ? 0.52 : -0.6, hips) + out, mix(mix(A[1], B[1], g), 0.74, hips)];
      };
      const a = hand(0), b = hand(1), elbow = y => mix(-0.45, 0.8, part(y, -0.2, 0.75));
      arms(c, r, f, a, b, elbow(a[1]), -elbow(b[1]));
    },
  };

  // ---------- reactions ----------
  // the knife glints: breathes in until too thin to slice, holds it, pops back out
  const thin = q => smooth(part(q, 0.08, 0.2)) * (1 - smooth(part(q, 0.62, 0.7)));
  const knife = {
    dur: 1.7,
    pose: f => { const s = thin(f.q), pop = hump(part(f.q, 0.64, 0.86), 0.4, 0.5); return { sx: 1 - s * 0.36 + pop * 0.13, sy: 1 + s * 0.12 - pop * 0.1, x: s * sin(f.a * 50) * 0.02 }; },
    face(c, k, f) {
      const q = f.q;
      if (q < 0.66) { blush(c, k, 1 + thin(q) * 0.5); K.wide(c, k, { size: 1.3, pupil: 0.8, lx: (f.lx || 0) * 0.6, ly: (f.ly || 0) * 0.6 }); K.brows(c, k, 0.4, 0.34); K.mouth(c, k, 'pout', { w: 1.2 }); sweat(c, k, 1.2, 1.3); }
      else { blush(c, k); cool(c, k, f, { crack: 0.2, lx: -1.4 }); if (q < 0.84) K.mouth(c, k, 'o', { w: 0.9, open: 0.7 }); else fine(c, k, f.t); sweat(c, k, 1.2 + part(q, 0.7, 1) * 1.6, 1.2); }
    },
    front(c, r, f) {
      const s = thin(f.q), p = part(f.q, 0.66, 0.95);
      if (s > 0.02) { const u = 1 / (1 + (knife.pose(f).sx - 1) * f.w), g = s * f.w; c.save(); c.scale(u, 1); c.globalAlpha *= clamp(g * 3); // pulled in with the body, but the hands stay round
        [-1, 1].forEach(n => K.arm(c, r, n * 0.58 / u, 0.36, n * mix(0.58, 0.5, g) / u, mix(0.36, 0.8, g), skin(), n * -0.35)); c.restore(); }
      if (p > 0) K.puff(c, (0.5 + p * 0.5) * r, (0.2 - p * 0.15) * r, (0.1 + p * 0.14) * r * f.w, 1 - p);
    },
  };

  // a finger on them: hands up, enormous smile, nothing to see here
  const picked = {
    dur: 0.35,
    pose: f => ({ y: -0.1 * hump(f.q, 0.5, 0.6), sy: 1.04, rot: sin(f.a * 38) * 0.018 }),
    face: (c, k, f) => faces.shock(c, k, f),
    front(c, r, f) {
      const g = smooth(f.q), j = sin(f.a * 34) * 0.03;
      arms(c, r, f, [mix(-0.7, -0.97, g), mix(0.3, -0.42, g) + j], [mix(0.7, 0.95, g), mix(0.3, -0.42, g) - j], mix(0.3, -0.18, g));
      const p = (f.a * 1.6) % 1; if (g === 1) K.drop(c, (0.5 + p * 0.45) * r, (-0.75 - sin(p * Math.PI) * 0.2 + p * 0.3) * r, 0.1 * r, 1 - p);
    },
  };

  // someone next door vanished: both hands clapped over the mouth. That was not a squeak.
  const bumped = {
    dur: 0.22,
    pose: f => ({ y: -0.2 * sin(f.q * Math.PI), sy: 1 - 0.07 * smooth(f.q), sx: 1 + 0.05 * smooth(f.q) }),
    face(c, k, f) { blush(c, k, 1.2); K.wide(c, k, { size: 1.3, pupil: 0.8, lx: sin(f.a * 9) * 0.8, dy: -0.04 }); K.brows(c, k, 0.41, 0.35); },
    front(c, r, f) {
      const g = smooth(f.q); c.globalAlpha *= clamp(f.w * 3); // elbows low, or the arms look like a moustache
      const [mx, my] = at(0, 0.27); K.arm(c, r, -0.52, 0.66, mix(-0.75, mx - 0.12, g), mix(0.3, my + 0.12, g), skin(), -0.2); K.arm(c, r, 0.56, 0.66, mix(0.75, mx + 0.13, g), mix(0.3, my + 0.09, g), skin(), 0.2);
    },
  };

  // the chef is awake: laid out with a flower on the chest, peeking with one eye (see faces.freeze)
  const hush = {
    dur: 0.45,
    pose: f => { const g = smooth(f.q); return { rot: -0.3 * g + 0.06 * sin(f.q * Math.PI * 3) * (1 - f.q), x: 0.22 * g }; },
    front(c, r, f) {
      const g = smooth(f.q);
      blossom(c, 0.02 * r, 0.58 * r, 0.27 * r * g * f.w);
      arms(c, r, f, [mix(-0.7, -0.17, g), 0.77], [mix(0.7, 0.21, g), 0.77], 0.3, -0.3);
    },
  };

  // the chef's asleep: wipes the brow, flicks the drop away, never worried for a second
  const phew = {
    dur: 0.75,
    pose: f => ({ rot: 0.1 * hump(f.q, 0.4, 0.7), sy: 1 - 0.05 * f.q }),
    front(c, r, f) {
      const g = smooth(part(f.q, 0.2, 0.7)), p = part(f.q, 0.6, 1);
      arms(c, r, f, [-0.62, 0.74], [mix(0.02, 0.98, g), mix(-0.62, -0.5, g) - 0.08 * sin(g * Math.PI)], 0.8, mix(0.85, 0.12, g));
      K.drop(c, (mix(0.24, 1.1, g) + p * 0.1) * r, (-0.7 - 0.08 * g + p * p * 0.5) * r, 0.14 * r * f.w, 1 - part(p, 0.6, 1));
    },
  };

  // might get out: a small cool wave, which soon turns into frantic waving, then remembers itself
  const hope = {
    dur: 0.4,
    pose: f => { const w = keen(f); return { y: -0.1 * w * Math.abs(sin(f.a * 12)), rot: w * sin(f.a * 12) * 0.07 }; },
    face(c, k, f) { if (keen(f) < 0.5) return false; blush(c, k, 1.2); K.eyes(c, k, { size: 1.2, star: true }); K.brows(c, k, 0.38, 0.32); K.mouth(c, k, 'grin', { open: 0.95 }); },
    front(c, r, f) {
      const w = keen(f), s = sin(f.a * 24) * 0.1 * w;
      arms(c, r, f, [mix(-0.62, -0.86, w) + s, mix(0.74, -0.62, w)], [mix(0.92, 0.94, w) + s + sin(f.a * 9) * 0.07 * (1 - w), mix(-0.02, -0.62, w)], mix(0.8, -0.15, w), 0.15);
    },
  };
  function keen(f) { const q = (f.a % 2.4) / 2.4; return smooth(part(q, 0.36, 0.44)) * (1 - smooth(part(q, 0.9, 0.98))); }

  // ---------- escape ----------
  // a cool, unhurried stroll... a look behind... and then run!
  const STROLL = 1.0, RUN = 1.3; // seconds: stops to look, then bolts
  const bolt = f => (f.fly ? smooth(part(f.q, 0.4, 0.5)) : smooth(part(f.tt, RUN, RUN + 0.08)));
  const escape = {
    dur: 2.5,
    trail: { kind: 'dust', every: 0.06, x: -0.5, y: 1.15, col: '#e8d3a8' },
    run({ tt }) {
      if (tt < STROLL) return { x: tt * 0.85, y: -0.03 * Math.abs(sin(tt * 7.5)), rot: -0.09 + sin(tt * 7.5) * 0.06, shadow: true };
      if (tt < RUN) { const q = part(tt, STROLL, RUN); return { x: 0.85 - 0.12 * smooth(part(q, 0.5, 1)), y: -0.12 * hump(part(q, 0.1, 0.55), 0.4, 0.5), rot: -0.16 * smooth(part(q, 0.5, 1)), sy: 1 + 0.08 * hump(q, 0.3, 0.5), shadow: true }; }
      const s = tt - RUN; return { x: 0.73 + 3.2 * s + 4.4 * s * s, y: -0.09 * Math.abs(sin(s * 24)), rot: mix(-0.16, 0.26, smooth(s / 0.12)), sx: 1.03, shadow: true };
    },
    // on the way to the counter: lies back as if floating in a pool, then notices how high up this is
    fly: f => { const b = bolt(f); return { rot: mix(-0.75 * smooth(f.q / 0.2), 0.35 + sin(f.q * 40) * 0.18, b) }; },
    face(c, k, f) {
      const b = bolt(f), look = !f.fly && f.tt > STROLL + 0.04; blush(c, k, 1.2);
      if (b > 0.5) { K.wide(c, k, { size: 1.2, lx: 0.7 }); K.brows(c, k, 0.38, 0.32); K.mouth(c, k, 'grin', { open: 1.1, w: 1.15 }); K.drop(c, -0.62 * k, (-0.35 + sin(f.a * 30) * 0.06) * k, 0.12 * k); }
      else if (look) { K.wide(c, k, { size: 1.2, lx: -1 }); K.brows(c, k, 0.38, 0.32); fine(c, k, f.t, 1.1); K.drop(c, 0.5 * k, -0.3 * k, 0.13 * k * part(f.tt, STROLL, RUN)); }
      else { cool(c, k, f, { lx: 0.8, ly: -0.3 }); K.mouth(c, k, f.fly ? 'smile' : 'o', { w: f.fly ? 1.3 : 0.9, open: 0.7 }); }
    },
    back(c, r, f) {
      const b = bolt(f), still = !f.fly && f.tt > STROLL && f.tt < RUN;
      c.translate(0, -0.3 * r * (1 - smooth(f.a / 0.14))); // the legs slide out from under the body
      if (f.fly && b <= 0.5) arms(c, r, { w: smooth(f.a / 0.1) }, [-0.3, -0.6], [0.4, -0.6], -0.75); // hands behind the head
      if (f.fly) K.legs(c, r, b > 0.5 ? f.a * 40 : 0.5, skin(), { stride: 0.35 });
      else K.legs(c, r, still ? 0 : b > 0.5 ? f.a * 38 : f.a * 7.5, skin(), { stride: b > 0.5 ? 0.75 : 0.42 });
    },
    front(c, r, f) {
      const b = bolt(f), g = { w: smooth(f.a / 0.14) }, s = sin(f.a * 34) * 0.22;
      if (f.fly) { if (b > 0.5) arms(c, r, g, [-0.98, -0.2 + s], [0.98, -0.2 - s], -0.1); }
      else if (b > 0) arms(c, r, g, [mix(-0.6, -1.0, b), mix(0.7, -0.3 + s, b)], [mix(0.6, 0.98, b), mix(0.7, -0.35 - s, b)], 0.15, -0.15);
      else { arms(c, r, g, [-0.62, 0.74], [0.62 + sin(f.a * 7.5) * 0.12, 0.8], 0.8, -0.2); const p = (f.a * 1.7) % 1; if (f.tt < STROLL) note(c, (0.8 + p * 0.25) * r, (-0.1 - p * 0.9) * r, 0.24 * r, hump(p, 0.2, 0.6)); }
    },
  };

  // ---------- voice: a whistle that can't quite hold its note ----------
  const voice = {
    eep(S) { S.tone(523, 659, 0.1, 'triangle', 0.06); S.tone(645, 590, 0.07, 'triangle', 0.05, 0.1); S.tone(610, 540, 0.09, 'triangle', 0.035, 0.17); },
    yay(S) { S.tone(392, 523, 0.12, 'triangle', 0.06); S.tone(523, 440, 0.1, 'triangle', 0.05, 0.12); S.tone(440, 659, 0.12, 'triangle', 0.06, 0.23); S.tone(659, 640, 0.08, 'triangle', 0.04, 0.34); },
  };

  Cast.add(0, { fear: 'hide', faces, idles: [whistle, lean, pat], on: { knife, picked, bumped, hush, phew, hope }, escape, voice });
})();
