/* ===== Produce: the lifelike veg, board and knife ("Lantern Light"). Swaps the drawn pictures in art.js for the painted ones in art/. ===== */
// If the pictures can't load, nothing is swapped and the game plays with the drawn ones.
// art/veg.webp is 7 columns (Logic.TYPES' order) of 256 px: the veg without faces, then soy fish, bamboo mat, wasabi and the knife (four wide). lifekit.js draws the faces.
const Produce = (() => {
  const TAU = Math.PI * 2, C = 256, img = {};
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  // where each face sits, measured from the pictures: the middle of the eyes and the gap between them, in picture pixels
  let EYES = [[140, 134, 43], [138, 136, 46], [132, 102, 45], [129.5, 148, 49], [131, 175, 46], [128.5, 133, 55], [131, 148, 50]];
  let SIZE = [[1.13, 1.05], [1.1, 1.06], [1.03, 1.03], [1.08, 1.06], [1.02, 1.04], [1.04, 1.04], [1.06, 1.04]]; // evens out thin and leafy veg
  // CUTE PROTOTYPES: ?cute=eyes, ?cute=baby, ?cute=mochi
  const CUTE = (location.search.match(/cute=(\w+)/) || window.CUTE_ || [])[1], FACES = {
    eyes: { ex: 0.3, ey: 0, eye: 1.36, iris: 1.29, mouth: 0.72, lift: -0.02, cheek: 1.3, brow: 0.7, deep: 1 },
    baby: { ex: 0.36, ey: 0, eye: 1.3, iris: 1.31, mouth: 0.74, lift: -0.05, cheek: 1.35, brow: 0.62, deep: 1 },
    mochi: { ex: 0.44, ey: 0.02, eye: 0.98, iris: 1.38, button: 1, mouth: 0.66, lift: -0.13, cheek: 1.5, brow: 0.5, deep: 1 },
  };
  if (CUTE === 'eyes') EYES = [[132, 140, 44], [138, 142, 47], [132, 100, 42], [129.5, 152, 50], [131, 180, 46], [128.5, 142, 55], [131, 158, 50]];
  if (CUTE === 'baby') { EYES = [[128, 146, 44], [128, 138, 49], [128, 94, 40], [128, 134, 54], [128, 178, 46], [128, 140, 57], [128, 142, 57]]; SIZE = [[1.2, 1.06], [1.08, 1.05], [1.04, 1.04], [1.07, 1.05], [1.04, 1.12], [1.03, 1.05], [1.02, 1.05]]; }
  if (CUTE === 'mochi') { EYES = [[128, 162, 52], [128, 146, 48], [128, 104, 42], [128, 146, 52], [128, 204, 42], [128, 160, 54], [128, 178, 54]]; SIZE = [[1.03, 1.07], [1.1, 1.06], [1.04, 1.16], [1.06, 1.06], [1.04, 1.26], [1.03, 1.08], [1.02, 1.16]]; }
  const load = k => new Promise((ok, no) => { const i = new Image(); i.onload = () => { img[k] = i; ok(); }; i.onerror = () => no(new Error('art/' + k)); i.src = `art/${k === 'veg' && (CUTE === 'baby' || CUTE === 'mochi') ? 'veg-' + CUTE : k}.webp`; });

  // Each picture is shrunk once per size and kept, because shrinking the big sheet 64 times a frame is slow and looks gritty.
  const cache = new Map();
  function stamp(c, sx, sy, sw, sh, x, y, w, h, dpr) {
    const q = Math.max(8, Math.round((w * dpr) / 4) * 4), key = [sx, sy, sw, sh, q].join(); let k = cache.get(key);
    if (!k) {
      k = document.createElement('canvas'); k.width = q; k.height = Math.max(4, Math.round((q * h) / w));
      const b = k.getContext('2d'); b.imageSmoothingQuality = 'high'; b.drawImage(img.veg, sx, sy, sw, sh, 0, 0, k.width, k.height);
      if (cache.size > 160) cache.clear(); cache.set(key, k);
    }
    c.drawImage(k, x, y, w, h);
  }
  function glow(c, r, a, col) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= clamp(a, 0, 1);
    const g = c.createRadialGradient(0, 0, r * 0.1, 0, 0, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore();
  }
  // the faceless body, or only the part of it between two corners given in picture pixels, drawn where it belongs
  function body(c, t, r, dpr = 2, x0 = 0, y0 = 0, x1 = C, y1 = C) {
    const w = 2.62 * r * SIZE[t][0], h = 2.62 * r * SIZE[t][1];
    stamp(c, t * C + x0, y0, x1 - x0, y1 - y0, -w / 2 + w * x0 / C, 1.05 * r - h * 0.977 + h * y0 / C, w * (x1 - x0) / C, h * (y1 - y0) / C, dpr);
  }
  // picture pixels to units of r, for props that must touch a certain spot
  const spot = (t, x, y) => [(x / C - 0.5) * 2.62 * SIZE[t][0], 1.05 + (y / C - 0.977) * 2.62 * SIZE[t][1]];
  function fishBody(c, r, f = {}) { c.save(); c.rotate(Math.sin((f.t || 0) * 3) * 0.08); stamp(c, 0, C, C, C, -1.35 * r, -1.35 * r, 2.7 * r, 2.7 * r, f.dpr || 2); c.restore(); }
  function mat(c, w, dpr = 2) { stamp(c, C, C, C, C, -w / 2, -w / 2, w, w, dpr); }
  // which way a roller goes, and that a puff reaches everyone around it
  function arrows(c, r) {
    c.fillStyle = '#fff6df'; c.strokeStyle = '#4a240c'; c.lineWidth = r * 0.14; c.lineJoin = 'round';
    [-1, 1].forEach(s => { c.beginPath(); c.moveTo(s * 1.26 * r, 0); c.lineTo(s * 0.94 * r, -0.26 * r); c.lineTo(s * 0.94 * r, 0.26 * r); c.closePath(); c.stroke(); c.fill(); });
  }
  function puffs(c, r, t) { c.fillStyle = '#b4e35c'; c.strokeStyle = '#44701a'; c.lineWidth = r * 0.06; for (let k = 0; k < 8; k++) { const a = k * TAU / 8 + t * 0.5; c.beginPath(); c.arc(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05, r * 0.14, 0, TAU); c.fill(); c.stroke(); } }
  function piece(c, t, s, r, f = {}, dpr = 2) {
    const tt = f.t || 0;
    if (s === 4 || t < 0) { glow(c, r * 1.5, 0.45 + 0.15 * Math.sin(tt * 3), '#8fd0ff'); fishBody(c, r, { t: tt, dpr }); return; }
    c.save();
    if (s) glow(c, r * 1.6, 0.5 + 0.2 * Math.sin(tt * 4), s === 3 ? '#9be050' : '#ffc860');
    if (s === 3) puffs(c, r, tt);
    LifeKit.who = t;
    Cast.paint(c, t, r, s && (f.mood || 'scared') === 'scared' ? { ...f, mood: 'hope' } : f, dpr);
    if (s === 1) { c.translate(0, 0.68 * r); mat(c, 2.4 * r, dpr); arrows(c, r); }
    else if (s === 2) { c.rotate(Math.PI / 2); c.translate(0, -0.82 * r); mat(c, 2.4 * r, dpr); arrows(c, r); }
    else if (s === 3) stamp(c, 2 * C, C, C, C, -0.62 * r, -1.62 * r + Math.sin(tt * 4) * 0.04 * r, 1.24 * r, 1.24 * r, dpr);
    c.restore();
  }
  // On the board, someone who is only standing there gets a fresh picture about 10 times a second, not 60. Blinks, habits and helpers are always drawn live.
  const still = new Map();
  function pieceFast(c, t, s, r, f, dpr = 2) {
    const n = f.blink || 0;
    if (t < 0 || s || f.act || f.seed == null || (n > 0.02 && n < 0.98)) return piece(c, t, s, r, f, dpr);
    const w = 3 * r, h = 2.88 * r, q = Math.max(16, Math.round(w * dpr / 4) * 4), z = q / w, key = t + (f.mood || '') + (n > 0.5) + !!f.tear + !!f.sweat; let k = still.get(f.seed);
    if (!k) { if (still.size > 140) still.clear(); k = { im: document.createElement('canvas'), at: -9 }; still.set(f.seed, k); }
    if (k.key !== key || k.q !== q || Math.abs(f.t - k.at) > 0.1) {
      if (k.q !== q) { k.im.width = q; k.im.height = Math.ceil(h * z); } const x = k.im.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); if (k.q === q) x.clearRect(0, 0, q, q);
      x.setTransform(z, 0, 0, z, 1.5 * r * z, 1.72 * r * z); piece(x, t, 0, r, f, dpr);
      k.at = k.key === key && k.q === q ? f.t : f.t - Math.random() * 0.1; k.key = key; k.q = q; // spread out, so they don't all fall on the same frame
    }
    c.drawImage(k.im, -1.5 * r, -1.72 * r, w, k.im.height / z);
  }
  function pieceCanvas(t, s, mood, px, blink) {
    const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d');
    x.translate(px / 2, px * 0.53); piece(x, t, s, px * 0.29, { mood, t: 0.3, blink: blink || 0 }, 1); return c;
  }
  function knife(c, len, glint) {
    const w = len * 1.12, h = w / 4; c.save(); c.shadowColor = 'rgba(20,8,5,0.55)'; c.shadowBlur = len * 0.03; c.shadowOffsetY = len * 0.025;
    c.drawImage(img.veg, 3 * C, C, 4 * C, C, -len * 0.74, -h / 2, w, h); c.restore();
    if (glint > 0) { c.save(); c.translate(-len * 0.66 * glint, -h * 0.04); glow(c, len * 0.16, Math.sin(glint * Math.PI), '#ffffff'); c.restore(); }
  }

  // The board picture is cut in nine, so its corners keep their shape and only the sides stretch.
  function board(W, H, cs, active, dpr) {
    const pad = Math.round(cs * 0.42), w = W * cs + pad * 2, h = H * cs + pad * 2, S = 900, sc = S * 0.2, d = (pad / 0.115) * 0.2;
    const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const x = c.getContext('2d'); x.scale(dpr, dpr); x.imageSmoothingQuality = 'high';
    const A = [0, sc, S - sc, S], X = [0, d, w - d, w], Y = [0, d, h - d, h];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) x.drawImage(img.board, A[i], A[j], A[i + 1] - A[i], A[j + 1] - A[j], X[i], Y[j], X[i + 1] - X[i] + (i < 2 ? 0.3 : 0), Y[j + 1] - Y[j] + (j < 2 ? 0.3 : 0));
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const px = pad + i * cs, py = pad + j * cs, on = active[j * W + i], q = on ? 1.5 : 0.5, g = x.createLinearGradient(0, py, 0, py + cs);
      Art.rr(x, px + q, py + q, cs - q * 2, cs - q * 2, cs * 0.2);
      if (!on) { x.save(); x.globalCompositeOperation = 'multiply'; g.addColorStop(0, '#6b3a1c'); g.addColorStop(1, '#a0683a'); x.fillStyle = g; x.fill(); x.restore(); continue; }
      g.addColorStop(0, 'rgba(110,55,15,0.2)'); g.addColorStop(0.35, 'rgba(110,55,15,0.08)'); g.addColorStop(1, 'rgba(110,55,15,0.045)'); x.fillStyle = g; x.fill();
      x.strokeStyle = 'rgba(255,250,235,0.28)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px + cs * 0.2, py + cs - 1.5); x.lineTo(px + cs * 0.8, py + cs - 1.5); x.stroke();
    }
    return { canvas: c, pad, w, h };
  }

  // Frost: a pane of cloudy ice with cracks and feathery edges, drawn once per size. One layer is thin, clear and cracked; two are a solid white block with snow in its corners and a dark blue edge.
  const ice = new Map();
  function pane(cs, thick, v) {
    const key = [Math.round(cs), thick, v].join(); let c = ice.get(key); if (c) return c;
    const S = Math.round(cs * 2); c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), R = Logic.mulberry(v * 31 + 7);
    Art.rr(x, 2, 2, S - 4, S - 4, S * 0.17); x.save(); x.clip();
    const g = x.createLinearGradient(0, 0, S, S); g.addColorStop(0, `rgba(232,247,255,${thick ? 1 : 0.66})`); g.addColorStop(0.5, `rgba(${thick ? '205,230,248' : '128,190,232'},${thick ? 0.98 : 0.56})`); g.addColorStop(1, `rgba(196,230,252,${thick ? 1 : 0.62})`); x.fillStyle = g; x.fillRect(0, 0, S, S);
    for (let k = 0; k < 14; k++) { const px = R() * S, py = R() * S, r = S * (0.08 + R() * 0.2), q = x.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, `rgba(255,255,255,${0.12 + R() * 0.16})`); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(px - r, py - r, r * 2, r * 2); }
    x.lineCap = 'round';
    const feather = (px, py, a, len, n) => { const ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke(); if (n) for (let k = 1; k < 5; k++) [-1, 1].forEach(s => feather(px + (ex - px) * k / 5, py + (ey - py) * k / 5, a + s * 0.95, len * 0.34 * (1 - k / 7), n - 1)); };
    x.strokeStyle = `rgba(255,255,255,${thick ? 0.75 : 0.6})`; x.lineWidth = S * 0.011;
    [[0, 0, 0.8], [S, S, 0.8 + Math.PI], [S, 0, Math.PI - 0.8]].slice(0, thick ? 3 : 2).forEach(([px, py, a]) => feather(px, py, a + (R() - 0.5) * 0.5, S * (0.34 + R() * 0.12), 2));
    const snow = [[0.14, 0.16, 0.14], [0.31, 0.1, 0.09], [0.87, 0.87, 0.14], [0.7, 0.92, 0.09], [0.89, 0.13, 0.1], [0.12, 0.89, 0.1]], cracks = [[[0, 0.3], [0.17, 0.23], [0.26, 0]], [[0.17, 0.23], [0.34, 0.36]], [[1, 0.62], [0.82, 0.74], [0.86, 1]], [[0.82, 0.74], [0.64, 0.68]], [[0, 0.84], [0.18, 0.78], [0.23, 1]]];
    if (thick) snow.forEach(([u, w, q]) => { const g = x.createRadialGradient(S * (u - 0.03), S * (w - 0.04), 0, S * u, S * w, S * q); g.addColorStop(0, '#fff'); g.addColorStop(0.75, '#f1f8fd'); g.addColorStop(1, '#b4d2e8'); x.fillStyle = g; x.beginPath(); x.arc(S * u, S * w, S * q, 0, TAU); x.fill(); });
    else [['rgba(45,105,160,0.75)', 0.034], ['rgba(255,255,255,0.95)', 0.014]].forEach(([col, w]) => { x.strokeStyle = col; x.lineWidth = S * w; x.lineJoin = 'round'; cracks.forEach(l => { x.beginPath(); l.forEach(([u, q], k) => x[k ? 'lineTo' : 'moveTo'](S * u, S * q)); x.stroke(); }); });
    x.restore();
    Art.rr(x, 3, 3, S - 6, S - 6, S * 0.17); x.lineWidth = S * 0.022; const e = x.createLinearGradient(0, 0, S, S); e.addColorStop(0, 'rgba(255,255,255,0.95)'); e.addColorStop(0.5, 'rgba(90,160,210,0.75)'); e.addColorStop(1, 'rgba(255,214,160,0.7)'); x.strokeStyle = e; if (thick) { x.strokeStyle = '#4f8fc6'; x.lineWidth = S * 0.05; } x.stroke();
    if (ice.size > 40) ice.clear(); ice.set(key, c); return c;
  }
  function frost(c, x, y, cs, layers, t) {
    if (layers <= 0) return;
    c.drawImage(pane(cs, layers >= 2 ? 1 : 0, Math.abs(Math.round(x / cs) * 3 + Math.round(y / cs) * 5) % 4), x + 1, y + 1, cs - 2, cs - 2);
    const sp = (Math.sin(t * 2 + x * 0.1 + y * 0.07) + 1) / 2; c.save(); c.fillStyle = `rgba(255,255,255,${0.35 + sp * 0.6})`; Art.star(c, x + cs * 0.78, y + cs * 0.24, cs * 0.07 * (0.6 + sp * 0.5), cs * 0.02); c.restore();
  }

  // Warm light where someone gets free.
  const flares = [];
  const api = {
    on: false,
    flare(x, y, r) { if (api.on && !calm && flares.length < 24) flares.push({ x, y, r, a: 0 }); },
    shine(c, dt) { for (let k = 0; k < flares.length; k++) { const f = flares[k]; f.a += dt / 0.55; if (f.a >= 1) { flares.splice(k--, 1); continue; } c.save(); c.translate(f.x, f.y); glow(c, f.r * (0.5 + f.a * 0.9), (1 - f.a) * 0.55, '#ffd27a'); c.restore(); } },
    mat, body, spot, newBody: CUTE === 'baby' || CUTE === 'mochi',
  };
  // The game starts when this settles: with the painted veg, or with the drawn ones if they are missing or very slow.
  const pictures = Promise.all([load('veg'), load('board')]).then(() => { if (api.late) return; if (FACES[CUTE]) LifeKit.look(FACES[CUTE]); Object.assign(Art, { piece, pieceFast, pieceCanvas, fishBody, knife, board, frost }); EYES.forEach(([x, y, g], t) => { const p = spot(t, x, y), k = g / C * 2.62 * SIZE[t][0] / 0.5 * [1.08, 1.1, 1.04, 1.08, 1.06, 1.08, 1.08][t]; Object.assign(Art.FACE[t], { x: p[0], y: p[1] + 0.04 * k, k }); }); Object.assign(Cast.Kit, LifeKit.Kit); Object.assign(Art, { drawBody: (c, t, r, dpr) => body(c, t, r, dpr), face: LifeKit.face, lifeHand: LifeHand }); api.on = true; document.body.classList.add('lantern'); }, e => console.warn('playing with the drawn veg:', e.message));
  api.ready = Promise.race([pictures, new Promise(r => setTimeout(() => { if (!api.on) api.late = true; r(); }, 12000))]);
  return api;
})();
