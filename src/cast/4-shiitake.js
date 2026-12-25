// Shiitake: painfully shy. The worst thing in the world is being looked at, so everything is done from under the cap.
(() => {
  const K = Cast.Kit, { clamp, smooth, hump, part } = K, { sin, cos, abs, max, min, PI } = Math;
  const CREAM = '#e2bf90', DOWN = 0.69; // DOWN: how far the cap drops to touch the board

  // ---------- the body in two pieces ----------
  // Same shapes as BODY[4] in art.js. Like the whole bodies there, each piece is painted once per size and kept, because gradients are slow.
  function paintStem(c, r) {
    Art.rr(c, -0.5 * r, -0.15 * r, r, 1.08 * r, 0.36 * r);
    const g = c.createLinearGradient(-0.4 * r, 0, 0.4 * r, 0); g.addColorStop(0, '#fff7e6'); g.addColorStop(1, '#e8d2ad');
    c.fillStyle = g; c.fill(); Art.outline(c, r, '#8e6a44');
  }
  function paintCap(c, r) {
    const cap = () => {
      c.beginPath(); c.moveTo(-0.98 * r, -0.12 * r);
      c.bezierCurveTo(-0.98 * r, -r, 0.98 * r, -r, 0.98 * r, -0.12 * r); c.quadraticCurveTo(0.98 * r, 0.05 * r, 0.7 * r, 0.04 * r);
      c.quadraticCurveTo(0, -0.05 * r, -0.7 * r, 0.04 * r); c.quadraticCurveTo(-0.98 * r, 0.05 * r, -0.98 * r, -0.12 * r); c.closePath();
    };
    const g = c.createRadialGradient(-0.25 * r, -0.65 * r, r * 0.05, 0, -0.3 * r, r * 1.1); g.addColorStop(0, '#c98d5a'); g.addColorStop(0.6, '#8f5530'); g.addColorStop(1, '#5e341d');
    cap(); c.fillStyle = g; c.fill();
    c.save(); cap(); c.clip(); c.fillStyle = 'rgba(255,236,205,0.55)';
    [[-0.5, -0.5, 0.09], [0.15, -0.68, 0.07], [0.5, -0.35, 0.08], [-0.15, -0.35, 0.05], [0.72, -0.15, 0.05], [-0.75, -0.2, 0.05]].forEach(([x, y, s]) => { c.beginPath(); c.ellipse(x * r, y * r, s * r * 1.5, s * r, x, 0, K.TAU); c.fill(); });
    c.restore(); cap(); Art.outline(c, r, '#3d2112'); Art.shine(c, -0.45 * r, -0.62 * r, r * 0.18, r * 0.08, 0.35, -0.35);
  }
  // a painter, the box round what it paints in units of r (kept tight, as turned pictures cost by area), and its pictures by size in real pixels
  const STEM = { paint: paintStem, x: -0.56, y: -0.21, w: 1.12, h: 1.2, pics: new Map() };
  const CAP = { paint: paintCap, x: -1.04, y: -0.85, w: 2.08, h: 0.96, pics: new Map() };
  // The lifelike mushroom cut from its picture: the hollow under the cap (behind the stem), the stem, and the cap with its front brim. Paths are in picture pixels.
  const lip = c => { c.moveTo(35, 165); c.bezierCurveTo(38, 151, 62, 147, 78, 141); c.bezierCurveTo(98, 129, 118, 128.5, 131, 128.5); c.bezierCurveTo(152, 128.5, 170, 130, 184, 135); c.bezierCurveTo(206, 142, 221, 150, 222.5, 164); };
  const hollow = c => { c.beginPath(); lip(c); c.lineTo(224, 178); c.bezierCurveTo(196, 200, 66, 200, 34, 180); c.closePath(); };
  const cut = (c, r) => { const [x, y] = Produce.spot(4, 0, 0), [u, v] = Produce.spot(4, 1, 1); c.translate(x * r, y * r); c.scale((u - x) * r, (v - y) * r); };
  const whole = (c, r) => Produce.body(c, 4, r, 1);
  function paintBrim(c, r) {
    whole(c, r); cut(c, r); c.globalCompositeOperation = 'destination-out'; c.beginPath(); lip(c); c.lineTo(222.5, 256); c.lineTo(35, 256); c.closePath(); c.fill();
  }
  function paintHollow(c, r) {
    c.save(); cut(c, r); hollow(c); c.clip(); c.fillStyle = '#5a2a12'; c.fillRect(0, 100, 256, 120);
    LifeKit.blob(c, 129, 160, 94, 28, LifeKit.radial(c, 129, 150, 20, 95, [[0, '#4a2817'], [0.55, '#8a5f42'], [1, '#c9a27c']]));
    c.lineWidth = 0.9; c.strokeStyle = 'rgba(50,22,10,0.45)'; c.beginPath(); for (let i = 0; i < 64; i++) { const a = i / 64 * K.TAU; c.moveTo(129 + 30 * cos(a), 146 + 6 * sin(a)); c.lineTo(129 + 93 * cos(a), 160 + 27 * sin(a)); } c.stroke();
    c.restore(); c.save(); // the real gills on both sides
    cut(c, r); c.beginPath(); lip(c); c.lineTo(222.5, 192); c.lineTo(35, 192); c.closePath(); c.clip(); c.beginPath(); c.moveTo(0, 0); c.lineTo(77, 0); c.lineTo(75, 150); c.lineTo(68, 186); c.lineTo(68, 200); c.lineTo(0, 200); c.moveTo(256, 0); c.lineTo(183, 0); c.lineTo(185, 150); c.lineTo(192, 186); c.lineTo(192, 200); c.lineTo(256, 200); c.clip();
    const [x, y] = Produce.spot(4, 0, 0), [u, v] = Produce.spot(4, 1, 1); c.scale(1 / ((u - x) * r), 1 / ((v - y) * r)); c.translate(-x * r, -y * r); whole(c, r); c.restore();
    c.save(); cut(c, r); hollow(c); c.clip(); LifeKit.blob(c, 130, 150, 80, 60, LifeKit.radial(c, 130, 150, 40, 80, [[0, 'rgba(66,34,18,0.8)'], [0.6, 'rgba(66,34,18,0.6)'], [1, 'rgba(66,34,18,0)']])); c.restore();
  }
  function paintFoot(c, r) {
    whole(c, r); cut(c, r); c.globalCompositeOperation = 'destination-in'; c.beginPath();
    c.moveTo(71, 190); c.lineTo(75.5, 154); c.bezierCurveTo(76, 138, 98, 129, 131, 129); c.bezierCurveTo(164, 129, 183, 134, 184, 150); c.lineTo(188.5, 190); c.lineTo(200, 194); c.lineTo(200, 256); c.lineTo(60, 256); c.lineTo(60, 194); c.closePath(); c.fill();
  }
  function paintPink(c, r) { paintFoot(c, r); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#ff5f70'; c.fillRect(0, 0, 256, 256); }
  function paintShade(c, r) { cut(c, r); hollow(c); c.clip(); c.strokeStyle = 'rgba(45,16,6,0.13)'; for (let w = 6; w < 44; w += 6) { c.lineWidth = w; c.beginPath(); lip(c); c.stroke(); } }
  const box = { x: -1.26, y: -1.02, w: 2.52, h: 1.56 }, low = { x: -0.74, y: -0.28, w: 1.5, h: 1.36 };
  const BRIM = { paint: paintBrim, ...box, pics: new Map() }, HOLLOW = { paint: paintHollow, ...box, pics: new Map() }, SHADE = { paint: paintShade, ...box, pics: new Map() };
  const FOOT = { paint: paintFoot, ...low, pics: new Map() }, PINK = { paint: paintPink, ...low, pics: new Map() };
  function stamp(c, part, r) {
    const m = c.getTransform(), px = clamp(Math.ceil(r * Math.hypot(m.a, m.b) / 8) * 8, 8, 160); // steps of 8, so a changing size doesn't fill the memory
    let pic = part.pics.get(px);
    if (!pic) {
      pic = document.createElement('canvas'); pic.width = Math.ceil(px * part.w); pic.height = Math.ceil(px * part.h);
      const x = pic.getContext('2d'); x.translate(-part.x * px, -part.y * px); part.paint(x, px); part.pics.set(px, pic);
    }
    c.drawImage(pic, part.x * r, part.y * r, pic.width / px * r, pic.height / px * r);
  }
  // m: where the cap is, { x, y, rot, sx, sy }. The stem ducks so its head stays inside a low cap. pink: 0..1 flush
  function drawStem(c, r, m, pink) {
    if (Produce.on) {
      place(c, r, m, HOLLOW); const top = max(-0.24, m.y - 0.8); c.save(); c.translate(0, 1.03 * r); c.scale(1, (1.03 - top) / 1.27); c.translate(0, -1.03 * r); stamp(c, FOOT, r);
      if (pink > 0.01) { c.globalAlpha *= 0.3 * pink; stamp(c, PINK, r); }
      c.restore(); return;
    }
    const top = max(-0.15, m.y - 0.6); c.save(); c.translate(0, 0.93 * r); c.scale(1, (0.93 - top) / 1.08); c.translate(0, -0.93 * r);
    stamp(c, STEM, r); if (pink > 0.01) { Art.rr(c, -0.5 * r, -0.15 * r, r, 1.08 * r, 0.36 * r); c.fillStyle = `rgba(255,110,125,${(Produce.on ? 0.15 : 0.32) * pink})`; c.fill(); }
    c.restore();
  }
  const place = (c, r, m, part, a = 1) => { c.save(); c.globalAlpha *= a; c.translate(m.x * r, m.y * r); c.rotate(m.rot); c.scale(m.sx, m.sy); stamp(c, part, r); c.restore(); };
  function drawCap(c, r, m) {
    if (!Produce.on) return place(c, r, m, CAP);
    const a = clamp(max(m.y, abs(m.rot)) * 3); if (a > 0.02) place(c, r, m, SHADE, a);
    place(c, r, m, BRIM);
  }

  // the whole cap with a gap where the stem is, to lay over the picture
  const HAT = { ...box, pics: new Map(), paint(c, r) {
    stamp(c, HOLLOW, r); c.save(); cut(c, r); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.moveTo(76, 100); c.lineTo(75, 150); c.lineTo(67, 200); c.lineTo(192, 200); c.lineTo(185, 150); c.lineTo(184, 100); c.closePath(); c.fill(); c.restore(); stamp(c, BRIM, r);
  } };
  // The scared mushroom wears its cap a little low, and lower still when it hides: the cap grows down from its top, so the one in the picture stays covered.
  const LOW = 0.08, sunk = d => ({ x: 0, y: d, rot: 0, sx: 1, sy: 1 + d });
  function tuck(c, k, f, d) {
    if (!Produce.on || (f.act && f.act.body)) return;
    const P = Art.FACE[4], r = k / P.k; c.save(); c.translate(-P.x * r, -P.y * r); place(c, r, sunk(d), SHADE, d * 3); place(c, r, sunk(d), HAT); c.restore();
  }

  // ---------- helpers ----------
  // eased keyframes: [[when, value], ...]
  function keys(q, list) {
    if (q <= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) if (q < list[i][0]) { const a = list[i - 1], b = list[i]; return a[1] + (b[1] - a[1]) * smooth(part(q, a[0], b[0])); }
    return list[list.length - 1][1];
  }
  // an act where the cap moves. cap(f) says where it is; the rest is an ordinary act
  function capAct(cap, act) {
    const at = f => { const m = cap(f), w = f.w, d = Produce.on && (f.mood || 'scared') === 'scared' ? LOW * (1 - w) : 0; return { x: (m.x || 0) * w, y: (m.y || 0) * w + d, rot: (m.rot || 0) * w, sx: 1 + ((m.sx || 1) - 1) * w, sy: (1 + ((m.sy || 1) - 1) * w + d) * (Produce.on ? 1 - 0.13 * max(0, (m.y || 0) * w) : 1) }; };
    return { ...act,
      body: (c, r, f) => drawStem(c, r, at(f), act.pink ? act.pink(f) * f.w : 0),
      front: (c, r, f) => { const m = at(f); drawCap(c, r, m); if (act.hands) act.hands(c, r, f, m); } };
  }
  // a little arm growing out of the side of the stem, with a good big mitten. s: -1 or 1 for the side, e: 0..1 how far out
  function reach(c, r, s, x, y, e, bend = 0, y0 = 0.74) {
    if (e <= 0.02) return;
    e = clamp(e * 2.2); // out quickly, so there is never a speck of a hand
    const x0 = s * 0.5; c.save(); c.translate(x0 * r, y0 * r); c.scale(e, e);
    K.arm(c, r, 0, 0, x - x0, y - y0, CREAM, s * bend);
    c.restore();
  }
  // both hands on the brim
  const grip = (c, r, m, e) => { for (const s of [-1, 1]) reach(c, r, s, m.x + s * 0.86, m.y + s * m.rot * 0.86 + 0.24, e, 0.2); };

  // ---------- faces ----------
  // Shy eyes never meet yours: they look down and away, dart up for a peek, then dart away again.
  const look = f => {
    const c = (f.t * 0.23 + (f.seed || 0) * 0.37) % 1, peek = hump(part(c, 0.8, 0.95), 0.12, 0.88), away = sin(f.t * 0.4 + (f.seed || 0)) > 0 ? 1 : -1;
    return { lx: ((f.lx || 0) * 0.5 + away * 0.7) * (1 - peek), ly: 0.9 - peek * 1.3, peek };
  };
  const jit = f => (f.wob || 0) * sin(f.t * 47) * 0.012;
  const faces = {
    scared(c, k, f) {
      const l = look(f), up = Produce.on ? -0.06 : 0;
      K.blush(c, k, 4, 1.3); K.brows(c, k, 0.33, 0.2, { dy: 0.02 + up });
      K.eyes(c, k, { size: 1.05, lx: l.lx, ly: l.ly, blink: f.blink, water: true, dx: l.lx * 0.05 + jit(f), dy: l.ly * 0.025 + up });
      K.mouth(c, k, 'wavy', { w: 0.7, t: f.t, dx: l.lx * 0.07, dy: 0.03 }); tuck(c, k, f, LOW);
      if (f.tear) K.drop(c, -0.4 * k, (0.04 + ((f.t * 0.5) % 1) * 0.28) * k, 0.05 * k, 1 - ((f.t * 0.5) % 1) * 0.6);
      if (f.sweat) K.drop(c, 0.5 * k, -0.2 * k, 0.06 * k, 0.95);
    },
    hide(c, k, f) {
      const s = sin(f.t * 0.9) > 0 ? 1 : -1;
      K.blush(c, k, 4, 1.5); if (!Produce.on) K.brows(c, k, 0.32, 0.2, { dy: 0.02 });
      K.wide(c, k, { lx: s, ly: 0.3, squint: Produce.on ? 0 : 0.25, pupil: 1.3, dy: Produce.on ? -0.17 : 0 }); K.mouth(c, k, 'pout', { w: 0.8, dx: -s * 0.04, dy: Produce.on ? -0.07 : 0 }); tuck(c, k, f, 0.24);
    },
    shock(c, k, f) {
      K.blush(c, k, 4, 1.3); K.wide(c, k, { size: 1.15, lx: (f.lx || 0) * 0.3, ly: (f.ly || 0) * 0.3, pupil: 0.8, dx: jit(f) }); K.mouth(c, k, 'o', { w: 0.8, open: 0.75, dy: 0.02 });
    },
    squeeze(c, k, f) { K.blush(c, k, 4, 1.3); K.shut(c, k, 'tight'); K.mouth(c, k, 'wavy', { w: 0.7, t: f.t, open: 1.3 }); },
    freeze(c, k, f) {
      K.blush(c, k, 4); K.wide(c, k, { size: 1.1, ly: -0.7, pupil: 0.8 }); K.mouth(c, k, 'flat', { w: 0.6 });
      K.drop(c, 0.5 * k, (-0.2 + ((f.t * 0.4) % 1) * 0.3) * k, 0.06 * k, 0.9);
    },
    phew(c, k, f) { K.blush(c, k, 4, 1.3); K.shut(c, k, 'rest'); K.mouth(c, k, 'o', { w: 0.7, open: 0.5 }); },
    hope(c, k, f) { K.blush(c, k, 4, 1.4); K.brows(c, k, 0.33, 0.24, { dy: 0.02 }); K.eyes(c, k, { size: 1.12, star: true, ly: -0.5, lx: (f.lx || 0) * 0.5, blink: f.blink }); K.mouth(c, k, 'smile', { w: 0.75 }); },
    happy(c, k) { K.blush(c, k, 4, 1.7); K.shut(c, k, 'happy'); K.mouth(c, k, 'grin', { w: 0.75, open: 0.75, dy: 0.02 }); },
    sleep(c, k, f) { K.blush(c, k, 4, 1.2); K.shut(c, k, 'rest'); K.mouth(c, k, 'o', { w: 0.55, open: 0.4 + sin(f.t * 2) * 0.1 }); },
  };

  // ---------- nervous habits ----------
  // Someone's looking! Tugs the cap right down, then tips up one side to see if they've gone.
  const TUG_Y = [[0, 0], [0.1, -0.12], [0.22, DOWN], [0.5, DOWN], [0.58, 0.36], [0.8, 0.36], [0.88, 0.5], [1, 0]], TUG_R = [[0.5, 0], [0.58, -0.3], [0.8, -0.3], [0.88, 0]];
  const tug = capAct(f => ({ y: keys(f.q, TUG_Y) + (f.q > 0.24 && f.q < 0.5 ? sin(f.a * 45) * 0.012 : 0), rot: keys(f.q, TUG_R) }), {
    dur: 2.7,
    face(c, k, f) {
      if (f.q < 0.12) return false;
      K.blush(c, k, 4, 1.5);
      if (f.q < 0.5) K.shut(c, k, 'tight'); else K.wide(c, k, { size: 1.15, lx: keys(f.q, [[0.6, 0.9], [0.66, -0.9], [0.72, -0.9], [0.77, 0.4]]), pupil: 1.2 });
      K.mouth(c, k, 'wavy', { w: 0.8, t: f.t * 2, open: 1.3 });
    },
    hands: (c, r, f, m) => grip(c, r, m, hump(f.q, 0.08, 0.92)),
  });

  // Twiddles its fingers and can't look you in the eye.
  const twiddle = capAct(() => ({}), {
    dur: 2.6,
    pose: f => ({ x: sin(f.a * 3.6) * 0.06 }),
    face(c, k, f) {
      const peek = hump(part(f.q, 0.5, 0.7), 0.15, 0.85);
      K.blush(c, k, 4, 1.7); K.brows(c, k, 0.33, 0.2, { dy: 0.02 }); K.eyes(c, k, { lx: 1.5 - peek * 1.5, ly: 1.2 - peek * 1.6, blink: hump(part(f.q, 0.72, 0.8)) }); K.mouth(c, k, 'pout', { w: 0.7, dy: -0.07 });
    },
    hands(c, r, f) {
      const a = f.a * 9, e = hump(f.q, 0.1, 0.9);
      for (const s of [-1, 1]) reach(c, r, s, s * 0.15 + 0.07 * cos(a) * s, 0.88 + s * 0.08 * sin(a), e, -0.2, 0.74);
    },
  });

  // The tiniest sneeze, and off comes the cap. Mortifying.
  const SN_Y = [[0.42, 0], [0.55, -0.5], [0.62, -0.48], [0.72, DOWN], [0.88, DOWN], [1, 0]], SN_R = [[0.42, 0], [0.55, 0.3], [0.72, 0]];
  const sneeze = capAct(f => ({ y: keys(f.q, SN_Y), rot: keys(f.q, SN_R) }), {
    dur: 2.5,
    pose: f => ({ sy: keys(f.q, [[0, 1], [0.12, 1.05], [0.2, 1.03], [0.36, 1.1], [0.43, 0.8], [0.55, 1.04], [0.62, 1], [0.72, 0.94], [0.78, 1]]), sx: keys(f.q, [[0.36, 1], [0.43, 1.12], [0.55, 1]]) }),
    pink: f => smooth(part(f.q, 0.5, 0.65)),
    face(c, k, f) {
      const q = f.q; K.blush(c, k, 4, 1.3 + part(q, 0.5, 0.65) * 0.6);
      if (q < 0.38) { K.eyes(c, k, { lid: 0.2 + part(q, 0, 0.3) * 0.4, slant: -0.4, ly: -1 }); K.mouth(c, k, 'o', { open: 0.4 + part(q, 0, 0.36) * 0.9 }); }
      else if (q < 0.5) { K.shut(c, k, 'tight'); K.mouth(c, k, 'o', { w: 1.3, open: 0.8 }); }
      else { K.wide(c, k, { size: 1.2, ly: -1 }); K.mouth(c, k, 'wavy', { w: 0.8, t: f.t * 2, open: 1.3 }); }
    },
    hands: (c, r, f, m) => {
      const p = part(f.q, 0.4, 0.58); if (p > 0 && p < 1) for (const s of [-1, 1]) K.puff(c, s * (0.3 + p * 0.6) * r, (0.75 + p * 0.1) * r, r * (0.1 + p * 0.12), 1 - p);
      grip(c, r, m, hump(part(f.q, 0.5, 0.98), 0.25, 0.8));
    },
  });

  // ---------- reactions ----------
  // The knife glints, always up on the right: tips the cap that way like an umbrella and cowers behind the brim.
  const TIP = [[0, 0], [0.07, -0.2], [0.18, 1], [0.78, 1], [1, 0]];
  const knife = capAct(f => { const e = keys(f.q, TIP); return { x: 0.06 * e, y: 0.4 * e, rot: 0.48 * e + (e > 0.9 ? sin(f.a * 40) * 0.015 : 0) }; }, {
    dur: 1.6,
    pose: f => { const e = hump(f.q, 0.18, 0.78); return { x: -0.1 * e, rot: -0.1 * e, sy: 1 - 0.06 * e }; },
    face(c, k, f) { K.blush(c, k, 4, 1.3); K.wide(c, k, { size: 1.15, lx: 1, ly: -0.6 }); K.mouth(c, k, 'teeth', { w: 0.8, t: f.t }); },
    hands: (c, r, f, m) => reach(c, r, -1, m.x - 0.84, m.y - 0.84 * m.rot + 0.24, hump(f.q, 0.15, 0.85), 0.2),
  });

  // Touched! Goes pink all over, hands to its cheeks, looking anywhere but at you.
  const picked = capAct(f => ({ y: 0.07 * f.q, x: -sin(f.a * 7) * 0.04 }), {
    dur: 0.25,
    pose: f => ({ x: sin(f.a * 7) * 0.08, sy: 1 - 0.04 * f.q }),
    pink: f => f.q,
    face(c, k, f) {
      const s = sin(f.a * 2.5 + 1) > 0 ? 1 : -1;
      K.blush(c, k, 4, 2); K.eyes(c, k, { size: 1.05, lx: s * 1.3, ly: 1, water: true, blink: abs(sin(f.a * 2.5 + 1)) < 0.25 ? 1 : 0 }); K.mouth(c, k, 'wavy', { w: 0.6, t: f.t * 2, open: 1.3 });
    },
    hands: (c, r, f) => { for (const s of [-1, 1]) reach(c, r, s, s * 0.4, 0.62, f.q * f.w, -0.6, 0.8); },
  });

  // Someone vanished next door: jumps, and the cap comes down crooked over one eye.
  const bumped = capAct(f => ({ y: keys(f.q, [[0, 0], [0.4, -0.32], [0.8, 0.42], [1, 0.36]]), rot: ((f.seed * 10 | 0) % 2 ? 1 : -1) * keys(f.q, [[0.3, 0], [0.8, 0.26]]) }), {
    dur: 0.36, mood: 'shock',
    pose: f => ({ y: -0.1 * hump(f.q, 0.4, 0.5), sy: keys(f.q, [[0, 1], [0.35, 1.08], [0.8, 0.94], [1, 1]]) }),
  });

  // The chef's awake: nobody here, just an ordinary mushroom. Now and then a pair of eyes checks whether he's gone.
  const peeking = f => { const c = (f.a + (abs(f.seed || 0) * 1.7) % 1.6) % 3.4; return f.q < 1 ? 0 : hump(part(c, 2, 3.1), 0.2, 0.85); };
  const hush = capAct(f => ({ y: keys(f.q, [[0, 0], [0.25, -0.12], [0.7, DOWN], [1, DOWN]]) - 0.36 * peeking(f), sy: keys(f.q, [[0.6, 1], [0.75, 0.88], [1, 1]]), sx: keys(f.q, [[0.6, 1], [0.75, 1.06], [1, 1]]) }), {
    dur: 0.45,
    face(c, k, f) {
      if (f.q < 0.55 || (f.q === 1 && f.w < 1)) return false; // dropping, or coming back out
      if (peeking(f) > 0.05) K.wide(c, k, { dy: 0.06, size: 1.05, pupil: 1.2, lx: sin(f.a * 5) > 0 ? 0.9 : -0.9 });
    },
  });

  // He's asleep: up comes the cap in both hands, and out comes a long held breath.
  const phew = capAct(f => ({ y: keys(f.a, [[0, 0], [0.1, 0.2], [0.3, -0.4], [0.42, -0.3], [0.7, -0.3], [0.9, -0.05]]) }), {
    dur: 0.9, mood: 'phew',
    pose: f => ({ sy: keys(f.a, [[0, 1], [0.1, 0.92], [0.3, 1.06], [0.8, 0.96]]) }),
    hands: (c, r, f, m) => {
      const p = part(f.a, 0.3, 0.88); grip(c, r, m, hump(part(f.a, 0.02, 0.9), 0.2, 0.85));
      if (p > 0) K.puff(c, (0.35 + p * 0.5) * r, (0.68 - p * 0.12) * r, r * (0.15 + p * 0.14), 1.2 - p * 1.2);
    },
  });

  // Could it be me? A small hand goes up, thinks better of it, and goes up again.
  const hope = capAct(f => ({ y: -0.06 * f.q * (1 + sin(f.a * 6)), rot: -0.07 * f.q }), {
    dur: 0.35, mood: 'hope',
    hands: (c, r, f) => { const up = f.q * (0.7 + 0.3 * smooth(sin(f.a * 2.2) * 1.5 + 0.8)); reach(c, r, 1, 0.93 + sin(f.a * 11) * 0.08, 0.8 - up * 0.52, f.q * f.w, -0.25); },
  });

  // ---------- escape ----------
  // Off the board: a perfectly ordinary mushroom, with feet. Stops halfway to lift its cap goodbye.
  // To the counter: floats up under the cap like a parachute.
  const STOP = 0.8, GO = 1.45, PACE = 6.5 * PI / STOP; // PACE: stops with both feet on the ground
  const step = tt => (tt < STOP ? part(tt, 0.2, 0.4) * part(STOP - tt, 0, 0.12) : part(tt, GO, GO + 0.1));
  const stride = tt => PACE * (min(tt, STOP) + max(0, tt - GO));
  const escape = capAct(f => (f.fly ? { y: -0.5 * smooth(f.q * 4), sx: 1 + 0.08 * smooth(f.q * 4) } : { y: keys(f.tt, [[0, 0], [0.2, DOWN], [STOP, DOWN], [STOP + 0.16, -0.28], [GO - 0.16, -0.28], [GO, DOWN]]), rot: sin(stride(f.tt)) * 0.05 * step(f.tt) }), {
    dur: 2.4, mood: 'happy',
    run(f) {
      const s = step(f.tt);
      return { x: keys(f.tt, [[0.2, 0], [STOP, 0.95]]) + 6 * part(f.tt, GO, 2.4) ** 1.4, y: -abs(sin(stride(f.tt))) * 0.05 * s, rot: 0.06 * s, shadow: true };
    },
    fly: f => ({ rot: sin(f.q * PI * 2) * 0.3 }),
    trail: { kind: 'dust', every: 0.12, y: 1.1 },
    back(c, r, f) {
      c.translate(0, -0.4 * r * (1 - smooth(f.tt / 0.15))); // out from under the stem
      if (f.fly) K.legs(c, r, f.a * 18, CREAM, { y: 0.8, stride: 0.15 });
      else { const s = step(f.tt); K.legs(c, r, stride(f.tt), CREAM, { y: 0.8, stride: 0.42 * s }); }
    },
    hands(c, r, f, m) { grip(c, r, m, f.fly ? smooth(f.q * 5) : hump(part(f.tt, STOP, GO), 0.2, 0.8)); },
  });

  Cast.add(4, {
    fear: 'hide',
    faces,
    idles: [tug, twiddle, sneeze],
    on: { knife, picked, bumped, hush, phew, hope },
    escape,
    // barely more than a breath
    voice: {
      eep: S => { S.noise(0.12, 2600, 1500, 0.03, 0, 1.2); S.tone(784, 659, 0.13, 'sine', 0.045, 0.02); },
      yay: S => { S.noise(0.1, 1600, 2800, 0.03, 0, 1.2); S.tone(523, 587, 0.13, 'sine', 0.05, 0.02); S.tone(659, 784, 0.2, 'sine', 0.05, 0.17); },
    },
  });
})();
