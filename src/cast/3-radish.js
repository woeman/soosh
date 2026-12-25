/* ===== Radish: tiny and furious. Fear comes out as temper, and the temper comes out as steam. ===== */
// The leaves work like a cat's ears: up when it's livid, flat when it's frightened.
(() => {
  const { Kit } = Cast, { TAU, smooth, part, hump, clamp } = Kit;
  const COL = '#f2476c', UP = 0.35; // body colour, and how far the leaves lean at rest
  const mix = (a, b, q) => a + (b - a) * q;
  const buzz = (f, n = 0.02, s = 50) => Math.sin(f.t * s) * n; // shaking with rage, or something

  const life = () => typeof Produce !== 'undefined' && Produce.on, skin = () => (life() ? '#de3656' : COL);

  // ---------- parts ----------
  // The lifelike picture cut in three (corners in picture pixels): each leaf with its stem, and the round body with the bud between them. They overlap by a hair, so no seam shows.
  const BUD = [[129.7, 64], [130.3, 53], [133, 60], [139, 63], [139, 70], [134, 87]];
  const CUT = [
    { box: [48, 0, 134, 92], hub: [122.5, 91], at: [[0, 0], [123, 0], [124, 44], [130.3, 53], [129.7, 64], [128, 72], [131, 87], [130, 89], [115, 89], [0, 89]] },
    { box: [120, 0, 210, 92], hub: [139, 91], at: [[256, 0], [123, 0], [124, 44], [130.3, 53], [133, 60], [139, 63], [139, 70], [134, 87], [134, 89], [146, 89], [256, 89]] },
    { box: [44, 48, 212, 256], at: [[0, 84], [113, 84], [115, 87.5], [131, 86.5], [128, 72], ...BUD, [145, 87], [147, 84], [256, 84], [256, 256], [0, 256]] },
  ];
  const cuts = new Map();
  function pieces(r) {
    const d = Math.min(2, window.devicePixelRatio || 1), [ax, ay] = Produce.spot(3, 0, 0), [bx, by] = Produce.spot(3, 256, 256), q = Math.max(8, Math.round(((bx - ax) * r * d) / 4) * 4);
    let P = cuts.get(q); if (P) return P;
    const R = q / (bx - ax), sx = q / 256, sy = ((by - ay) * R) / 256;
    P = CUT.map(({ box, at, hub }) => {
      const x = Math.floor(box[0] * sx), y = Math.floor(box[1] * sy), im = document.createElement('canvas'), c = im.getContext('2d'); im.width = Math.ceil(box[2] * sx) - x; im.height = Math.ceil(box[3] * sy) - y;
      c.save(); c.translate(-ax * R - x, -ay * R - y); Produce.body(c, 3, R, 1); c.restore();
      c.globalCompositeOperation = 'destination-in'; c.translate(-x, -y); c.scale(sx, sy); c.lineWidth = 1.4; c.lineJoin = 'round';
      const m = new Path2D(); at.forEach(([u, v]) => m.lineTo(u, v)); m.closePath();
      const k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const b = k.getContext('2d'); b.setTransform(c.getTransform()); b.lineWidth = 1.4; b.fill(m); b.stroke(m);
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(k, 0, 0);
      return { im, x: ax + x / R, y: ay + y / R, w: im.width / R, h: im.height / R, hub: hub && Produce.spot(3, ...hub) };
    });
    if (cuts.size > 12) cuts.clear(); cuts.set(q, P); return P;
  }
  function lifeBody(c, r, lean, long, red) {
    const [L, G, B] = pieces(r), put = (p, x = 0, y = 0) => c.drawImage(p.im, (p.x - x) * r, (p.y - y) * r, p.w * r, p.h * r);
    [L, G].forEach((p, i) => { const [x, y] = p.hub, s = i ? 1 : -1, n = lean - UP, l = (1 + ((long.length ? long[i] : long) - 1) * 0.6) * (n < 0 ? 1 + 0.5 * n : 1 - 0.12 * n); // tall leaves would reach into the next cell
      c.save(); c.translate(x * r, y * r); c.rotate(s * n * (n < 0 ? 1.5 : 0.8)); c.scale(l, l); put(p, x, y); c.restore(); });
    put(B);
    if (red > 0) { const g = c.globalAlpha; c.globalAlpha = g * Math.min(1, red); LifeKit.pic(c, 'flush', 0, 0.05 * r, 0.8 * r, 0.76 * r, q => LifeKit.blob(q, 0, 0, 1, 1, LifeKit.radial(q, 0, 0.1, 0.2, 1, [[0, 'rgba(225,0,20,0.3)'], [0.8, 'rgba(205,0,20,0.42)'], [1, 'rgba(205,0,20,0)']]))); c.globalAlpha = g; }
  }
  // The drawn body (when the pictures are missing) as in art.js, but in two pictures, so the leaves can move. Drawn once per size and kept, like the bodies in art.js.
  let kept = {};
  function parts(r) {
    if (kept.r === r) return kept;
    const d = Math.min(2, window.devicePixelRatio || 1);
    // a picture reaching w to each side, and from y0 to y1, in units of r
    const pic = (w, y0, y1, draw) => {
      const im = document.createElement('canvas'), c = im.getContext('2d'); im.width = Math.ceil(2 * w * r * d); im.height = Math.ceil((y1 - y0) * r * d);
      c.scale(d, d); c.translate(w * r, -y0 * r); draw(c); return { im, x: -w * r, y: y0 * r, w: im.width / d, h: im.height / d };
    };
    return (kept = {
      r,
      leaf: pic(0.2, -0.7, 0.05, c => Art.leaf(c, 0, 0, r * 0.6, r * 0.26, 0, '#a9e67a', '#3f8a2c')),
      round: pic(0.88, -0.74, 1.16, c => {
        c.beginPath(); c.moveTo(0, 0.85 * r); c.quadraticCurveTo(0.05 * r, 1.05 * r, 0.16 * r, 1.08 * r);
        c.lineWidth = r * 0.07; c.strokeStyle = '#f2d3c6'; c.lineCap = 'round'; c.stroke();
        const g = c.createRadialGradient(-0.3 * r, -0.2 * r, r * 0.1, 0, 0.1 * r, r * 0.95);
        g.addColorStop(0, '#ff9ab0'); g.addColorStop(0.55, '#f2476c'); g.addColorStop(1, '#b51f48');
        ball(c, r); c.fillStyle = g; c.fill();
        c.save(); c.clip(); c.fillStyle = 'rgba(255,250,245,0.9)'; c.beginPath(); c.ellipse(0, 0.95 * r, 0.42 * r, 0.25 * r, 0, 0, TAU); c.fill(); c.restore();
        ball(c, r); Art.outline(c, r, '#8c1838');
        Art.shine(c, -0.38 * r, -0.22 * r, r * 0.12, r * 0.22, 0.55, 0.6);
      }),
    });
  }
  function ball(c, r) { c.beginPath(); c.ellipse(0, 0.12 * r, 0.8 * r, 0.76 * r, 0, 0, TAU); }
  // lean: how far the leaves fold out, long: their length (one number, or one each), red: a flush, 0..1
  function body(c, r, lean = UP, long = 1, red = 0) {
    if (life()) return lifeBody(c, r, lean, long, red);
    const P = parts(r), put = q => c.drawImage(q.im, q.x, q.y, q.w, q.h);
    [-1, 1].forEach((s, i) => { c.save(); c.translate(s * 0.12 * r, -0.5 * r); c.rotate(s * lean); c.scale(1, long.length ? long[i] : long); put(P.leaf); c.restore(); });
    put(P.round);
    if (red > 0) { ball(c, r); c.fillStyle = `rgba(225,20,40,${0.3 * red})`; c.fill(); }
  }
  // an act's body: at(f) gives [lean, long, red], eased in and out with the act
  const leaves = at => (c, r, f) => { const [l, n = 1, red = 0] = at(f); body(c, r, mix(UP, l, f.w), mix(1, n, f.w), red * f.w); };
  // the kit's arm with a bigger mitten, because a radish's fists have to be seen on a phone
  function arm(c, r, x0, y0, x1, y1, bend) {
    Kit.arm(c, r, x0, y0, x1, y1, skin(), bend);
    if (life()) return Kit.mitt(c, x1 * r, y1 * r, 0.215 * r, skin());
    c.fillStyle = COL; c.lineWidth = 0.06 * r; c.beginPath(); c.arc(x1 * r, y1 * r, 0.19 * r, 0, TAU); c.fill(); c.stroke();
  }
  // an arm that grows out of its side with the act, so it never pops in
  const reach = (c, r, f, s, x, y, bend = 0) => { const g = clamp(f.w * 1.3); if (g < 0.2) return; arm(c, r * g, s * 0.6 / g, 0.35 / g, mix(s * 0.55, x, f.w) / g, mix(0.3, y, f.w) / g, bend); };
  const feet = (c, r, f, ph, stride = 0.1) => { c.save(); c.translate(0, -0.4 * r * (1 - f.w)); Kit.legs(c, r, ph, skin(), { stride }); c.restore(); };
  // a puff of steam with a faint edge, so it shows on pale wood
  function puff(c, x, y, s, a) {
    if (life()) { a = clamp(a); Kit.puff(c, x, y, s * 1.15, a); return; }
    const o = c.globalAlpha; c.globalAlpha = o * clamp(a); c.beginPath();
    [[-0.55, 0.1, 0.55], [0.55, 0.12, 0.5], [0, -0.3, 0.65]].forEach(([dx, dy, q]) => { c.moveTo(x + (dx + q) * s, y + dy * s); c.arc(x + dx * s, y + dy * s, q * s, 0, TAU); });
    c.strokeStyle = 'rgba(120,80,50,0.5)'; c.lineWidth = s * 0.3; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.globalAlpha = o;
  }
  // one puff each side, by the leaves. q: 0..1 through its life
  function steam(c, r, q, size = 1, side = 0) {
    if (q <= 0 || q >= 1) return;
    const e = 1 - (1 - q) * (1 - q), z = (0.13 + 0.13 * e) * size * r;
    [-1, 1].forEach(s => { if (!side || side === s) {
      const a = q < 0.4 ? 1 : (1 - q) / 0.6;
      if (life()) [0.62, 0.3].forEach((b, i) => Kit.puff(c, s * (0.56 + 0.4 * e * b) * r, (-0.5 - 0.46 * e * b + 0.03 * Math.sin(q * 9 + i * 2)) * r, z * (0.5 + 0.55 * b), a * (0.5 + 0.4 * b)));
      puff(c, s * (life() ? 0.66 + 0.32 * e : 0.5 + 0.36 * e) * r, (-0.55 - 0.42 * e) * r, z, a);
    } });
  }
  // puffs again and again between two times
  function boil(c, r, a, every, life, from = 0, to = 1e9) {
    for (let n = Math.floor(a / every), i = 0; i * every < life && n >= 0; n--, i++) { const t0 = n * every; if (t0 >= from && t0 <= to) steam(c, r, (a - t0) / life); }
  }

  // ---------- faces ----------
  const brows = (c, k, d = 0, o) => Kit.brows(c, k, 0.18 + d, 0.35 + d, { weight: 1.4, ...o }); // always cross
  const wet = { size: 1.02, water: true };
  // tears standing in both eyes, ready to go
  function brim(c, k, f) {
    if (life()) return; // the lifelike eyes hold their own
    c.fillStyle = '#a8dcff'; [-1, 1].forEach(s => { c.beginPath(); c.ellipse((s * 0.25 + (f.lx || 0) * 0.05) * k, (0.05 + (f.ly || 0) * 0.05) * k, 0.14 * k, 0.105 * k, 0, 0, Math.PI); c.fill(); });
  }
  // flags the game sets on some of them
  function drips(c, k, f) {
    if (f.tear) { const q = (f.t * 0.5) % 1; Kit.drop(c, -0.4 * k, (0.08 + q * 0.28) * k, 0.055 * k, 1 - q * 0.6); }
    if (f.sweat) Kit.drop(c, 0.54 * k, -0.3 * k, 0.065 * k, 0.95);
  }
  const look = (f, o) => ({ lx: f.lx, ly: f.ly, blink: f.blink, dx: buzz(f, 0.012, 47) * (f.wob || 0), ...o });
  const growl = (c, k, f) => Kit.mouth(c, k * 1.25, 'teeth', { t: f.t, dy: -0.03 });
  const faces = {
    // glaring, but the eyes are brimming and the lip won't keep still
    scared(c, k, f) { Kit.blush(c, k, 3); Kit.eyes(c, k, look(f, wet)); if (!(f.blink > 0.3)) brim(c, k, f); life() ? Kit.brows(c, k, 0.245 + buzz(f, 0.006, 30), 0.33, { weight: 1.3, arch: 0.03 }) : brows(c, k); Kit.mouth(c, k, 'wavy', { t: f.t, open: 1.3, dy: 0.03 }); drips(c, k, f); },
    // growling under its breath
    chatter(c, k, f) { Kit.blush(c, k, 3, 1.2); Kit.eyes(c, k, look(f, wet)); brows(c, k, -0.03 + buzz(f, 0.01)); growl(c, k, f); drips(c, k, f); },
    shock(c, k, f) { Kit.blush(c, k, 3); Kit.wide(c, k, { lx: f.lx, ly: f.ly, size: 1.15 }); brows(c, k, 0.06); Kit.mouth(c, k, 'o', { open: 1.2, w: 1.3 }); },
    squeeze(c, k, f) { Kit.blush(c, k, 3, 1.2); Kit.shut(c, k, 'tight'); brows(c, k, -0.03); Kit.mouth(c, k, 'teeth', { t: f.t, open: 0 }); },
    // holding it all in
    freeze(c, k, f) { Kit.blush(c, k, 3, 1.5); Kit.wide(c, k, { size: 1.1, ly: -0.5 }); brows(c, k, 0.02); Kit.mouth(c, k, 'flat', { w: 0.8 }); },
    phew(c, k) { Kit.blush(c, k, 3, 1.2); Kit.shut(c, k, 'rest'); brows(c, k, -0.02); Kit.mouth(c, k, 'o', { open: 0.7, w: 0.8 }); },
    // delighted, and cross about it
    hope(c, k, f) { Kit.blush(c, k, 3, 1.3); Kit.eyes(c, k, look(f, { size: 1.12, star: true })); brows(c, k, 0.08); Kit.mouth(c, k, 'grin', { open: 0.7, dy: 0.02 }); },
    happy(c, k) { Kit.blush(c, k, 3, 1.4); Kit.shut(c, k, 'happy'); brows(c, k, 0.03); Kit.mouth(c, k, 'grin', { w: 1.2 }); },
    // still frowning in its sleep
    sleep(c, k) { Kit.blush(c, k, 3); Kit.shut(c, k, 'rest'); brows(c, k, -0.04); Kit.mouth(c, k, 'pout'); },
  };
  // a mouth wide open and turned down at the corners
  function yell(c, k, o) {
    if (life()) {
      const h = 0.18 * k * Math.max(0.45, o);
      LifeKit.pic(c, 'yell', 0, 0.37 * k - h, 0.25 * k, h, q => {
        const { blob } = LifeKit, p = () => { q.beginPath(); q.moveTo(-0.8, 0.74); q.bezierCurveTo(-0.84, -0.3, -0.5, -0.84, 0, -0.84); q.bezierCurveTo(0.5, -0.84, 0.84, -0.3, 0.8, 0.74); q.quadraticCurveTo(0.4, 0.5, 0, 0.5); q.quadraticCurveTo(-0.4, 0.5, -0.8, 0.74); q.closePath(); };
        q.lineJoin = 'round'; p(); q.lineWidth = 0.26; q.strokeStyle = '#9c1a3c'; q.stroke(); q.lineWidth = 0.12; q.strokeStyle = '#2b120b'; q.stroke();
        const g = q.createLinearGradient(0, -0.8, 0, 0.7); g.addColorStop(0, '#2a0509'); g.addColorStop(1, '#7d1a24'); q.fillStyle = g; q.fill(); q.save(); q.clip();
        blob(q, 0, 0.55, 0.5, 0.42, '#e2606f'); blob(q, -0.14, 0.38, 0.2, 0.12, 'rgba(255,190,190,0.6)'); blob(q, 0, -0.9, 0.5, 0.36, '#fff3e4'); q.restore();
      }); return;
    }
    c.fillStyle = Kit.INK; c.beginPath(); c.moveTo(-0.19 * k, 0.36 * k); c.quadraticCurveTo(-0.17 * k, (0.36 - 0.3 * o) * k, 0, (0.36 - 0.3 * o) * k); c.quadraticCurveTo(0.17 * k, (0.36 - 0.3 * o) * k, 0.19 * k, 0.36 * k); c.quadraticCurveTo(0, 0.31 * k, -0.19 * k, 0.36 * k); c.fill();
    c.fillStyle = '#ff7f8f'; c.beginPath(); c.ellipse(0, 0.29 * k, 0.09 * k, 0.045 * k * o, 0, 0, TAU); c.fill();
  }
  // shouting, without a sound
  const rant = (c, k, f, o = 1) => { Kit.blush(c, k, 3, 1.3); Kit.shut(c, k, 'tight'); brows(c, k, -0.03); yell(c, k, (1 + buzz(f, 0.2, 22)) * o); };

  // ---------- nervous habits ----------
  // stamp, stamp, stamp, with steam at every one
  const BEAT = 0.32;
  const stamp = {
    dur: 2.3,
    pose(f) { const on = hump(f.q, 0.12, 0.8), b = Math.PI * f.a / BEAT; return { y: -0.22 - 0.08 * on * Math.abs(Math.sin(b)), rot: 0.13 * on * Math.cos(b), sy: 1 - 0.07 * on * Math.abs(Math.cos(b)) }; },
    face(c, k, f) { if (f.q > 0.82) return faces.chatter(c, k, f); rant(c, k, f, 0.7); },
    back(c, r, f) { feet(c, r, f, f.q < 0.82 ? Math.PI * f.a / BEAT : Math.PI / 2); },
    body: leaves(f => [0.5 + buzz(f, 0.12, 20), 1.05, 0.6]),
    front(c, r, f) { boil(c, r, f.a, BEAT, 0.55, 0.2, 1.7); },
  };
  // shakes a fist at the chef, then remembers it has to be quiet
  const fist = {
    dur: 2.6,
    pose(f) { const on = hump(part(f.q, 0, 0.56), 0.2, 0.85), oh = hump(part(f.q, 0.54, 1), 0.15, 0.85); return { y: -0.1 * on + 0.03 * oh, rot: 0.1 * on, sx: 1 + 0.06 * oh, sy: 1 + 0.06 * on - 0.09 * oh }; },
    face(c, k, f) {
      if (f.q < 0.52) return rant(c, k, f);
      Kit.blush(c, k, 3, 1.3); Kit.wide(c, k, { size: 1.15, lx: f.q < 0.76 ? 0.8 : -0.8, ly: -0.4 }); brows(c, k, 0.07);
    },
    body: leaves(f => [mix(0.2, 1.2, smooth(part(f.q, 0.5, 0.58))), 1.05, f.q < 0.52 ? 0.5 : 0]),
    back(c, r, f) { const sh = Math.sin(f.a * 24), q = smooth(part(f.q, 0.49, 0.55)); if (q < 1) reach(c, r, f, 1, mix(0.98 + 0.05 * sh, 0.5, q), mix(-0.6 + 0.16 * sh, 0.2, q), 0.25); },
    front(c, r, f) { // both hands clapped over its mouth
      const q = smooth(part(f.q, 0.52, 0.58)); if (q * f.w < 0.2) return;
      const g = q * f.w, n = life() ? [0.62, 0.42, 0.15, 0.4, -0.3] : [0.28, 0.7, 0.14, 0.42, 0]; [1, -1].forEach(s => arm(c, r * g, s * n[0] / g, n[1] / g, s * mix(n[0], n[2], q) / g, mix(n[1], n[3], q) / g, s * n[4]));
    },
  };
  // holds its breath until it pops
  const POP = 0.66;
  const breath = {
    dur: 2.6,
    pose(f) { const up = smooth(part(f.q, 0.04, 0.5)), off = part(f.q, POP, 1), big = f.q < POP ? up : 0, bob = f.q < POP ? 0 : Math.cos(off * 14) * (1 - off) * (1 - off); return { x: big * buzz(f, 0.025), sx: 1 + 0.3 * big + 0.14 * bob, sy: 1 + 0.16 * big - 0.2 * bob }; },
    face(c, k, f) {
      if (f.q > POP) { Kit.blush(c, k, 3, 1.3); Kit.wide(c, k, { size: 1.1, pupil: 0.8 }); brows(c, k, 0.06); Kit.mouth(c, k, 'o', { open: 0.8 }); return; }
      const up = smooth(part(f.q, 0.04, 0.5)); Kit.blush(c, k, 3, 1 + 0.9 * up); Kit.shut(c, k, 'tight'); brows(c, k, -0.03); Kit.mouth(c, k, 'pout', { w: 0.8 });
    },
    body: leaves(f => (f.q < POP ? [mix(UP, 1.15, smooth(part(f.q, 0.04, 0.5))), 1, part(f.q, 0.1, 0.5)] : [0.15, 1.1, 0])),
    front(c, r, f) { const a = f.a - POP * 2.6; steam(c, r, a / 0.7, 1.25); steam(c, r, (a - 0.12) / 0.6, 0.9); },
  };

  // ---------- reactions ----------
  // squares up to the knife, fists and teeth, while backing away from it
  const knife = {
    dur: 1.7,
    pose(f) { const go = hump(f.q, 0.35, 0.8), d = clamp(f.lx * 4, -1, 1); return { x: -d * 0.24 * go + buzz(f, 0.015), y: -0.16 - 0.05 * Math.abs(Math.sin(f.a * 13)), rot: -d * 0.13 * go }; },
    face(c, k, f) { Kit.blush(c, k, 3, 1.2); Kit.eyes(c, k, look(f, { ...wet, blink: 0 })); brows(c, k, -0.02); growl(c, k, f); },
    back(c, r, f) { feet(c, r, f, f.a * 13, 0.2); },
    body: leaves(() => [1.15, 1, 0.3]),
    front(c, r, f) { const j = Math.sin(f.a * 13) * 0.07; reach(c, r, f, -1, -0.78, 0.4 + j, 0.3); reach(c, r, f, 1, 0.78, 0.4 - j, -0.3); },
  };
  // picked up: put me DOWN
  const picked = {
    dur: 0.3,
    pose(f) { return { y: -0.2 * smooth(f.q), rot: buzz(f, 0.1, 17) }; },
    face(c, k, f) { rant(c, k, f); },
    back(c, r, f) { feet(c, r, f, f.a * 20, 0.4); [-1, 1].forEach(s => reach(c, r, f, s, s * 0.99, -0.15 + 0.32 * Math.sin(f.a * 20 + s), s * 0.15)); },
    body: leaves(f => [0.3 + buzz(f, 0.15, 17), 1.05, 0.5]),
    front(c, r, f) { boil(c, r, f.a, 0.5, 0.6, 0.1); },
  };
  // a neighbour vanished: jumps out of its skin, leaves on end
  const bumped = {
    dur: 0.22,
    pose(f) { const q = smooth(f.q); return { x: buzz(f, 0.02), y: -0.14 * q, sx: 1 - 0.1 * q, sy: 1 + 0.1 * q }; },
    mood: 'shock',
    body: leaves(() => [0.12, 1.05]),
    front(c, r, f) { steam(c, r, f.a / 0.5, 1.1); },
  };
  // chef's awake: sits on its temper, holding its own lid on. A little always leaks out.
  const hush = {
    dur: 0.35,
    pose(f) { const q = smooth(f.q); return { x: buzz(f, 0.008, 40), sx: 1 + 0.06 * q, sy: 1 - 0.1 * q }; },
    face(c, k, f) {
      const leak = (f.a % 1.8) / 1.8, s = Math.floor(f.a / 1.8) % 2 ? 1 : -1, up = f.a > 1.8 && leak < 0.4;
      Kit.blush(c, k, 3, 1.7); Kit.wide(c, k, { size: 1.12, lx: up ? s * 0.7 : 0, ly: up ? -0.9 : 0 }); brows(c, k, 0.03); Kit.mouth(c, k, 'flat', { w: 0.75 });
    },
    body: leaves(() => [1.25, 0.95, 0.4]),
    front(c, r, f) {
      [-1, 1].forEach(s => reach(c, r, f, s, s * (0.4 + 0.45 * Math.sin(Math.PI * f.w)), -0.62, s * 0.75));
      if (f.a > 1.8) steam(c, r, (f.a % 1.8) / 1.0, 0.7, Math.floor(f.a / 1.8) % 2 ? 1 : -1);
    },
  };
  // asleep again: lets it all out
  const phew = {
    dur: 0.85,
    pose(f) { const q = hump(f.q, 0.3, 0.6); return { sx: 1 + 0.1 * q, sy: 1 - 0.14 * q }; },
    mood: 'phew',
    body: leaves(f => [mix(1.2, UP, smooth(f.q)), 1]),
    front(c, r, f) { steam(c, r, f.a / 0.7, 1.05); steam(c, r, (f.a - 0.2) / 0.65, 0.85); },
  };
  // come on, come ON: both fists pumping
  const hope = {
    dur: 0.3,
    pose(f) { return { y: -0.06 - 0.06 * Math.sin(f.a * 12), rot: 0.05 * Math.sin(f.a * 6) }; },
    mood: 'hope',
    body: leaves(f => [0.3 + 0.12 * Math.sin(f.a * 12), 1.05]),
    back(c, r, f) { const p = Math.sin(f.a * 12) * 0.16; [-1, 1].forEach(s => reach(c, r, f, s, s * 0.98, -0.25 + p, s * 0.35)); },
  };

  // ---------- escape: a spinning top, on its root, under its own steam ----------
  const WIND = 0.5;
  // how far round it has turned: twists back, then lets go
  const turn = f => (f.fly ? smooth(f.q) * TAU * 2 : f.tt < WIND ? -1.1 * smooth(f.tt / 0.4) : -1.1 + TAU * (3.4 * (f.tt - WIND) - 0.35 * (1 - Math.exp(-6 * (f.tt - WIND)))));
  const speed = f => (f.fly ? Math.sin(f.q * Math.PI) : smooth((f.tt - WIND) / 0.25));
  const escape = {
    dur: 2.1,
    run(f) {
      const w = hump(part(f.tt, 0, WIND + 0.1), 0.6, 0.85), p = Math.max(0, f.tt - WIND);
      return { x: -0.18 * w + 4.2 * p * p * (p < 0.6 ? p / 0.6 : 1), y: -0.05 - 0.12 * Math.abs(Math.sin(p * 9)), rot: -0.12 * w + speed(f) * (0.16 + 0.12 * Math.sin(p * 11)), sx: 1 + 0.14 * w, sy: 1 - 0.2 * w, shadow: true };
    },
    fly(f) { return { rot: 0.35 * Math.sin(f.q * TAU), sx: 1, sy: 1 + 0.08 * Math.sin(f.q * Math.PI) }; },
    trail: { kind: 'dust', every: 0.05, x: -0.3, y: 0.9, col: '#fff7ee' },
    face(c, k, f) { // slides round the body as it turns
      const t = turn(f), a = t - 0.45 * Math.sin(t) * speed(f), s = Math.sin(a), n = Math.cos(a); if (n < (life() ? 0.22 : 0.12)) return; // it lingers at the front, so we can see who it is
      c.translate(s * (life() ? 0.42 : 0.5) * k, 0); c.scale(n, 1); faces.happy(c, k, f);
    },
    back(c, r, f) { // steam: out behind on the board, underneath in the air
      const v = speed(f); if (v < 0.05) return;
      for (let i = 0; i < 4; i++) { const q = (f.a * 2.6 + i / 4) % 1, z = (0.16 + 0.22 * q) * r, a = 2 * (1 - q) * v; f.fly ? puff(c, Math.sin(i * 9) * 0.25 * q * r, (0.85 + 0.9 * q) * r, z, a) : puff(c, (-0.6 - 1.1 * q) * r, (0.75 - 0.5 * q) * r, z, a); }
      ring(c, r, f, Math.PI, v);
    },
    body(c, r, f) { // the leaves fly out flat and whirl round
      const v = speed(f), n = Math.cos(turn(f)); body(c, r, mix(UP, 1.2, v), [mix(1, 0.95 + 0.4 * n, v), mix(1, 0.95 - 0.4 * n, v)]);
    },
    front(c, r, f) { const v = speed(f); if (v > 0.05) ring(c, r, f, 0, v); },
  };
  // a white whirl round its middle: the far half goes behind, the near half in front
  function ring(c, r, f, from, v) {
    if (life()) {
      const o = c.globalAlpha; c.lineCap = 'round'; c.strokeStyle = '#fffaf0';
      for (const [a, b] of from ? [[3.24, 6.18]] : [[0.1, 3.04]]) for (const [w, q, d] of [[0.15, 0.13, 0], [0.09, 0.2, 0.2], [0.05, 0.35, 0.45], [0.025, 0.6, 0.8]]) { c.globalAlpha = o * v * q; c.lineWidth = w * r; c.beginPath(); c.ellipse(0, 0.58 * r, 0.98 * r, 0.24 * r, 0, a + d, b - d); c.stroke(); }
      c.globalAlpha = o; return;
    }
    c.strokeStyle = `rgba(255,255,255,${0.85 * v})`; c.lineWidth = 0.08 * r; c.lineCap = 'round';
    c.beginPath(); c.ellipse(0, 0.62 * r, 1.0 * r, 0.24 * r, 0, from + 0.1, from + (from ? 3.04 : 0.8)); c.stroke();
    if (!from) { c.beginPath(); c.ellipse(0, 0.62 * r, 1.0 * r, 0.24 * r, 0, 2.3, 3.04); c.stroke(); }
  }

  Cast.add(3, {
    fear: 'chatter',
    faces,
    idles: [stamp, fist, breath],
    on: { knife, picked, bumped, hush, phew, hope },
    escape,
    // sharp little barks, with a hiss of steam behind them
    voice: {
      eep: S => { S.tone(1318.5, 1046.5, 0.06, 'triangle', 0.06); S.tone(1568, 1174.7, 0.07, 'triangle', 0.05, 0.1); S.noise(0.1, 4200, 2600, 0.03, 0.17, 1); },
      yay: S => { S.tone(1046.5, 1174.7, 0.06, 'triangle', 0.06); S.tone(1318.5, 1318.5, 0.06, 'triangle', 0.06, 0.09); S.tone(1568, 1568, 0.12, 'triangle', 0.06, 0.18); S.noise(0.16, 2400, 4800, 0.03, 0.24, 1); },
    },
  });
})();
