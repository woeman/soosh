/* ===== Carrot: the would-be hero. Volunteers first, thinks second. The face says brave; the leaves tell the truth. ===== */
(() => {
  const K = Cast.Kit, { TAU, INK, clamp, smooth, part, hump } = K;
  const T = 1, real = () => Produce.on, skin = () => (real() ? '#f5892b' : '#ffb060');
  const mid = () => (real() ? 0.11 : 0); // the lifelike carrot's trunk stands a little to the right
  const mix = (a, b, q) => a + (b - a) * q;
  const wave = (f, speed) => Math.sin(f.t * speed + f.seed);
  // a value that eases through a list of moments: [time, value, time, value, ...]
  const key = (q, m) => { let i = 0; while (i < m.length - 2 && q >= m[i + 2]) i += 2; return i >= m.length - 2 || q <= m[0] ? m[i + 1] : mix(m[i + 1], m[i + 3], smooth(part(q, m[i], m[i + 2]))); };

  // ---------- parts ----------
  // The usual body in loose pieces, so the leaves can move: the trunk without its leaves, a side leaf and the middle leaf.
  // Each is painted once per size and reused, the way art.js does it, so waving them about costs next to nothing.
  const cache = new Map(), PX = 2;
  function pieces(r) {
    const size = Math.round(r * 2) / 2; let p = cache.get(size); if (p) return p;
    // a picture covering x0..x0+w, y0..y0+h in units of r
    const pic = (x0, y0, w, h, draw) => {
      const el = document.createElement('canvas'), x = el.getContext('2d'); el.width = Math.ceil(w * size * PX); el.height = Math.ceil(h * size * PX);
      x.scale(PX, PX); x.translate(-x0 * size, -y0 * size); draw(x, size);
      return { x0, y0, w: el.width / PX / size, h: el.height / PX / size, el };
    };
    const leaf = (len, wid, light, dark) => pic(-0.2, -0.75, 0.4, 0.82, (x, z) => Art.leaf(x, 0, 0, len * z, wid * z, 0, light, dark));
    p = [pic(-0.8, -0.7, 1.6, 1.75, (x, z) => Art.BODY[T](x, z)), leaf(0.55, 0.2, '#9be36b', '#3f8f2f'), leaf(0.68, 0.22, '#b4f080', '#47a334')];
    if (cache.size > 8) cache.clear();
    cache.set(size, p); return p;
  }
  // The lifelike body cut along the gaps in the picture: the trunk, the left and right half of the leaves (they run on a little way under the crown), and the middle leaves again, to stand behind when the halves part.
  const CROWN = [[95, 92], [102, 86], [110, 83], [120, 81.5], [151, 81.5], [152, 76], [163, 76], [165, 83]], live = new Map();
  const CUT = [
    [[0, 92], ...CROWN, [256, 83], [256, 256], [0, 256]],
    [[0, 0], [138, 0], [140, 28], [140, 60], [139, 87], [116, 87], [110, 83], [102, 86], [95, 92], [0, 92]],
    [[137, 0], [138, 28], [138.5, 60], [136, 87], [151, 87], [152, 76], [256, 76], [256, 0]],
    [[121, 87], [118, 52], [104, 34], [96, 26], [98, 0], [159, 0], [159, 24], [157, 45], [152, 60], [150, 87]],
  ];
  function cuts(r) {
    const size = Math.round(r * 2) / 2; let p = live.get(size); if (p) return p;
    p = CUT.map(line => {
      const el = document.createElement('canvas'), x = el.getContext('2d'); el.width = Math.ceil(3.2 * size * PX); el.height = Math.ceil(3 * size * PX);
      x.scale(PX, PX); x.translate(1.6 * size, 1.8 * size); x.beginPath(); line.forEach(([u, v]) => { const [a, b] = Produce.spot(T, u, v); x.lineTo(a * size, b * size); }); x.clip();
      Produce.body(x, T, size, PX); return { el, w: el.width / PX / size, h: el.height / PX / size };
    });
    if (live.size > 8) live.clear();
    live.set(size, p); return p;
  }
  function lifelike(c, r, f, lean, spread, len, shake) {
    const p = cuts(r), w = grown(f), [x, y] = Produce.spot(T, 137, 82), put = q => c.drawImage(q.el, -1.6 * r, -1.8 * r, q.w * r, q.h * r);
    [0, -1, 1].forEach(s => {
      c.save(); c.translate(x * r, y * r); c.rotate(w * (lean * 0.75 + s * (spread - 1) * 0.3 + Math.sin(f.t * 55 + s * 2) * 0.13 * shake)); c.scale(s ? 1 : 0.94, mix(1, len, w) * (s ? 1 : 0.94)); c.translate(-x * r, -y * r); put(p[s ? (s + 3) / 2 : 3]); c.restore();
    });
    put(p[0]);
  }
  // lean: all leaves to one side. spread: 1 is normal, 2 is flopped open. len: length. shake: tremble
  function body(c, r, f, lean = 0, spread = 1, len = 1, shake = 0) {
    if (real()) return lifelike(c, r, f, lean, spread, len, shake);
    const p = pieces(r), put = (q, sy) => c.drawImage(q.el, q.x0 * r, q.y0 * r * sy, q.w * r, q.h * r * sy);
    [-1, 1, 0].forEach(s => { c.save(); c.translate(s * 0.13 * r, (s ? -0.55 : -0.58) * r); c.rotate(s * 0.45 * spread + lean + Math.sin(f.t * 55 + s * 2) * 0.24 * shake); put(p[s ? 1 : 2], len); c.restore(); });
    put(p[0], 1);
  }
  // limbs grow out of the body as an act fades in, or in the first moments of the escape
  const grown = f => (f.tt == null ? f.w : smooth(f.tt * 8));
  // an arm on side s (-1 or 1); x is measured outwards, elbow > 0 bends it out when the hand is below the shoulder, < 0 when above
  function arm(c, r, f, s, x, y, elbow = 0) {
    const w = grown(f), a = c.globalAlpha;
    const m = mid(), y0 = m ? 0.06 : -0.08;
    c.globalAlpha = a * clamp(w * 3); K.arm(c, r, m + s * 0.56, y0, m + s * mix(0.7, x, w), mix(y0, y, w), skin(), -s * elbow * w); c.globalAlpha = a;
  }
  // the same arm without its mitten, for when the hand is a special one
  function stick(c, r, f, s, x, y, elbow = 0) {
    if (real()) return arm(c, r, f, s, x, y, elbow);
    const w = grown(f), a = c.globalAlpha, x0 = s * 0.58, y0 = -0.08, x1 = s * mix(0.5, x, w), y1 = mix(y0, y, w), b = -s * elbow * w;
    c.globalAlpha = a * clamp(w * 3); c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 0.13 * r;
    c.beginPath(); c.moveTo(x0 * r, y0 * r); c.quadraticCurveTo(((x0 + x1) / 2 - (y1 - y0) * b) * r, ((y0 + y1) / 2 + (x1 - x0) * b) * r, x1 * r, y1 * r); c.stroke(); c.globalAlpha = a;
  }
  const hip = (c, r, f, s) => arm(c, r, f, s, 0.5, 0.36, 1.5);
  // a hand of any shape: a big fist, or a flat hand for saluting and shading the eyes
  function hand(c, r, f, x, y, a = 0.19, b = a, rot = 0) {
    const w = grown(f);
    if (real()) {
      c.save(); c.globalAlpha *= clamp(w * 3); c.translate((mid() + mix(Math.sign(x) * 0.7, x, w)) * r, mix(0.06, y, w) * r); c.rotate(rot); c.scale(1, b / a); K.mitt(c, 0, 0, a * 1.12 * r, skin()); c.restore(); return;
    }
    c.save(); c.globalAlpha *= clamp(w * 3); c.fillStyle = skin(); c.strokeStyle = INK; c.lineWidth = 0.055 * r;
    c.beginPath(); c.ellipse(mix(Math.sign(x) * 0.5, x, w) * r, mix(-0.08, y, w) * r, a * r, b * r, rot, 0, TAU); c.fill(); c.stroke(); c.restore();
  }
  // a hand held over one eye, fingers up
  function cover(c, r, f, s, x, y, q) {
    hand(c, r, f, s * x, y, mix(real() ? 0.16 : 0.12, 0.2, q), mix(real() ? 0.16 : 0.12, 0.27, q), -s * 0.3 * q);
    c.save(); c.globalAlpha *= part(q, 0.6, 1) * f.w; c.translate((mid() + s * x) * r, y * r); c.rotate(-s * 0.3); c.lineCap = 'round'; c.strokeStyle = real() ? '#8a4210' : INK; c.lineWidth = (real() ? 0.032 : 0.045) * r;
    c.beginPath(); c.moveTo(-0.06 * r, -0.2 * r); c.lineTo(-0.06 * r, -0.05 * r); c.moveTo(0.07 * r, -0.2 * r); c.lineTo(0.07 * r, -0.05 * r); c.stroke(); c.restore();
  }
  function fist(c, r, f, s, x, y, elbow) { stick(c, r, f, s, x, y, elbow); hand(c, r, f, s * x, y); }
  // a cape cut from a sheet of nori, streaming away at an angle (0 is straight down, + is backwards)
  function cape(c, r, f, ang, len) {
    const fl = i => Math.sin(f.t * 17 - i * 1.7) * 0.09 * i * r;
    c.save(); c.translate(mid() * r, -0.42 * r); c.rotate(ang); const L = len * r;
    c.beginPath(); c.moveTo(-0.34 * r, 0); c.quadraticCurveTo(-0.5 * r + fl(1), L * 0.5, -0.56 * r + fl(2), L);
    c.quadraticCurveTo(fl(1), L * 1.1, 0.5 * r + fl(2), L * 0.94); c.quadraticCurveTo(0.42 * r + fl(1), L * 0.5, 0.34 * r, 0); c.closePath();
    if (real()) {
      const g = c.createLinearGradient(-0.55 * r, 0, 0.5 * r, 0.25 * r); [[0, '#16291f'], [0.22, '#3f6650'], [0.42, '#1d3529'], [0.66, '#4a745b'], [0.84, '#20392c'], [1, '#12221a']].forEach(([q, k]) => g.addColorStop(q, k));
      c.fillStyle = g; c.fill(); c.lineJoin = 'round'; c.lineWidth = 0.03 * r; c.strokeStyle = '#0f1d15'; c.stroke(); c.restore(); return;
    }
    c.fillStyle = '#2c4a3a'; c.fill(); c.lineJoin = 'round'; c.lineWidth = 0.06 * r; c.strokeStyle = '#14271d'; c.stroke();
    c.strokeStyle = 'rgba(150,200,160,0.4)'; c.lineWidth = 0.05 * r; c.beginPath(); c.moveTo(-0.1 * r, L * 0.3); c.quadraticCurveTo(-0.14 * r + fl(1), L * 0.6, -0.16 * r + fl(2), L * 0.88); c.stroke();
    c.restore();
  }

  // two steps of worn stone, standing on 0,0
  const plinth = (c, r) => LifeKit.pic(c, 'plinth', 0, -0.25 * r, 0.7 * r, 0.27 * r, q => [[0.68, -0.92, 0.98], [0.96, -0.04, 0.96]].forEach(([x, y, h]) => {
    const g = q.createLinearGradient(-x, 0, x, 0); [[0, '#a39a8d'], [0.3, '#e0d8ca'], [0.7, '#b9afa1'], [1, '#756b60']].forEach(([p, k]) => g.addColorStop(p, k));
    Art.rr(q, -x, y, 2 * x, h, 0.1); q.fillStyle = g; q.fill(); q.lineWidth = 0.05; q.strokeStyle = '#5a5047'; q.stroke();
    q.fillStyle = 'rgba(255,252,242,0.6)'; q.fillRect(-x + 0.08, y + 0.07, 2 * x - 0.16, 0.14); q.fillStyle = 'rgba(60,45,35,0.25)'; q.fillRect(-x + 0.05, y + h - 0.26, 2 * x - 0.1, 0.22);
    [[-0.5, 0.45], [0.2, 0.55], [0.6, 0.4], [-0.15, 0.36]].forEach(([u, v]) => LifeKit.blob(q, u * x, y + v * h, 0.03, 0.05, 'rgba(80,65,55,0.4)'));
  }));

  // ---------- faces ----------
  const heavy = { weight: 1.35 }; // a hero needs proper eyebrows
  const sweat = (c, k, f, x = 0.52) => K.drop(c, x * k, (-0.3 + ((f.t * 0.45) % 1) * 0.28) * k, 0.07 * k, 0.95);
  const faces = {
    // at rest: one brow being brave, the other giving the game away
    scared(c, k, f) {
      const j = f.wob * Math.sin(f.t * 47) * 0.2;
      K.blush(c, k, T); K.eyes(c, k, { lx: (f.lx || 0) + j, ly: f.ly, blink: f.blink, water: true });
      K.brows(c, k, 0.255, 0.285, { side: -1, ...heavy }); K.brows(c, k, 0.38, 0.25, { side: 1, ...heavy });
      K.mouth(c, k, 'wavy', { t: f.t, w: 1.15, open: 1.4 });
      if (f.tear) K.drop(c, -0.4 * k, (0.08 + ((f.t * 0.5) % 1) * 0.26) * k, 0.05 * k, 1 - ((f.t * 0.5) % 1) * 0.6);
      if (f.sweat) K.drop(c, 0.52 * k, -0.32 * k, 0.065 * k, 0.95);
    },
    // the fear that shows now and then: a fixed grin while the eyes look for a way out
    brave(c, k, f) {
      K.blush(c, k, T); K.wide(c, k, { lx: clamp(Math.sin(f.t * 2.2) * 3, -1, 1) * 0.8, pupil: 1.25 });
      K.brows(c, k, 0.24, 0.33, heavy); K.mouth(c, k, 'teeth', { t: f.t, w: 1.15 }); sweat(c, k, f);
    },
    shock(c, k, f) { K.blush(c, k, T); K.wide(c, k, { size: 1.12, lx: (f.lx || 0) * 0.4, ly: (f.ly || 0) * 0.4 }); K.brows(c, k, 0.33, 0.3, { arch: 0.05, ...heavy }); K.mouth(c, k, 'o', { open: 1.2, w: 1.15 }); },
    squeeze(c, k, f) { K.blush(c, k, T); K.shut(c, k, 'tight'); K.brows(c, k, 0.16, 0.27, heavy); K.mouth(c, k, 'teeth', { t: f.t }); },
    freeze(c, k, f) { K.blush(c, k, T); K.wide(c, k, { size: 1.08, lx: key((f.t * 0.3) % 1, [0, -0.8, 0.4, -0.8, 0.5, 0.8, 0.9, 0.8, 1, -0.8]), pupil: 1.1 }); K.brows(c, k, 0.27, 0.32, heavy); K.mouth(c, k, 'flat', { w: 1.1 }); sweat(c, k, f, -0.52); },
    phew(c, k, f) {
      const p = (f.t * 1.3) % 1;
      K.blush(c, k, T, 1.15); K.shut(c, k, 'rest'); K.brows(c, k, 0.33, 0.24, heavy); K.mouth(c, k, 'o', { open: 0.55, w: 0.8 });
      K.puff(c, (0.22 + p * 0.2) * k, 0.33 * k, (0.05 + p * 0.06) * k, 1 - p);
    },
    hope(c, k, f) { K.blush(c, k, T, 1.15); K.eyes(c, k, { lx: f.lx, ly: f.ly, blink: f.blink, star: true, size: 1.05 }); K.brows(c, k, 0.32, 0.3, { arch: 0.05, ...heavy }); K.mouth(c, k, 'grin', { open: 0.75 }); },
    happy(c, k) { K.blush(c, k, T, 1.25); K.shut(c, k, 'happy'); K.brows(c, k, 0.27, 0.27, { arch: 0.06, ...heavy }); K.mouth(c, k, 'grin', { w: 1.1 }); },
    // still on guard, officially
    sleep(c, k) { K.blush(c, k, T); K.shut(c, k, 'rest'); K.brows(c, k, 0.22, 0.27, heavy); K.mouth(c, k, 'smirk', { w: 0.9 }); },
  };
  const proud = (c, k) => { K.blush(c, k, T, 1.15); K.shut(c, k, 'rest'); K.brows(c, k, 0.27, 0.26, { arch: 0.06, ...heavy }); K.mouth(c, k, 'smile', { w: 1.3 }); };

  // ---------- nervous habits ----------
  // chest out, fists on hips, magnificent... until the leaves start to tremble and have to be held still
  const GRAB = [0.66, 0, 0.74, 1];
  const heroPose = {
    dur: 2.7,
    pose: f => ({ sy: key(f.q, [0, 1, 0.08, 0.88, 0.18, 1.07, 0.24, 1.04, 0.66, 1.04, 0.74, 0.95, 1, 1]), sx: key(f.q, [0, 1, 0.08, 1.08, 0.18, 1.06, 0.66, 1.08, 0.74, 1.03, 1, 1]) }),
    body: (c, r, f) => body(c, r, f, 0, key(f.q, [0.36, 1, 0.44, 1.35, 0.66, 1.35, 0.74, 0.5]), key(f.q, [0.66, 1, 0.74, 0.85]), key(f.q, [0.36, 0, 0.44, 1.4, 0.7, 1.4, 0.76, 0.2])),
    face(c, k, f) {
      if (f.q < 0.42) return proud(c, k);
      if (f.q < 0.68) { K.blush(c, k, T); K.wide(c, k, { ly: -1, pupil: 1.2, size: 1.08 }); K.brows(c, k, 0.33, 0.27, heavy); return K.mouth(c, k, 'wavy', { t: f.t }); }
      return faces.brave(c, k, f);
    },
    front(c, r, f) { const g = key(f.q, GRAB); [-1, 1].forEach(s => arm(c, r, f, s, mix(0.5, 0.17, g), mix(0.36, real() ? -0.96 : -0.88, g), mix(1.5, -1.1, g))); },
  };

  // left, right, and a mighty swing that nearly takes the hero off their feet
  const LEAD = [0.08, 0, 0.13, 1, 0.19, 0, 0.3, 0, 0.38, -1, 0.46, 1], REAR = [0.19, 0, 0.24, 1, 0.3, 0];
  const boxer = {
    dur: 2.6,
    pose: f => ({ x: key(f.q, [0, 0, 0.13, 0.08, 0.2, 0, 0.24, -0.04, 0.38, -0.05, 0.5, -0.28, 0.82, -0.2, 0.92, 0]), rot: key(f.q, [0.3, 0, 0.38, -0.16, 0.5, 0.42, 0.6, 0.3, 0.68, 0.4, 0.76, 0.28, 0.88, -0.07, 0.96, 0]), sy: key(f.q, [0, 1, 0.08, 0.95, 0.38, 0.93, 0.48, 1.03, 0.6, 1]) }),
    body: (c, r, f) => body(c, r, f, key(f.q, [0.3, 0, 0.38, 0.3, 0.48, -0.6, 0.6, 0.2, 0.8, 0.1, 1, 0]), 1, 1, f.q > 0.5 && f.q < 0.86 ? 0.6 : 0),
    face(c, k, f) {
      if (f.q > 0.5 && f.q < 0.88) return faces.shock(c, k, f);
      if (f.q >= 0.88) return faces.brave(c, k, f);
      K.blush(c, k, T); K.eyes(c, k, { lx: f.q > 0.19 && f.q < 0.28 ? -1 : 1, lid: 0.2, slant: 0.4 }); K.brows(c, k, 0.16, 0.31, heavy); K.mouth(c, k, 'smirk', { w: 1.2 });
    },
    front(c, r, f) {
      const wob = smooth(part(f.q, 0.5, 0.56)) * (1 - smooth(part(f.q, 0.84, 0.92))), a = f.a * 15;
      const l = key(f.q, LEAD), b = key(f.q, REAR), out = Math.max(0, l), back = Math.max(0, -l);
      fist(c, r, f, 1, mix(0.6 - back * 0.25 + out * 0.36, 0.78, wob) + Math.cos(a) * 0.08 * wob, mix((real() ? 0.27 : 0.18) + back * 0.1 - out * 0.32, -0.15, wob) + Math.sin(a) * 0.4 * wob, 0.8 * (1 - out) * (1 - wob));
      fist(c, r, f, -1, mix(0.6 + b * 0.36, 0.72, wob) + Math.cos(a) * 0.08 * wob, mix((real() ? 0.27 : 0.18) - b * 0.32, -0.15, wob) - Math.sin(a) * 0.4 * wob, 0.8 * (1 - b) * (1 - wob));
    },
  };

  // a brave lookout, hand shading the eyes. Then something moves out there, and both hands end up over them
  const SLIDE = [0.6, 0, 0.68, 1];
  const lookout = {
    dur: 2.7,
    pose: f => ({ x: key(f.q, [0.08, 0, 0.18, -0.12, 0.34, -0.12, 0.44, 0.05, 0.58, 0.05, 0.68, 0]), rot: key(f.q, [0.08, 0, 0.18, -0.15, 0.34, -0.15, 0.44, 0.13, 0.58, 0.13, 0.68, 0]), sy: key(f.q, [0.56, 1, 0.61, 1.07, 0.7, 0.9, 0.9, 0.92, 1, 1]) }),
    body: (c, r, f) => body(c, r, f, 0, key(f.q, [0.56, 1, 0.61, 0.4, 0.7, 1.7, 0.9, 1.6, 1, 1]), 1, key(f.q, [0.56, 0, 0.62, 1, 0.9, 0.8, 1, 0])),
    face(c, k, f) {
      const seen = f.q > 0.57;
      K.blush(c, k, T);
      K.wide(c, k, { lx: seen ? 0.9 : key(f.q, [0.08, 0, 0.18, -1, 0.34, -1, 0.44, 1]), ly: seen ? (real() ? -0.35 : 0.2) : 0, pupil: seen ? 0.9 : 1.4, size: seen ? 1.15 : 1 });
      if (seen) K.mouth(c, k, 'wavy', { t: f.t, open: 1.4 }); else K.mouth(c, k, 'flat', { w: 0.9 });
    },
    front(c, r, f) {
      const s = key(f.q, SLIDE), peek = key(f.q, [0.78, 0, 0.83, 1]) * (real() ? 0.4 : 0.3), y = mix(real() ? -0.56 : -0.52, -0.22, s) + peek, y2 = mix(0.36, -0.22, s);
      stick(c, r, f, -1, mix(0.5, 0.25, s), y2, mix(1.5, -1.4, s)); cover(c, r, f, -1, mix(0.5, 0.25, s), y2, s);
      stick(c, r, f, 1, mix(0.3, 0.26, s), y, mix(-2.1, -1.4, s)); if (s < 1) hand(c, r, f, mix(0.08, 0.25, s), y, mix(real() ? 0.34 : 0.4, 0.2, s), mix(real() ? 0.155 : 0.12, 0.27, s), -0.06 * (1 - s) - 0.3 * s); else cover(c, r, f, 1, 0.25, y, 1);
    },
  };

  // ---------- reactions ----------
  const on = {
    // the knife glints: arms flung wide to shield everyone, not looking
    knife: {
      dur: 1.9,
      pose: f => ({ sy: key(f.q, [0, 1, 0.1, 0.86, 0.2, 1.05, 0.85, 1.02, 1, 1]), sx: key(f.q, [0, 1, 0.1, 1.08, 0.2, 1]), x: wave(f, 50) * 0.018 }),
      body: (c, r, f) => body(c, r, f, 0, key(f.q, [0.08, 1, 0.2, 2.3, 0.85, 2.1, 1, 1]), 1, 0.5),
      face(c, k, f) {
        const peek = f.q > 0.5 && f.q < 0.76;
        K.blush(c, k, T); if (peek) { K.shut(c, k, 'tight', { side: -1 }); K.wide(c, k, { side: 1, size: 1.1, lx: f.lx, ly: f.ly }); } else K.shut(c, k, 'tight');
        K.brows(c, k, 0.18, 0.28, { side: -1, ...heavy }); K.brows(c, k, peek ? 0.36 : 0.18, 0.28, { side: 1, ...heavy }); K.mouth(c, k, 'teeth', { t: f.t });
      },
      back(c, r, f) { const o = key(f.q, [0.08, 0, 0.2, 1]), y = mix(0.2, -0.3, o) + wave(f, 44) * 0.02; [-1, 1].forEach(s => arm(c, r, f, s, mix(0.7, 1.05, o), y)); },
    },
    // chosen! A salute, stiff as a board and shaking
    picked: {
      dur: 0.35,
      pose: f => ({ sy: key(f.q, [0, 0.9, 0.6, 1.05, 1, 1.02]), sx: 0.97, x: smooth(f.a * 2) * wave(f, 46) * 0.025 }),
      body: (c, r, f) => body(c, r, f, 0, 0.6, 1, smooth(f.a * 2) * 0.7),
      face(c, k, f) { K.blush(c, k, T); K.wide(c, k, { size: 1.12, pupil: 1.1 }); K.brows(c, k, 0.26, 0.33, { side: -1, ...heavy }); K.mouth(c, k, 'teeth', { t: f.t, w: 1.1 }); sweat(c, k, f, -0.52); },
      front(c, r, f) { const q = key(f.q, [0, 0, 0.7, 1]), x = mix(real() ? 1 : 0.8, real() ? 0.56 : 0.44, q), y = mix(0.2, real() ? -0.6 : -0.5, q); arm(c, r, f, -1, 0.66, 0.42, 0.25); stick(c, r, f, 1, x, y, -2.3 * q); hand(c, r, f, x - 0.05, y, 0.27, real() ? 0.155 : 0.11, 0.35); },
    },
    // someone next door has gone: leaves on end, fists up
    bumped: {
      dur: 0.3,
      pose: f => ({ y: -Math.sin(f.q * Math.PI) * 0.1, sy: key(f.q, [0, 1.05, 1, 0.98]), x: wave(f, 40) * 0.025 }),
      body: (c, r, f) => body(c, r, f, 0, 0.35, 1.03, 0.5),
      mood: 'shock',
      front(c, r, f) { const g = key(f.q, [0, 0, 0.6, 1]), y = mix(-0.4, real() ? 0.36 : 0.22, g) + wave(f, 30) * 0.03; fist(c, r, f, -1, mix(1, real() ? 0.52 : 0.46, g), y, 1.6 * g); fist(c, r, f, 1, mix(1, real() ? 0.52 : 0.46, g), y - 0.04, 1.6 * g); },
    },
    // the chef is awake: this is not a carrot, it is a statue of a hero. The arm gets tired
    hush: {
      dur: 0.4,
      pose: f => ({ sy: key(f.q, [0, 1, 0.5, 1.03, 1, 0.98]) }),
      mood: 'freeze',
      front(c, r, f) {
        const sag = hump(part((f.a * 0.34 + f.seed * 0.37) % 1, 0.55, 0.95), 0.85, 0.92), w = f.w;
        const tier = (x, y, h) => { Art.rr(c, -x * r, y * r, 2 * x * r, h * r, 0.05 * r); c.fill(); c.stroke(); };
        if (real()) { c.save(); c.globalAlpha *= w; c.translate(mid() * r, 1.2 * r); c.scale(1, w); plinth(c, r); c.restore(); } else {
        c.save(); c.globalAlpha *= w; c.translate(0, 1.2 * r); c.scale(1, w); c.translate(0, -1.2 * r);
        c.fillStyle = '#c9c4ba'; c.strokeStyle = '#6d665c'; c.lineWidth = 0.055 * r; tier(0.44, 0.74, 0.24); tier(0.62, 0.95, 0.22); c.restore(); }
        hip(c, r, f, -1); fist(c, r, f, 1, mix(0.86, 1, sag), mix(-0.95, -0.45, sag) + wave(f, 38) * 0.02 * sag);
      },
    },
    // wipes the brow, then: who, me? Never worried
    phew: {
      dur: 0.8,
      pose: f => ({ sy: key(f.q, [0, 1, 0.35, 0.92, 0.7, 0.94, 1, 1.03]), rot: key(f.q, [0, 0, 0.3, -0.08, 0.7, 0.08, 1, 0]) }),
      body: (c, r, f) => body(c, r, f, 0, key(f.q, [0, 1, 0.3, 1.9, 0.7, 1.8, 1, 1])),
      face(c, k, f) { return f.q < 0.85 ? faces.phew(c, k, f) : proud(c, k); },
      front(c, r, f) {
        const m = key(f.q, [0.15, 0, 0.65, 1]), d = part(f.q, 0.6, 1), down = key(f.q, [0.72, 0, 1, 1]);
        if (d > 0 && d < 1) [0, 1, 2].forEach(i => K.drop(c, (0.6 + d * (0.2 + i * 0.16)) * r, (-0.4 - i * 0.24 + d * d * 0.5) * r, 0.1 * r, (1 - d) * f.w));
        arm(c, r, f, 1, mix(mix(-0.25, 0.5, m), 0.5, down), mix(real() ? -0.62 : -0.5, 0.36, down), mix(-1.7, 1.5, down));
      },
    },
    // me! Me! Pick me!
    hope: {
      dur: 0.35,
      pose: f => ({ y: -Math.abs(Math.sin(f.a * 7)) * 0.1, rot: -0.05 + Math.sin(f.a * 7) * 0.04, sy: key(f.q, [0, 0.9, 1, 1.02]) }),
      body: (c, r, f) => body(c, r, f, Math.sin(f.a * 14) * 0.12),
      mood: 'hope',
      front(c, r, f) { const u = key(f.q, [0, 0, 1, 1]); hip(c, r, f, -1); fist(c, r, f, 1, 0.8 + Math.sin(f.a * 14) * 0.18 * u, mix(0, -0.98, u)); },
    },
  };

  // ---------- the escape ----------
  // A charge, one fist out in front. A trip, a tumble, and straight back up as if nothing had happened.
  const TRIP = 0.72, LAND = 1.3, UP = 1.52;
  const tumbling = f => !f.fly && f.tt > TRIP && f.tt < LAND + 0.08;
  const dazed = f => !f.fly && f.tt >= LAND + 0.08 && f.tt < UP;
  const escape = {
    dur: 2.6,
    run({ tt }) {
      const step = Math.abs(Math.sin(tt * 17));
      if (tt < TRIP) return { x: 1.4 * tt + 1.9 * tt * tt, y: -step * 0.07, rot: 0.2 * smooth(tt * 5), shadow: true };
      if (tt < LAND) { const q = part(tt, TRIP, LAND); return { x: 1.99 + 2 * q, y: -Math.sin(q * Math.PI) * 0.5, rot: 0.2 + (TAU - 0.2) * (q * 0.65 + 0.35 * smooth(q)), shadow: true }; }
      const q = part(tt, LAND, UP), go = Math.max(0, tt - UP); // squash on landing, spring up, off again
      return { x: 3.99 + 0.15 * smooth(q) + 2.2 * go + 2.2 * go * go, y: go ? -step * 0.07 : 0, rot: 0.2 * smooth(go * 5), sy: key(q, [0, 0.72, 0.35, 0.8, 0.7, 1.12, 1, 1]), sx: key(q, [0, 1.2, 0.35, 1.14, 0.7, 0.94, 1, 1]), shadow: true };
    },
    fly: ({ q }) => ({ rot: key(q, [0, 0, 0.3, 0.8, 0.75, 0.75, 1, 0.1]) + Math.sin(q * 16) * 0.06, sy: 1 + Math.sin(q * Math.PI) * 0.08 }),
    trail: { kind: 'dust', every: 0.07, x: -0.4, y: 1.1 },
    face(c, k, f) {
      if (tumbling(f) || (!f.fly && f.tt > TRIP - 0.08 && f.tt < LAND)) return faces.shock(c, k, f);
      if (dazed(f)) return faces.squeeze(c, k, f);
      if (f.fly) return faces.happy(c, k, f);
      K.blush(c, k, T, 1.25); K.eyes(c, k, { lx: 1, star: true, size: 1.05 }); K.brows(c, k, 0.27, 0.33, heavy); K.mouth(c, k, 'grin', { w: 1.2, dx: 0.04 });
    },
    back(c, r, f) {
      const grow = smooth(f.a * 6), t = tumbling(f);
      cape(c, r, f, f.fly ? 0.15 : t ? 0.7 : 1.1 + wave(f, 9) * 0.08, (f.fly ? 1.45 : t ? 0.9 : 1.25) * grow);
      c.save(); c.translate(mid() * r, 0); c.scale(1, mix(0.6, 1, grown(f))); if (f.fly) K.legs(c, r, f.tt * 26, skin(), { stride: 0.16 }); else K.legs(c, r, f.tt * (t ? 30 : 17), skin()); c.restore();
      if (!f.fly && !t && !dazed(f)) arm(c, r, f, -1, 0.9, 0.2 + Math.sin(f.tt * 17) * 0.12, 0.3);
    },
    body: (c, r, f) => body(c, r, f, f.fly ? -0.1 : tumbling(f) ? 0.3 : -0.6 + wave(f, 21) * 0.1, f.fly ? 0.7 : 0.8),
    front(c, r, f) {
      const out = smooth(f.a * 7);
      if (f.fly) { fist(c, r, f, 1, 0.8, mix(0, -1.15, out)); hip(c, r, f, -1); }
      else if (tumbling(f)) { const a = f.tt * 22; arm(c, r, f, 1, 0.95, -0.3 + Math.sin(a) * 0.3); arm(c, r, f, -1, 0.95, -0.3 - Math.sin(a) * 0.3); }
      else if (dazed(f)) [-1, 1].forEach(s => arm(c, r, f, s, 0.95, 0.4, 0.3));
      else fist(c, r, f, 1, mix(0.7, 1.25, out), mix(0.2, -0.2, out));
    },
  };

  Cast.add(T, {
    fear: 'brave', faces, idles: [heroPose, boxer, lookout], on, escape,
    voice: {
      eep: S => { S.tone(587, 659, 0.08, 'triangle', 0.06); S.tone(880, 784, 0.14, 'triangle', 0.045, 0.09); }, // starts bold, then cracks
      yay: S => { S.tone(523, 523, 0.07, 'triangle', 0.06); S.tone(659, 659, 0.07, 'triangle', 0.06, 0.09); S.tone(784, 880, 0.2, 'triangle', 0.07, 0.18); }, // ta-ta-taa!
    },
  });
})();
