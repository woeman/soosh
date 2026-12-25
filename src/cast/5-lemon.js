/* ===== Lemon: sour, melodramatic, and in floods of tears at anything. Over it a second later. Terrified of being squeezed. ===== */
{
  const K = Cast.Kit, { TAU, INK, clamp, smooth, part, hump } = K;
  const SKIN = '#fdc02e', DARK = '#a86a08', JUICE = '#ffe45c';
  const swell = (...a) => LifeKit.swell(...a), pic = (...a) => LifeKit.pic(...a), radial = (...a) => LifeKit.radial(...a), blob = (...a) => LifeKit.blob(...a);
  // Hands held up to the face come from the lower edge: arms swung in from the sides look like a big grin at phone size.
  const SHOULDER = [[-0.84, 0.16], [0.76, 0.14]], ELBOW = [[-0.66, 0.52], [0.58, 0.52]];
  // The pointy end the juice comes out of, which way it squirts, and how far the body turns to fly nose first: low down on the lifelike lemon, at the side on the drawn one.
  const NOZZLE = { x: -0.06, y: 0.9, out: 1.95, turn: 1.2 }, DRAWN = { x: -0.9, y: 0.33, out: Math.PI - 0.35, turn: 0.35 }, end = () => (Produce.on ? NOZZLE : DRAWN);
  const mix = (a, b, q) => a + (b - a) * q;

  // ---------- parts of the face ----------
  // the most tragic brows on the board
  const tragic = (c, k, up = 0) => K.brows(c, k, 0.37 + up, 0.17 + up, { weight: 1.1 });
  // a trembling lip that is about to go
  const lip = (c, k, f, o = {}) => K.mouth(c, k, 'wavy', { t: f.t * 1.6, open: 0.75, w: 1.05, dx: Math.sin(f.t * 23) * 0.008, dy: 0.03, ...o });
  // a wail: narrow at the top, wide and wobbling at the bottom
  function wail(c, k, f, open = 1, wide = 0.2) {
    const w = wide * k, y0 = 0.15 * k, y1 = y0 + 0.31 * k * open, wob = Math.sin(f.t * 31) * 0.02 * k;
    c.beginPath(); c.moveTo(-w, y1); c.bezierCurveTo(-w * 1.05, y0 - 0.02 * k, w * 1.05, y0 - 0.02 * k, w, y1); c.quadraticCurveTo(0, y1 - 0.05 * k + wob, -w, y1); c.closePath();
    c.lineJoin = 'round'; c.lineWidth = 0.06 * k; c.strokeStyle = DARK; c.stroke(); c.lineWidth = 0.03 * k; c.strokeStyle = INK; c.stroke();
    const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#2a0509'); g.addColorStop(1, '#7d1a24'); c.fillStyle = g; c.fill();
    if (open > 0.5) { const y = y1 - 0.075 * k + wob * 0.5; blob(c, 0, y, 0.55 * w, 0.047 * k, '#e2606f'); blob(c, -0.03 * k, y - 0.012 * k, 0.045 * k, 0.016 * k, 'rgba(255,190,190,0.6)'); }
  }
  // a mouth sucked into a knot: two plump lips squeezed together, the skin gathered round them
  function knot(c, k, s = 1) {
    pic(c, 'pucker', 0, 0.23 * k, 0.27 * k * s, 0.25 * k * s, q => {
      blob(q, 0, 0, 1, 1, radial(q, 0, 0, 0.2, 1, [[0, 'rgba(130,56,0,0.85)'], [1, 'rgba(150,74,6,0)']]));
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + 0.26, x = Math.cos(a), y = Math.sin(a), l = i % 2 ? 0.62 : 0.74; swell(q, x * 0.4, y * 0.4, x * 0.6 - y * 0.04, y * 0.6 + x * 0.04, x * l, y * l, 0.035, 'rgba(96,40,2,0.6)'); }
      [-1, 1].forEach(d => { blob(q, 0, d * 0.2, 0.42, 0.29, '#7a3d08'); blob(q, 0, d * 0.2, 0.36, 0.23, radial(q, -0.08, d * 0.19 - 0.1, 0.02, 0.42, [[0, '#ffd98a'], [0.5, '#e79a3c'], [1, '#b0640f']])); });
      swell(q, -0.36, -0.05, 0, 0.09, 0.36, -0.05, 0.11);
    });
  }
  // tears standing in open eyes, filled up to a level (0..1) and sloshing. w, h: half the eye, as the kit draws it
  function wet(c, k, level, slosh, w, h, o = {}) {
    const n = Math.round(clamp(level) * 10), y = 0.72 - n * 0.115, x = Math.sqrt(1 - y * y), a = Math.asin(y);
    [-1, 1].forEach(s => {
      c.save(); c.translate((s * LifeKit.EX + (o.dx || 0)) * k, (LifeKit.EY + (o.dy || 0)) * k); c.rotate(slosh);
      pic(c, 'wet' + n, 0, 0, w * 0.95, h * 0.95, q => {
        const g = q.createLinearGradient(0, y, 0, 1); g.addColorStop(0, 'rgba(226,243,252,0.35)'); g.addColorStop(0.6, 'rgba(150,202,232,0.75)'); g.addColorStop(1, 'rgba(238,250,255,0.95)');
        q.fillStyle = g; q.beginPath(); q.ellipse(0, 0, 0.98, 0.98, 0, a, Math.PI - a); q.quadraticCurveTo(0, y + 0.14, x * 0.98, y); q.fill();
        swell(q, -x * 0.93, y, 0, y + 0.14, x * 0.93, y, 0.05, 'rgba(255,255,255,0.95)'); swell(q, -x * 0.88, y + 0.08, 0, y + 0.22, x * 0.88, y + 0.08, 0.03, 'rgba(70,120,150,0.4)');
        blob(q, -0.36, 0.76, 0.14, 0.07, '#fff'); blob(q, 0.3, 0.84, 0.08, 0.05, '#fff');
      });
      c.restore();
    });
  }
  // the kit's big eyes, brimming
  function teary(c, k, f, o = {}) {
    K.eyes(c, k, o); if ((o.blink || 0) < 0.5) wet(c, k, 0.3, Math.sin(f.t * 3) * 0.06, 0.182 * k * (o.size || 1), 0.2 * k * (o.size || 1), o);
  }
  // a fat tear that swells under one eye, then rolls. n: 0..1 through its life
  function roll(c, k, s, n) {
    const go = part(n, 0.55, 1);
    K.drop(c, s * (0.33 + go * 0.05) * k, (0.12 + go * go * 0.3) * k, 0.075 * k * smooth(n / 0.35), 1 - part(n, 0.85, 1));
  }

  // ---------- floods ----------
  // One fountain of tears from an eye, out to the side and down: a stream that swells, thins and breaks up into drops.
  // The water runs from share a to share b of the arc.
  const arc = (r, s, q, size) => { const p = 1 - q; return [s * (0.4 * p * p * p + 2.1 * p * p * q + 3.5 * p * q * q + 1.06 * q * q * q) * r, (-0.18 * p * p * p - 2.5 * size * p * p * q - 2.1 * size * p * q * q + 0.88 * q * q * q) * r]; };
  // one layer of the stream: fat times as wide, shifted off (-1..1) towards one side
  function water(c, r, s, a, b, t, size, col, fat, off = 0) {
    const N = 9, right = []; c.fillStyle = col; c.beginPath();
    for (let i = 0; i <= N; i++) {
      const q = mix(a, b, i / N), p = arc(r, s, q, size), n = arc(r, s, q + 0.02, size), dx = n[0] - p[0], dy = n[1] - p[1];
      const w = (0.045 + 0.065 * Math.sin(Math.min(1, q * 1.5) * Math.PI / 2) + Math.sin(q * 19 - t * 24) * 0.012) * Math.sqrt(clamp((b - q) / 0.35)) * r / Math.hypot(dx, dy), u = w * (off + fat), v = w * (off - fat);
      c.lineTo(p[0] + dy * u, p[1] - dx * u); right.push(p[0] + dy * v, p[1] - dx * v);
    }
    for (let i = N; i >= 0; i--) c.lineTo(right[i * 2], right[i * 2 + 1]);
    c.closePath(); c.fill();
  }
  function fountain(c, r, s, a, b, t, size = 1) {
    if (b - a < 0.02) return;
    const e = Math.min(b, 0.86);
    if (e - a > 0.02) {
      water(c, r, s, a, e, t, size, 'rgba(38,92,140,0.5)', 1.2); water(c, r, s, a, e, t, size, 'rgba(150,205,236,0.95)', 1); water(c, r, s, a, e, t, size, 'rgba(214,240,252,0.9)', 0.55, 0.2 * s); water(c, r, s, a, e, t, size, 'rgba(255,255,255,0.95)', 0.16, 0.42 * s);
      for (let i = 0; i < 3; i++) { const q = (t * 1.6 + i / 3) % 1; if (q > a && q < e - 0.08) { const p = arc(r, s, q, size); blob(c, p[0], p[1], 0.025 * r, 0.035 * r, 'rgba(255,255,255,0.9)'); } }
    }
    for (let i = 0; i < 3; i++) {
      const n = (t * 2.6 + i / 3) % 1, q = 0.72 + n * 0.28; if (q < a || q > b) continue;
      const p = arc(r, s, q, size); K.drop(c, p[0] + (i % 2 ? 0.07 : -0.09) * n * r, p[1], (0.13 - n * 0.04) * r);
    }
  }
  // several plain tears. list: [x, y, size] in units of r
  const spray = (c, r, list) => list.forEach(([x, y, z]) => { if (z > 0.02) K.drop(c, x * r, y * r, z * r); });
  // the puddle where it lands, with a splash while the water is still coming
  function puddle(c, r, s, wet, splash, t) {
    if (wet <= 0) return;
    pic(c, 'puddle', s * 0.92 * r, 0.98 * r, 0.3 * r * wet, 0.11 * r * wet, q => {
      blob(q, 0, 0, 1, 1, 'rgba(38,92,140,0.55)'); blob(q, 0, 0, 0.92, 0.88, radial(q, 0, 0.3, 0.1, 1.1, [[0, 'rgba(226,244,253,0.95)'], [0.6, 'rgba(160,210,238,0.95)'], [1, 'rgba(104,166,208,0.95)']])); blob(q, -0.35, -0.4, 0.34, 0.16, 'rgba(255,255,255,0.95)');
    });
    if (splash > 0) spray(c, r, [-1, 1].map(d => { const q = (t * 3 + d * 0.25 + 1) % 1; return [s * 0.95 + d * q * 0.13, 0.88 - Math.sin(q * Math.PI) * 0.22, 0.08 * (1 - q)]; }));
  }

  // ---------- arms and hanky ----------
  // Both arms, growing out of the body. e: how far out they are. from: where they start. big: larger mittens, for the acts that are all about the hands
  function arms(c, r, e, L, R, bend = 0.15, from = SHOULDER, big = 1) {
    if (e <= 0.02) return;
    e = clamp(e * 2.2); // out quickly, so there is never a speck of a hand
    [L, R].forEach((h, i) => {
      if (!h) return;
      const [x, y] = from[i], hx = h[0] - x, hy = h[1] - y;
      c.save(); c.translate(x * r, y * r); c.scale(e, e); K.arm(c, r, 0, 0, hx, hy, SKIN, i ? bend : -bend);
      // the shoulder melts into the peel
      if (Produce.on) pic(c, 'shoulder', 0, 0, 0.19 * r, 0.19 * r, q => blob(q, 0, 0, 1, 1, radial(q, 0, 0, 0.35, 1, [[0, '#dfa012'], [1, 'rgba(223,160,18,0)']])));
      if (big > 1) LifeKit.Kit.mitt(c, hx * r, hy * r, 0.16 * big * r, SKIN);
      c.restore();
    });
  }
  function hanky(c, r, x, y, s, flap) {
    c.save(); c.translate(x * r, y * r); c.scale(s, s);
    const g = c.createLinearGradient(-0.3 * r, 0, 0.3 * r, 0); ['#d9d2cc', '#ffffff', '#e4ddd6', '#ffffff', '#cfc7c2'].forEach((v, i) => g.addColorStop(i / 4, v));
    c.fillStyle = g; c.strokeStyle = 'rgba(110,84,74,0.8)'; c.lineWidth = 0.025 * r; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(-0.24 * r, -0.14 * r); c.quadraticCurveTo(0, -0.2 * r, 0.24 * r, -0.14 * r);
    c.quadraticCurveTo(0.24 * r, 0.05 * r, (0.33 + flap * 0.07) * r, 0.22 * r); c.quadraticCurveTo(0.2 * r, 0.3 * r, 0.11 * r, (0.2 + flap * 0.05) * r); c.quadraticCurveTo(0.02 * r, 0.36 * r, -0.1 * r, (0.2 - flap * 0.05) * r); c.quadraticCurveTo(-0.2 * r, 0.3 * r, (-0.33 - flap * 0.07) * r, 0.22 * r); c.quadraticCurveTo(-0.24 * r, 0.05 * r, -0.24 * r, -0.14 * r);
    c.fill(); c.stroke(); [-1, 1].forEach(d => swell(c, d * 0.06 * r, -0.1 * r, d * 0.1 * r, 0.05 * r, d * 0.11 * r, 0.18 * r, 0.02 * r, 'rgba(120,98,90,0.35)')); c.restore();
  }

  // ---------- faces ----------
  const faces = {
    // always one wobble away from tears
    scared(c, k, f) {
      const j = (f.wob || 0) * 0.012;
      K.blush(c, k, 5);
      teary(c, k, f, { size: 1.04, lx: f.lx, ly: f.ly, blink: f.blink, dx: Math.sin(f.t * 47) * j, dy: Math.cos(f.t * 53) * j });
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
      K.shut(c, k, 'tight'); LifeKit.Kit.stream(c, k, f.t); tragic(c, k); wail(c, k, f, 0.95, 0.155);
    },
  };
  // e: 0 an ordinary face .. 1 fully puckered
  function sour(c, k, e, f) {
    c.save(); c.translate(0, 0.03 * e * k); c.scale(1 + e * 0.12, 1); K.blush(c, k, 5, 1 + e * 0.35); K.shut(c, k, 'tight', { dy: 0.02 }); K.brows(c, k, 0.17, 0.3, { weight: 1.25 }); knot(c, k, 1 + Math.sin(f.t * 40) * 0.05);
    // cheeks sucked in
[-1, 1].forEach(d => swell(c, d * 0.33 * k, 0.13 * k, d * 0.24 * k, 0.23 * k, d * 0.33 * k, 0.33 * k, 0.022 * k * e, 'rgba(100,42,2,0.8)')); c.restore();
  }
  // wide eyes with the tears rising in them
  function full(c, k, f, level) {
    K.blush(c, k, 5, 1.3); K.wide(c, k, { size: 1.18, ly: -0.7, pupil: 0.95 }); wet(c, k, 0.1 + level * 0.8, Math.sin(f.t * 5) * 0.1, 0.219 * k, 0.248 * k); tragic(c, k, 0.05);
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
      if (q < 0.15) { teary(c, k, f, { size: 1.12 }); tragic(c, k); K.mouth(c, k, 'o', { open: 0.8 }); }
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
    const d = Math.sin(f.t * 30) * 0.012 * k, y = 0.2 * k, g = c.createLinearGradient(0, y, 0, y + 0.24 * k); g.addColorStop(0, '#a82c3c'); g.addColorStop(0.4, '#e2606f'); g.addColorStop(1, '#f28a92');
    c.beginPath(); c.moveTo(-0.17 * k, y - 0.03 * k); c.quadraticCurveTo(0, y + 0.03 * k, 0.17 * k, y - 0.03 * k); c.quadraticCurveTo(0.13 * k, y + 0.12 * k, 0, y + 0.12 * k); c.quadraticCurveTo(-0.13 * k, y + 0.12 * k, -0.17 * k, y - 0.03 * k); c.lineJoin = 'round'; c.lineWidth = 0.05 * k; c.strokeStyle = DARK; c.stroke(); c.lineWidth = 0.025 * k; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#3a080e'; c.fill();
    c.beginPath(); c.moveTo(-0.085 * k, y + 0.04 * k); c.bezierCurveTo(-0.1 * k + d, y + 0.31 * k, 0.1 * k + d, y + 0.31 * k, 0.085 * k, y + 0.04 * k); c.quadraticCurveTo(0, y + 0.015 * k, -0.085 * k, y + 0.04 * k); c.lineWidth = 0.022 * k; c.strokeStyle = '#7d1a24'; c.stroke(); c.fillStyle = g; c.fill();
    swell(c, 0, y + 0.06 * k, 0, y + 0.1 * k, d * 0.6, y + 0.17 * k, 0.012 * k, 'rgba(125,26,36,0.6)'); blob(c, -0.035 * k + d, y + 0.17 * k, 0.016 * k, 0.025 * k, 'rgba(255,220,220,0.75)');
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
      arms(c, r, e, [mix(-0.26, -1.12, q), mix(-0.6, -0.3, q) - lift * 0.15], [mix(1.12, 0.26, q), mix(-0.2, -0.6, q) - lift * 0.15], 0.35);
      if (f.q < 0.76) { const n = (f.a * 1.5) % 1; spray(c, r, [[s * (0.36 + n * 0.08), 0.02 + n * 0.5, 0.11 * e * (1 - n * n)]]); }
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
      arms(c, r, e, [-1, -0.76 + Math.sin(f.a * 40) * 0.05], [0.92, -0.8 - Math.sin(f.a * 40) * 0.05], 0.12);
      // they shrink as they fly, so none of them has to fade
      if (n > 0 && n < 1) spray(c, r, [0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI * (0.9 + i * 0.24), d = mix(0.85, 1.15, 1 - (1 - n) * (1 - n)); return [Math.cos(a) * d, Math.sin(a) * d * 0.9 + n * n * 0.35 + 0.1, 0.12 * (1 - n * n) * f.w]; }));
    },
  };
  // Between finger and thumb: the one thing it always feared. Begs, hands clasped, not to be squeezed.
  const picked = {
    dur: 0.25,
    pose: f => ({ sx: 1 - 0.1 * f.q, sy: 1 + 0.05 * f.q, x: Math.sin(f.a * 11) * 0.07 * f.q }),
    face(c, k, f) {
      const z = 1.2 + Math.sin(f.a * 7) * 0.04;
      K.blush(c, k, 5); teary(c, k, f, { size: z, lx: f.lx * 0.4, ly: -0.4, dx: Math.sin(f.a * 41) * 0.008 }); tragic(c, k, 0.05); lip(c, k, f, { w: 0.95, dy: 0.04 });
      [-1, 1].forEach(s => { const n = (f.a * 1.1 + (s > 0 ? 0.5 : 0)) % 1; roll(c, k, s * 1.12, 0.2 + n * 0.8); });
    },
    front(c, r, f) { const y = 0.68 - Math.abs(Math.sin(f.a * 7)) * 0.08, e = smooth(f.q) * f.w; arms(c, r, e, [-0.13, y], [0.11, y], 0, ELBOW, 1.25); },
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
    front(c, r, f) { const e = smooth(f.q) * f.w; arms(c, r, e, [-0.15, 0.2], [0.15, 0.21], 0, ELBOW, 1.4); },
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
      const e = smooth(part(f.q, 0, 0.15)) * f.w, off = smooth(part(f.q, 0.6, 0.76)), x = mix(0, 1, off), y = mix(0.26, -0.5, off), wave = off * Math.sin(f.a * 22) * 0.06;
      if (off < 0.5) hanky(c, r, x, y, e * 1.55, phew.honk(f) * Math.sin(f.a * 60));
      arms(c, r, e * (1 - off), [-0.24, 0.2], null, 0.05, ELBOW, 1.1);
      arms(c, r, e, null, [x + 0.24 * (1 - off) + wave, y - 0.06], 0.05, [null, [mix(ELBOW[1][0], SHOULDER[1][0], off), mix(ELBOW[1][1], SHOULDER[1][1], off)]], 1.1);
      if (off >= 0.5) hanky(c, r, x + wave, y - 0.14, e * 0.8, Math.sin(f.a * 30));
    },
  };
  // Might it be saved? Arms flung wide, ready for the big embrace.
  const hope = {
    dur: 0.35,
    pose(f) { const b = Math.abs(Math.sin(f.a * 5)); return { y: -0.06 * b * f.q, sy: 1 + 0.05 * b * f.q, sx: 1 - 0.03 * b * f.q }; },
    mood: 'hope',
    front(c, r, f) { const e = smooth(f.q) * f.w, u = Math.sin(f.a * 10) * 0.06; arms(c, r, e, [-1.16, -0.4 + u], [1.12, -0.36 + u], 0.12, SHOULDER, 1.1); },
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
    const N = end(), L = (1.25 + Math.sin(t * 60) * 0.12) * p * r, w = (0.1 + 0.2 * p) * r;
    c.save(); c.translate(N.x * r, N.y * r); c.rotate(N.out); c.lineJoin = 'round';
    // layers, brightest in the middle, the end torn into tongues
    [['rgba(150,84,0,0.5)', 1.16, 1.03], ['rgba(250,190,24,0.95)', 1, 1], ['rgba(255,232,96,0.95)', 0.66, 0.9], ['rgba(255,253,226,0.95)', 0.26, 0.74]].forEach(([col, a, l], i) => {
      const W = w * a, M = L * l, j = Math.sin(t * 43 + i) * 0.05;
      c.fillStyle = col; c.beginPath(); c.moveTo(-0.12 * r, -0.07 * r * a); c.quadraticCurveTo(M * 0.4, -W * 0.45, M * (0.84 + j), -W); c.quadraticCurveTo(M * 0.78, -W * 0.5, M * 0.76, -W * 0.36); c.quadraticCurveTo(M * 0.9, -W * 0.2, M, 0); c.quadraticCurveTo(M * 0.88, W * 0.16, M * 0.74, W * 0.36); c.quadraticCurveTo(M * 0.8, W * 0.6, M * (0.88 - j), W); c.quadraticCurveTo(M * 0.4, W * 0.45, -0.12 * r, 0.07 * r * a); c.fill();
    });
    for (let i = 0; i < 4; i++) {
      const q = (t * 4 + i / 4) % 1, z = 0.1 * r; c.globalAlpha = Math.min(1, 2 - 2 * q);
      pic(c, 'juice', L * (0.8 + q * 0.6), (i - 1.5) * w * (0.6 + q * 0.7), z, z, q => { blob(q, 0, 0, 0.9, 0.9, 'rgba(150,84,0,0.6)'); blob(q, 0, 0, 0.78, 0.78, radial(q, 0.1, 0.25, 0.05, 1, [[0, '#fff6b0'], [0.5, '#ffd93a'], [1, '#e79a08']])); blob(q, -0.25, -0.3, 0.2, 0.2, '#fff'); });
    }
    c.restore();
  }
  const escape = {
    dur: END,
    run(f) {
      const { tt } = f, [x, y] = path(tt);
      if (tt < GO) { const e = smooth(part(tt, 0.05, 0.3)); return { x, y, sx: 1 - 0.24 * e + Math.sin(tt * 60) * 0.012 * e, sy: 1 + 0.12 * e, shadow: true }; }
      const hang = smooth(part(tt, DRY - 0.12, DRY)) * (1 - smooth(part(tt, LAST - 0.06, LAST)));
      const [x1, y1] = path(tt + 0.01), nose = Math.atan2(y1 - y, x1 - x) + end().turn;
      const kick = smooth(part(tt, GO, GO + 0.08)), wag = Math.sin(tt * 26) * 0.1 * (1 - hang), st = 0.12 * jetAt(tt);
      return { x, y, rot: (nose * kick + wag) * (1 - hang) + Math.sin(tt * 9) * 0.08 * hang, ...(Produce.on ? { sx: 1 - st * 0.8, sy: 1 + st } : { sx: 1 + st, sy: 1 - st * 0.8 }) };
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
      if (!f.fly && tt < GO + 0.1) return arms(c, r, smooth(part(tt, 0, 0.15)), [-0.36, 0.46], [0.32, 0.46], -0.3);
      const u = Math.sin(f.t * 34) * 0.07; arms(c, r, 1, [-1.08, -0.62 + u], [1.06, -0.5 - u], 0.12);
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
