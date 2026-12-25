/* ===== Avocado: a gentle worrier who looks after the stone in their tummy like a baby ===== */
// The joke only this veg has: the stone is a tiny somebody. Its eyes open in just a few acts; the rest of the time it's a stone.
(() => {
  const K = Cast.Kit, { TAU, INK, smooth, clamp } = K;
  const SKIN = '#8fa832', PX = 131.5, PY = 177.5; // mitten colour; the middle of the stone in the picture
  const home = () => (Produce.on ? 0.285 : 0.44), HX = 0.037; // where the stone sits, in units of r
  const mix = (a, b, q) => a + (b - a) * q;
  // 0 -> 1 between two moments (seconds)
  const from = (a, t0, t1) => smooth((a - t0) / (t1 - t0));
  // up between t0 and t1, down again between t2 and t3
  const during = (a, t0, t1, t2, t3) => from(a, t0, t1) * (1 - from(a, t2, t3));
  // one quick bounce
  const bounce = (a, t0, d) => (a > t0 && a < t0 + d ? Math.sin((a - t0) / d * Math.PI) : 0);

  // ---------- the stone ----------
  // o: x, y, s (size), sx, sy, rot, open (its eyes, 0 none to 1 wide), lx, ly (where it looks), glad (^ ^ and a smile), doze (u u, 0 to 1)
  const cutStone = q => { // lifted from the picture, so at home it can't be told from the real one
    const [x, y] = Produce.spot(2, PX, PY), R = 256 / 48 / (Produce.spot(2, 256, 0)[0] * 2);
    q.save(); q.translate(-x * R, -y * R); Produce.body(q, 2, R, q.getTransform().a, 83, 129, 180, 226); q.restore();
    q.globalCompositeOperation = 'destination-in'; q.save(); q.scale(0.935, 0.88); LifeKit.blob(q, 0, 0, 1, 1, LifeKit.radial(q, 0, 0, 0.95, 1, [[0, '#000'], [1, 'rgba(0,0,0,0)']])); q.restore();
  };
  const hollow = q => {
    const { blob, radial } = LifeKit; q.scale(0.95, 0.895);
    blob(q, 0, 0, 1, 1, radial(q, 0, 0, 0.9, 1, [[0, '#8d7a22'], [1, 'rgba(141,122,34,0)']]));
    blob(q, 0, 0, 0.95, 0.95, radial(q, 0.08, 0.42, 0.1, 1.4, [[0, '#ecdc80'], [0.4, '#d3bd55'], [0.75, '#a08a2c'], [1, '#6f6018']]));
    q.lineWidth = 0.035; q.strokeStyle = 'rgba(255,246,176,0.75)'; q.beginPath(); q.arc(0, 0, 0.94, 0.15 * Math.PI, 0.85 * Math.PI); q.stroke();
  };
  function stone(c, r, o) {
    c.save(); c.translate((o.x + (Produce.on ? HX : 0)) * r, o.y * r); c.rotate(o.rot || 0); c.scale((o.s || 1) * (o.sx || 1), (o.s || 1) * (o.sy || 1));
    if (Produce.on) LifeKit.pic(c, 'avostone', 0, 0, 0.506 * r, 0.506 * r, cutStone);
    else {
      const g = c.createRadialGradient(-0.1 * r, -0.12 * r, r * 0.03, 0, -0.02 * r, r * 0.36); g.addColorStop(0, '#c98b55'); g.addColorStop(1, '#7b4524');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 0.32 * r, 0, TAU); c.fill(); c.lineWidth = 0.05 * r; c.strokeStyle = '#5a311a'; c.stroke();
      Art.shine(c, -0.1 * r, -0.11 * r, r * 0.07, r * 0.11, 0.55, -0.6);
    }
    if (o.open > 0.1) { c.save(); c.scale(1, clamp(o.open * 1.6)); K.wide(c, 0.64 * r, { lx: (o.lx || 0) * 0.9, ly: o.ly, pupil: 1.45 }); c.restore(); }
    if (o.glad || o.doze) {
      c.globalAlpha *= o.glad ? 1 : o.doze; const u = o.glad ? -0.17 : 0.13, y = o.glad ? 0.02 : -0.04, col = '#ffe7bd';
      [-0.16, 0.16].forEach(x => LifeKit.swell(c, (x - 0.09) * r, y * r, x * r, (y + u) * r, (x + 0.09) * r, y * r, 0.045 * r, col));
      if (o.glad) LifeKit.swell(c, -0.09 * r, 0.12 * r, 0, 0.25 * r, 0.09 * r, 0.12 * r, 0.04 * r, col);
    }
    c.restore();
  }
  // the empty dip it leaves behind
  function dip(c, r) {
    if (Produce.on) { LifeKit.pic(c, 'avodip', HX * r, home() * r, 0.506 * r, 0.506 * r, hollow); return; }
    c.fillStyle = '#cfdf78'; c.beginPath(); c.arc(0, home() * r, 0.352 * r, 0, TAU); c.fill();
    c.fillStyle = '#afc258'; c.beginPath(); c.arc(0, home() * r, 0.352 * r, Math.PI, TAU); c.quadraticCurveTo(0, 0.02 * r, -0.352 * r, home() * r); c.fill();
  }
  // the stone out of its dip. It slips out and back with the act's fade, so it never pops.
  function out(c, r, f, o) { dip(c, r); stone(c, r, { ...o, x: (o.x || 0) * f.w, y: mix(home(), o.y, f.w), s: mix(1, o.s || 1, f.w), rot: (o.rot || 0) * f.w, open: (o.open || 0) * f.w, doze: (o.doze || 0) * f.w }); }

  // ---------- arms ----------
  // A hand reaching from the side of the body to x, y. g is how far it has reached, 0..1. Chunkier than the kit's arm, to read when tiny.
  const BIG = 1.2;
  function hand(c, r, f, side, x, y, g = 1, bend = 0.25, sy = 0.08) {
    g *= f.w; if (g < 0.03) return;
    const x0 = side * (sy < 0 ? 0.78 : 0.84), z = BIG * mix(0.35, 1, clamp(g * 3));
    K.arm(c, r * z, x0 / z, sy / z, mix(x0, x, g) / z, mix(sy, y, g) / z, SKIN, -side * bend);
  }
  // both hands, the same on each side of x
  function hands(c, r, f, x, y, apart, g, bend, sy) { [-1, 1].forEach(s => hand(c, r, f, s, x + s * apart, y, g, bend, sy)); }

  // ---------- faces ----------
  // Soft and round, with brows that never quite stop worrying.
  // The stone leaves little room, so in the lifelike look the eyes move up the forehead and the mouth grows into the gap.
  const base = (c, k, m = 1, up = 0) => {
    if (Produce.on) {
      const P = Art.FACE[2], r = k / P.k, [x, y] = Produce.spot(2, 134, 129.5); // hides what's left of the picture's own mouth
      if (!Produce.newBody) LifeKit.pic(c, 'avoskin', (x - P.x) * r, (y - P.y) * r, 0.29 * r, 0.075 * r, q => LifeKit.blob(q, 0, 0, 1, 1, LifeKit.radial(q, 0, 0, 0.6, 1, [[0, '#dcc053'], [1, 'rgba(220,192,83,0)']])));
      c.translate(0, -0.14 * k);
    }
    c.translate(0, -up * k); c.save(); if (Produce.on) c.translate(0, 0.07 * k); K.blush(c, k, 2, m); c.restore();
  };
  const mouth = (c, k, kind, o) => K.mouth(c, Produce.on ? k * 1.2 : k, kind, o);
  const face = draw => (c, k, f) => { draw(c, k, f); if (f.sweat) K.drop(c, 0.5 * k, -0.34 * k, 0.065 * k, 0.95); };
  const worry = (c, k, up = 0) => K.brows(c, k, 0.37 + up, 0.21 + up);
  const faces = {
    // resting: big wet eyes that keep dropping to the stone to check on it
    scared: face((c, k, f) => {
      const t = f.t || 0, down = smooth((Math.sin(t * 1.1) - 0.55) / 0.25);
      base(c, k);
      K.eyes(c, k, { size: 1.04, lx: mix(f.lx || 0, 0, down) + (f.wob || 0) * Math.sin(t * 47) * 0.2, ly: mix(f.ly || 0, 0.75, down), blink: f.blink, water: true });
      worry(c, k); mouth(c, k, 'wavy', { t: f.t, w: 1.05, open: 1.1 });
      if (f.tear) { const q = (t * 0.5) % 1; K.drop(c, -0.36 * k, (0.12 + q * 0.3) * k, 0.065 * k, 1 - q * 0.6); }
    }),
    // now and then: a proper fret, staring down at the stone
    fret: face((c, k, f) => { base(c, k); K.wide(c, k, { ly: 1, lx: Math.sin((f.t || 0) * 2) * 0.5, pupil: 1.3 }); worry(c, k, 0.02); mouth(c, k, 'wavy', { t: f.t }); }),
    shock: face((c, k, f) => { base(c, k); K.wide(c, k, { size: 1.08, lx: f.lx, ly: 0.4, pupil: 1.1 }); worry(c, k, 0.05); mouth(c, k, 'o', { w: 1.1 }); }),
    squeeze: face((c, k, f) => { base(c, k, 1.1); K.shut(c, k, 'tight'); worry(c, k, -0.03); mouth(c, k, 'wavy', { t: f.t, open: 1.3 }); }),
    freeze: face((c, k) => { base(c, k, 0.8); K.wide(c, k, { size: 1.1, ly: -0.6, pupil: 0.9 }); worry(c, k, 0.05); mouth(c, k, 'flat', { w: 0.8 }); }),
    phew: face((c, k) => { base(c, k, 1.1); K.shut(c, k, 'rest'); worry(c, k, -0.04); mouth(c, k, 'o', { w: 0.75, open: 0.6 }); }),
    hope: face((c, k, f) => { base(c, k, 1.15); K.eyes(c, k, { lx: f.lx, ly: f.ly, blink: f.blink, star: true }); worry(c, k, 0.02); mouth(c, k, 'smile'); }),
    happy: face((c, k) => { base(c, k, 1.25); K.shut(c, k, 'happy'); worry(c, k, -0.02); mouth(c, k, 'grin', { w: 0.95, open: 0.75 }); }),
    sleep: face((c, k) => { base(c, k); K.shut(c, k, 'rest'); K.brows(c, k, 0.3, 0.21); mouth(c, k, 'smile', { w: 0.7 }); }),
    // not moods the game asks for, but used in the acts below
    fond: face((c, k) => { base(c, k, 1.25); K.shut(c, k, 'rest', { dy: 0.03 }); K.brows(c, k, 0.31, 0.22); mouth(c, k, 'smile'); }),
  };
  const look = (c, k, f, o) => K.eyes(c, k, { size: 1.04, water: true, ...o });

  // ---------- nervous habits ----------
  // rocks the stone to sleep in both arms
  const sway = f => Math.sin((f.a - 0.3) * TAU / 1.1) * during(f.a, 0.2, 0.45, 2.2, 2.5);
  const rock = {
    dur: 2.7,
    pose: f => { const s = sway(f); return { x: s * 0.05, rot: s * 0.17 }; },
    face(c, k, f) { if (f.a < 0.25 || f.a > 2.45) return false; faces.fond(c, k, f); },
    front(c, r, f) {
      const s = sway(f), g = during(f.a, 0, 0.25, 2.4, 2.65), x = s * 0.17, y = home() - 0.04 * g - Math.abs(s) * 0.07;
      out(c, r, f, { x, y, s: 1 + 0.03 * g, rot: s * 0.6 });
      hand(c, r, f, -1, x - 0.28, y + 0.3, g, 0.3); hand(c, r, f, 1, x + 0.34, y + 0.3, g, 0.3);
    },
  };
  // presses a cheek to see if it's ripe yet. It is.
  const press = a => Math.max(during(a, 0.3, 0.42, 0.5, 0.62), during(a, 0.78, 0.92, 1.12, 1.2));
  const ripe = {
    dur: 2.6,
    pose: f => { const p = press(f.a), oh = during(f.a, 1.35, 1.45, 2.2, 2.5); return { x: -0.08 * p, rot: -0.13 * p + oh * Math.sin(f.a * 38) * 0.025, sx: 1 - 0.05 * p - 0.05 * oh, sy: 1 + 0.03 * p + 0.06 * oh }; },
    face(c, k, f) {
      const oh = f.a > 1.32;
      if (f.a < 0.15 || f.a > 2.4) return false;
      if (!oh) { base(c, k); look(c, k, f, { lx: 1.6, ly: 0.8 }); worry(c, k); mouth(c, k, 'pout', { dx: -0.03 * press(f.a) }); return; }
      base(c, k, 1.5); K.wide(c, k, { size: 1.2, pupil: 0.85 }); worry(c, k, 0.07); mouth(c, k, 'o', { w: 1.3, open: 1.25 });
    },
    front(c, r, f) {
      const a = f.a, p = press(a), both = during(a, 1.3, 1.42, 2.2, 2.45);
      hand(c, r, f, 1, mix(mix(0.92, 0.6, p), 0.5, both), -0.32, during(a, 0.05, 0.25, 2.2, 2.45), 0.6, 0.34);
      hand(c, r, f, -1, -0.46, -0.32, both, 0.6, 0.34);
    },
  };
  // the stone gets the hiccups, and is tucked back in
  const hic = a => Math.max(bounce(a, 0.35, 0.3), bounce(a, 0.85, 0.3), 1.35 * bounce(a, 1.35, 0.36));
  const pat = a => Math.max(bounce(a, 1.85, 0.22), bounce(a, 2.12, 0.22));
  const hiccups = {
    dur: 2.8,
    pose: f => { const h = hic(f.a), p = pat(f.a); return { y: -0.09 * h, sx: 1 - 0.04 * h + 0.03 * p, sy: 1 + 0.06 * h - 0.03 * p }; },
    face(c, k, f) {
      const a = f.a, h = hic(a);
      if (a < 0.3 || a > 2.65) return false;
      if (a > 1.85) return faces.fond(c, k, f);
      base(c, k, 1, 0.1 * Math.min(1, h)); K.wide(c, k, { ly: 1, size: 1 + 0.12 * h, pupil: 1.2 }); worry(c, k, 0.05 * h); mouth(c, k, h > 0.1 ? 'o' : 'wavy', { t: f.t });
    },
    front(c, r, f) {
      const a = f.a, h = hic(a), p = pat(a), g = during(a, 1.55, 1.8, 2.45, 2.7), y = home() - 0.15 * h;
      out(c, r, f, { y: y + 0.03 * p, s: 1 + 0.05 * h, sx: 1 + 0.08 * p, sy: 1 - 0.12 * p, open: during(a, 0.25, 0.38, 2.0, 2.3), ly: -0.5, lx: h ? 0 : Math.sin(a * 5) * 0.8 });
      hands(c, r, f, 0, home() + mix(-0.3, -0.16, Math.max(p, from(a, 2.3, 2.4))), 0.22, g, 0.5);
    },
  };

  // ---------- reactions ----------
  // the knife glints: covers the stone's eyes. The stone would rather like to see.
  const peek = a => during(a, 0.95, 1.1, 1.45, 1.53);
  const knife = {
    dur: 2.2,
    pose: f => { const g = during(f.a, 0.3, 0.42, 1.9, 2.15); return { rot: -0.09 * g, sy: 1 - 0.06 * g, sx: 1 + 0.04 * g, x: g * Math.sin(f.a * 45) * 0.012 }; },
    face(c, k, f) {
      const a = f.a;
      if (a > 2.05) return false;
      if (a < 0.35) return faces.shock(c, k, f);
      if (a > 1.25 && a < 1.5) { base(c, k); K.wide(c, k, { ly: 1, pupil: 1.2 }); worry(c, k, 0.05); mouth(c, k, 'o'); return; }
      faces.squeeze(c, k, f);
    },
    front(c, r, f) {
      const a = f.a, p = peek(a), g = during(a, 0.28, 0.42, 1.9, 2.15);
      out(c, r, f, { y: home(), s: 1 + 0.04 * during(a, 0, 0.15, 2, 2.2), open: during(a, 0, 0.12, 1.85, 2.05), lx: a < 0.4 ? f.lx : 0.8, ly: -0.5 });
      hand(c, r, f, -1, -0.14, home() - 0.02, g, 0.25); hand(c, r, f, 1, mix(0.21, 0.42, p), home() - 0.02 + 0.28 * p, g, 0.25);
    },
  };
  // a finger on them: scoops the stone up under the chin and holds on tight
  const picked = {
    dur: 0.22,
    pose: f => ({ y: -0.05 * f.q, sx: 1 - 0.06 * f.q, sy: 1 + 0.06 * f.q, rot: Math.sin(f.a * 34) * 0.02 }),
    face(c, k, f) { c.translate(0, -0.05 * k * smooth(f.q)); faces.shock(c, k, f); },
    front(c, r, f) {
      const q = smooth(f.q), y = home() - 0.07 * q;
      out(c, r, f, { y, s: 1 + 0.03 * q });
      hands(c, r, f, HX, y + 0.24, 0.3, q, 0.5, 0.05);
    },
  };
  // a neighbour vanishes: the stone is jolted out, and caught
  const bumped = {
    dur: 0.3,
    pose: f => ({ rot: 0.13 * Math.sin(f.q * Math.PI * 0.75), x: 0.06 * f.q }),
    face(c, k, f) { base(c, k); K.wide(c, k, { size: 1.1, lx: 0.6, ly: 0.9, pupil: 1.15 }); worry(c, k, 0.06); mouth(c, k, 'o', { w: 1.2 }); },
    front(c, r, f) {
      const q = smooth(f.q), x = 0.3 * q, y = home() - 0.1 * Math.sin(q * Math.PI);
      out(c, r, f, { x, y, rot: q * 0.9 });
      const g = from(f.a, 0.06, 0.24); hand(c, r, f, -1, x - 0.36, y + 0.16, g, 0.2); hand(c, r, f, 1, x + 0.34, y + 0.26, g, 0.5);
    },
  };
  // the chef is awake: one hand over their own mouth, one over the stone's. Only the stone's eyes move.
  const hush = {
    dur: 0.35,
    pose: f => ({ sx: 1 - 0.03 * f.q, sy: 1 - 0.03 * f.q }),
    face(c, k) { base(c, k, 0.8); K.wide(c, k, { size: 1.12, ly: -0.6, pupil: 0.9 }); worry(c, k, 0.05); },
    front(c, r, f) {
      const q = smooth(f.q), dir = clamp(Math.sin(f.a * 1.7 + f.seed) * 4, -1, 1);
      out(c, r, f, { y: home(), open: q, lx: dir, ly: -0.3 });
      hand(c, r, f, 1, 0.02, -0.21, q, 0.35); hand(c, r, f, -1, HX, home() + 0.27, q, 0.3, 0.3);
    },
  };
  // he's asleep again: a big breath out, and a tiny one from the stone
  const phew = {
    dur: 0.7,
    pose: f => { const s = during(f.a, 0.12, 0.45, 5, 6), up = bounce(f.a, 0, 0.24); return { sx: 1 + 0.07 * s, sy: 1 - 0.08 * s + 0.06 * up }; },
    front(c, r, f) {
      const a = f.a, q = from(a, 0, 0.25), b = K.part(a, 0.18, 0.7), d = K.part(a, 0.42, 0.85);
      out(c, r, f, { y: home(), s: 1 + 0.03 * q, doze: q });
      if (b > 0 && b < 1) K.puff(c, (0.3 + b * 0.5) * r, (-0.28 - b * 0.22) * r, (0.13 + b * 0.1) * r, (1 - b * b * b) * f.w);
      if (d > 0 && d < 1) K.puff(c, (0.35 + d * 0.58) * r, (0.42 - d * 0.1) * r, (0.08 + d * 0.06) * r, (1 - d * d * d) * f.w);
      hands(c, r, f, HX, home() + 0.33, 0.27, q, 0.35);
    },
  };
  // part of a move: bounces the stone in both hands so it can see too
  const hope = {
    dur: 0.35,
    pose: f => ({ y: -0.05 * Math.abs(Math.sin(f.a * 5)) * f.q }),
    front(c, r, f) {
      const q = smooth(f.q), j = Math.abs(Math.sin(f.a * 5)), y = home() - (0.01 + 0.08 * j) * q;
      out(c, r, f, { y, open: q, lx: f.lx, ly: f.ly - 0.3 });
      hands(c, r, f, 0, mix(home(), home() - 0.06 * j, q) + 0.33, 0.27, q, 0.3);
    },
  };

  // ---------- escape: off home with the stone held high, tossing it up for the fun of it ----------
  const LIFT = 0.28, TOSS = 1.15, CATCH = 1.75, TOP = -1.52;
  const leap = tt => bounce(tt, TOSS, CATCH - TOSS);
  const stride = tt => Math.max(0, tt - LIFT) * 15;
  const escape = {
    dur: 2.6,
    run(f) {
      const tt = f.tt, go = Math.max(0, tt - LIFT), up = leap(tt), crouch = bounce(tt, 0, LIFT) + 0.7 * bounce(tt, CATCH, 0.18) + 0.5 * bounce(tt, TOSS - 0.14, 0.14);
      const air = up > 0, step = air || !go ? 0 : Math.abs(Math.sin(stride(tt)));
      return { x: go < 0.4 ? go * go * 3.6 : 0.576 + (go - 0.4) * 2.9, y: -0.55 * up - 0.07 * step, rot: Math.min(1, go * 4) * 0.12 - up * 0.1, sx: 1 + 0.1 * crouch, sy: 1 - 0.12 * crouch + 0.06 * up, shadow: true };
    },
    fly: f => ({ rot: Math.sin(f.q * Math.PI) * 0.35, sy: 1 + 0.08 * Math.sin(f.q * Math.PI) }),
    trail: { kind: 'dust', every: 0.09, x: -0.3, y: 1.15, col: '#e9d3a4' },
    back(c, r, f) {
      const g = from(f.tt, 0.02, 0.2); if (g <= 0) return;
      c.globalAlpha *= g; K.legs(c, r, f.fly ? 1.2 + Math.sin(f.tt * 20) * 0.3 : leap(f.tt) ? 1.1 : stride(f.tt), SKIN, { stride: 0.46 });
    },
    face(c, k, f) {
      if (!leap(f.tt)) return faces.happy(c, k, f); // eyes on the stone while it's in the air
      base(c, k, 1.25); K.eyes(c, k, { star: true, ly: -1.4, lx: 0.4 }); worry(c, k, 0.03); mouth(c, k, 'grin', { w: 0.95, open: 0.75 });
    },
    front(c, r, f) {
      const tt = f.tt, lift = from(tt, 0.02, f.fly ? 0.16 : LIFT), up = f.fly ? 0 : leap(tt), bob = f.fly ? 0 : Math.sin(stride(tt) * 2) * 0.05 * lift;
      const y = mix(home(), TOP, lift) - up * 1.15 + bob;
      dip(c, r);
      hands(c, r, f, 0, Math.max(mix(home() + 0.3, TOP + 0.3, lift), y + 0.3) + bob - up * 0.12, 0.27 + 0.16 * up, from(tt, 0, 0.1), mix(0.3, -0.28, lift), mix(0.08, -0.12, lift));
      stone(c, r, { x: 0, y, s: 1 - 0.1 * lift, rot: up ? (tt - TOSS) / (CATCH - TOSS) * TAU : Math.sin(stride(tt)) * 0.12, glad: !up && lift > 0.6, open: up ? 1 : lift > 0.6 ? 0 : lift });
    },
  };

  Cast.add(2, {
    fear: 'fret', faces,
    idles: [rock, ripe, hiccups],
    on: { knife, picked, bumped, hush, phew, hope },
    escape,
    voice: {
      eep: S => { S.tone(440, 392, 0.13, 'sine', 0.08); S.tone(392, 330, 0.18, 'sine', 0.07, 0.13); }, // oh, dear
      yay: S => { S.tone(392, 396, 0.14, 'sine', 0.08); S.tone(523, 526, 0.18, 'sine', 0.08, 0.12); S.tone(523, 530, 0.1, 'sine', 0.03, 0.32); }, // ta-da, and a tiny echo from the stone
    },
  });
})();
