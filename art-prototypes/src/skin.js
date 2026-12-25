/* ===== Skin: dresses the real game in one of the art prototypes. Loaded after art.js and cast.js, before game.js. ===== */
// The rules, moves, escapes and sounds are the game's own. Only the pictures change.
const Skin = (() => {
  const TAU = Math.PI * 2, ID = document.documentElement.dataset.art;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  // rim: how much of the board picture is rim. well: the soft dent under each veg.
  // tall and wide say where the sleeping chef is in each picture (shares of its size), so he can breathe there.
  const LOOKS = {
    lantern: { hole: ['#6b3a1c', '#a0683a'], font: '"Baloo 2"', rim: 0.115, edge: '#7a4218', well: '110,55,15', wellA: 0.13, light: 'rgba(255,196,110,', glow: '#ffd27a', stroke: '#4a2208', mote: 'dust', tall: { top: 0.13, bottom: 0.355, z: [0.72, 0.17] }, wide: { top: 0.08, bottom: 0.7, z: [0.5, 0.16] }, lamps: [[0.16, 0.05, 0.55, 'tall'], [0.13, 0.04, 0.4, 'wide']] },
    felt: { hole: ['#4a4a7a', '#7478a8'], font: '"Sniglet"', rim: 0.09, edge: '#b9ab92', well: '90,60,70', wellA: 0.09, light: 'rgba(255,205,130,', glow: '#ffe2a0', stroke: '#33284a', mote: 'fluff', tall: { top: 0.12, bottom: 0.385, z: [0.74, 0.14] }, wide: { top: 0.04, bottom: 0.6, z: [0.36, 0.1] }, lamps: [[0.73, 0.05, 0.5, 'tall'], [0.15, 0.07, 0.4, 'wide']] },
    print: { hole: ['#33456b', '#5a7096'], font: '"Potta One"', rim: 0.085, edge: '#1c2436', well: '40,50,80', wellA: 0.07, light: 'rgba(255,230,180,', glow: '#fff0c8', stroke: '#1c2436', mote: 'petal', tall: { top: 0.1, bottom: 0.3, z: [0.78, 0.12] }, wide: { top: 0.1, bottom: 0.42, z: [0.4, 0.14] }, lamps: [] },
    giant: { hole: ['#5a3350', '#8d5a5a'], font: '"Berkshire Swash"', rim: 0.115, edge: '#2b1720', well: '110,50,10', wellA: 0.12, light: 'rgba(150,220,255,', glow: '#ffe9a0', stroke: '#2a1748', mote: 'fly', tall: { top: 0.04, bottom: 0.26, z: [0.62, 0.08] }, wide: { top: 0.0, bottom: 0.4, z: [0.4, 0.1] }, lamps: [[0.88, 0.23, 0.35, 'tall']] },
  };
  const L = LOOKS[ID], img = {};
  const load = k => new Promise((ok, no) => { const i = new Image(); i.onload = () => { img[k] = i; ok(); }; i.onerror = () => no(new Error('missing ' + k)); i.src = `art/${ID}-${k}.webp`; });
  const ready = Promise.all(['veg', 'board', 'tall', 'wide', 'key'].map(load));

  // ---------- the veg ----------
  const ROW = { happy: 1, hope: 1, phew: 1, squeeze: 2, cry: 2, sleep: 2 };
  const SIZE = [[1.13, 1.05], [1.1, 1.06], [1.03, 1.03], [1.08, 1.06], [1.02, 1.04], [1.04, 1.04], [1.06, 1.04]];
  // scaled once per size: shrinking the big picture 64 times a frame is slow and looks gritty
  const cache = new Map();
  function cut(sx, sy, sw, sh, w, h) {
    const key = [sx, sy, w, h].join(); let c = cache.get(key); if (c) return c;
    c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img.veg, sx, sy, sw, sh, 0, 0, w, h);
    if (cache.size > 160) cache.clear(); cache.set(key, c); return c;
  }
  const stamp = (c, sx, sy, sw, sh, x, y, w, h, dpr) => { const q = Math.max(8, Math.round(w * dpr / 4) * 4); c.drawImage(cut(sx, sy, sw, sh, q, Math.max(4, Math.round(q * sh / sw))), x, y, w, h); };
  function glow(c, r, a, col) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; const g = c.createRadialGradient(0, 0, r * 0.1, 0, 0, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-r, -r, 2 * r, 2 * r); c.restore(); }
  function veg(c, t, r, mood, blink, dpr) {
    let row = ROW[mood] || 0; if (!row && blink > 0.5) row = 2;
    const w = 2.62 * r * SIZE[t][0], h = 2.62 * r * SIZE[t][1];
    stamp(c, t * 256, row * 256, 256, 256, -w / 2, 1.05 * r - h * 0.977, w, h, dpr);
  }
  function fish(c, r, f = {}) { c.save(); c.rotate(Math.sin((f.t || 0) * 3) * 0.08); stamp(c, 0, 768, 256, 256, -1.15 * r, -1.15 * r, 2.3 * r, 2.3 * r, f.dpr || 2); c.restore(); }
  function paint(c, t, s, r, f, dpr) {
    f = f || {}; dpr = dpr || 2; const tt = f.t || 0;
    if (s === 4 || t < 0) { glow(c, r * 1.5, 0.45 + 0.15 * Math.sin(tt * 3), '#8fd0ff'); fish(c, r, { t: tt, dpr }); return; }
    c.save();
    const act = f.act, p = act && act.pose && !f.still ? act.pose(f) : null, w = f.w == null ? 1 : f.w; // the same body language as in the game
    if (p) { c.translate((p.x || 0) * r * w, (p.y || 0) * r * w + r * 0.9); c.rotate((p.rot || 0) * w); c.scale(1 + (clamp(p.sx || 1, 0.84, 1.2) - 1) * w, 1 + (clamp(p.sy || 1, 0.8, 1.16) - 1) * w); c.translate(0, -r * 0.9); }
    if (s) glow(c, r * 1.6, 0.5 + 0.2 * Math.sin(tt * 4), s === 3 ? '#9be050' : '#ffc860');
    veg(c, t, r, s && (f.mood || 'scared') === 'scared' ? 'hope' : f.mood || 'scared', f.blink || 0, dpr);
    if (s === 1) stamp(c, 256, 768, 256, 256, -1.2 * r, -0.52 * r, 2.4 * r, 2.4 * r, dpr);
    else if (s === 2) { c.rotate(Math.PI / 2); stamp(c, 256, 768, 256, 256, -1.2 * r, -1.9 * r, 2.4 * r, 2.4 * r, dpr); }
    else if (s === 3) stamp(c, 512, 768, 256, 256, -0.62 * r, -1.62 * r + Math.sin(tt * 4) * 0.04 * r, 1.24 * r, 1.24 * r, dpr);
    c.restore();
  }
  function knife(c, len, glint) {
    const w = len * 1.12, h = w / 4; c.save(); c.shadowColor = 'rgba(15,8,20,0.55)'; c.shadowBlur = len * 0.03; c.shadowOffsetY = len * 0.025;
    c.drawImage(img.veg, 768, 768, 1024, 256, -len * 0.74, -h / 2, w, h); c.restore();
    if (glint > 0) { c.save(); c.translate(-len * (0.66 * glint), -h * 0.04); glow(c, len * 0.16, Math.sin(glint * Math.PI), '#ffffff'); c.restore(); }
  }

  // ---------- the board: corners keep their shape, the sides stretch ----------
  function board(W, H, cs, active, dpr) {
    const pad = Math.round(cs * 0.42), w = W * cs + pad * 2, h = H * cs + pad * 2, out = Math.round(cs * 0.2);
    const c = document.createElement('canvas'); c.width = Math.round((w + out * 2) * dpr); c.height = Math.round((h + out * 2) * dpr);
    const x = c.getContext('2d'); x.scale(dpr, dpr); x.imageSmoothingQuality = 'high';
    const S = 900, sc = S * 0.2, d = (pad + out) / L.rim * 0.2, FW = w + out * 2, FH = h + out * 2;
    const X = [0, sc, S - sc, S], DX = [0, d, FW - d, FW], DY = [0, d, FH - d, FH];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const o = 0.3; x.drawImage(img.board, X[i], X[j], X[i + 1] - X[i], X[j + 1] - X[j], DX[i], DY[j], DX[i + 1] - DX[i] + (i < 2 ? o : 0), DY[j + 1] - DY[j] + (j < 2 ? o : 0)); }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const px = out + pad + i * cs, py = out + pad + j * cs, on = active[j * W + i], q = on ? 1.5 : 0.5;
      Art.rr(x, px + q, py + q, cs - q * 2, cs - q * 2, cs * 0.2);
      if (!on) { x.save(); x.globalCompositeOperation = 'multiply'; const g = x.createLinearGradient(0, py, 0, py + cs); g.addColorStop(0, L.hole[0]); g.addColorStop(1, L.hole[1]); x.fillStyle = g; x.fill(); x.restore(); continue; }
      const g = x.createLinearGradient(0, py, 0, py + cs); g.addColorStop(0, `rgba(${L.well},${L.wellA * 1.5})`); g.addColorStop(0.35, `rgba(${L.well},${L.wellA * 0.6})`); g.addColorStop(1, `rgba(${L.well},${L.wellA * 0.35})`); x.fillStyle = g; x.fill();
      x.strokeStyle = 'rgba(255,250,235,0.28)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px + cs * 0.2, py + cs - 1.5); x.lineTo(px + cs * 0.8, py + cs - 1.5); x.stroke();
    }
    return { canvas: c, pad, w, h, out };
  }
  function putBoard(b, surf, x, y, cs) {
    const o = surf.out; b.save(); b.shadowColor = 'rgba(8,3,10,0.75)'; b.shadowBlur = cs * 0.9; b.shadowOffsetY = cs * 0.28;
    b.drawImage(surf.canvas, x - o, y - o, surf.w + o * 2, surf.h + o * 2); b.restore();
  }

  // ---------- the world behind ----------
  const vis = { k: '', c: null, box: null };
  // where the picture goes: it fills the screen, keeping the chef in sight above (or beside) the board
  function place(W, H) {
    const wide = W / H >= 1.15, im = wide ? img.wide : img.tall, s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s;
    return { im, x: wide ? 0 : (W - w) / 2, y: wide ? (H - h) * 0.3 : 0, w, h, wide };
  }
  let seen = 0;
  const motes = [];
  function world(c, W, H, t, dpr) {
    const P = place(W, H), key = [W, H, dpr].join();
    if (vis.k !== key) { // scale the picture once per window size
      const v = document.createElement('canvas'); v.width = Math.ceil(P.w * dpr); v.height = Math.ceil(P.h * dpr); const x = v.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(P.im, 0, 0, v.width, v.height); vis.k = key; vis.c = v; motes.length = 0;
    }
    const v = vis.c, Z = P.wide ? L.wide : L.tall, y0 = Math.round(Z.top * v.height), y1 = Math.round(Z.bottom * v.height), dev = c.getTransform();
    c.drawImage(v, P.x, P.y, P.w, P.h);
    if (!calm) { // he breathes: the rows of the picture around him swell and settle
      const amp = (0.5 + 0.5 * Math.sin(t * 1.35)) * P.h * 0.0052, step = Math.max(2, Math.round(2 * dpr));
      for (let y = y0; y < y1; y += step) {
        const q = (y - y0) / (y1 - y0), lift = amp * Math.sin(Math.pow(q, 0.8) * Math.PI);
        c.drawImage(v, 0, y, v.width, step + 1, P.x, P.y + y / dpr - lift, P.w, (step + 1) / dpr + 0.6);
      }
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    L.lamps.forEach(([lx, ly, r, which]) => { if ((which === 'wide') !== P.wide) return; const x = P.x + lx * P.w, y = P.y + ly * P.h, R = r * Math.min(P.w, P.h), a = 0.2 + (calm ? 0 : 0.035 * Math.sin(t * 7.3) * Math.sin(t * 3.1) + 0.03 * Math.sin(t * 1.7)); const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,176,80,${a})`); g.addColorStop(1, 'rgba(255,140,50,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2); });
    c.restore();
    air(c, W, H, t, P);
    // z z z
    if (!calm) for (let k = 0; k < 3; k++) { const q = ((t * 0.22 + k / 3) % 1), s = (P.wide ? H * 0.045 : W * 0.055) * (0.5 + q); c.save(); c.globalAlpha = Math.sin(q * Math.PI) * 0.9; c.translate(P.x + Z.z[0] * P.w + Math.sin(q * 5 + k) * s * 0.4 + q * s, P.y + Z.z[1] * P.h - q * s * 3); c.rotate(-0.12 + q * 0.2); c.font = `700 ${s}px ${L.font}, Fredoka, sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = s * 0.16; c.strokeStyle = L.stroke; c.strokeText('z', 0, 0); c.fillStyle = '#fff6e0'; c.fillText('z', 0, 0); c.restore(); }
    c.setTransform(dev);
  }
  // dust in the lantern light, wool fluff, petals of gold, or fireflies
  function air(c, W, H, t, P) {
    const n = calm ? 0 : L.mote === 'fly' ? 34 : L.mote === 'petal' ? 26 : 40;
    while (motes.length < n) motes.push({ x: Math.random(), y: Math.random(), s: 0.4 + Math.random() * 0.8, v: 0.5 + Math.random(), p: Math.random() * TAU });
    c.save();
    for (let i = 0; i < n; i++) {
      const m = motes[i], u = Math.min(W, H) / 400;
      if (L.mote === 'fly') {
        const x = (m.x + Math.sin(t * 0.13 * m.v + m.p) * 0.07) * W, y = (m.y + Math.cos(t * 0.17 * m.v + m.p * 2) * 0.05) * H, a = Math.pow(0.5 + 0.5 * Math.sin(t * 1.3 * m.v + m.p), 2), R = 7 * m.s * u;
        c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, `rgba(255,240,150,${a})`); g.addColorStop(0.25, `rgba(255,210,90,${a * 0.5})`); g.addColorStop(1, 'rgba(255,190,60,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2);
      } else if (L.mote === 'petal') {
        const y = ((m.y + t * 0.022 * m.v) % 1.1 - 0.05) * H, x = ((m.x + t * 0.03 * m.v) % 1.1 - 0.05) * W + Math.sin(t * 0.9 * m.v + m.p) * 14 * u, r = 3.6 * m.s * u;
        c.save(); c.translate(x, y); c.rotate(t * 0.7 * m.v + m.p); c.scale(1, 0.35 + 0.6 * Math.abs(Math.sin(t * m.v + m.p))); c.fillStyle = i % 3 ? '#d9b45c' : '#e8503a'; c.beginPath(); c.moveTo(-r, 0); c.lineTo(0, -r); c.lineTo(r, 0); c.lineTo(0, r); c.fill(); c.restore();
      } else {
        const fluff = L.mote === 'fluff', y = ((m.y - t * (fluff ? -0.012 : 0.01) * m.v) % 1 + 1) % 1 * H, x = m.x * W + Math.sin(t * 0.35 * m.v + m.p) * 26 * u, r = (fluff ? 1.7 : 1.3) * m.s * u, a = (0.25 + 0.35 * Math.sin(t * 0.8 * m.v + m.p)) * (y < H * 0.6 ? 1 : 0.5);
        if (a <= 0) continue; c.fillStyle = fluff ? `rgba(255,250,240,${a})` : `rgba(255,214,140,${a})`; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      }
    }
    c.restore();
  }

  // ---------- the title: the painting on a computer, everyone huddled in front of him on a phone ----------
  const HUDDLE = [[4, 0.17, 0, 1], [0, 0.37, 0, 1], [6, 0.61, 0, 1.04], [1, 0.83, 0, 1.04], [3, 0.25, 1, 1.12], [2, 0.51, 1, 1.18], [5, 0.77, 1, 1.12]];
  let titleKey = null, titleK = '';
  function title(c, W, H, t, dpr) {
    if (W / H >= 1.15) {
      const im = img.key, s = Math.max(W / im.width, H / im.height) * 1.04, w = im.width * s, h = im.height * s, k = [W, H, dpr].join();
      if (titleK !== k) { titleKey = document.createElement('canvas'); titleKey.width = Math.ceil(w * dpr); titleKey.height = Math.ceil(h * dpr); const x = titleKey.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, titleKey.width, titleKey.height); titleK = k; motes.length = 0; }
      const dx = calm ? 0 : Math.sin(t * 0.16) * W * 0.012, dy = calm ? 0 : Math.cos(t * 0.13) * H * 0.008;
      c.drawImage(titleKey, (W - w) / 2 + dx, (H - h) * 0.4 + dy, w, h); air(c, W, H, t); return;
    }
    world(c, W, H, t, dpr);
    const base = H * 0.475, r = Math.min(W * 0.125, H * 0.062);
    HUDDLE.forEach(([v, x, front, s], i) => {
      const px = W * x, py = base + front * r * 1.35, R = r * s, sh = calm ? 0 : (Math.sin(t * 0.9 + i * 2) > 0.6 ? 1 : 0.25);
      c.save(); c.translate(px + Math.sin(t * 61 + i) * sh * R * 0.03, py); c.fillStyle = 'rgba(10,4,12,0.42)'; c.beginPath(); c.ellipse(0, R * 0.97, R * 0.85, R * 0.2, 0, 0, TAU); c.fill();
      const br = calm ? 0 : Math.sin(t * 2.6 + i) * 0.016; c.translate(0, R); c.scale(1 - br, 1 + br); c.translate(0, -R);
      veg(c, v, R, 'scared', ((t * 0.3 + i * 0.37) % 1) > 0.965 ? 1 : 0, dpr); c.restore();
    });
  }

  // ---------- joy: light bursts where veg get free ----------
  const flares = [];
  const flare = (x, y, r) => { if (!calm && flares.length < 24) flares.push({ x, y, r, a: 0 }); };
  function shine(c, dt) {
    for (let k = 0; k < flares.length; k++) {
      const f = flares[k]; f.a += dt / 0.55; if (f.a >= 1) { flares.splice(k--, 1); continue; }
      c.save(); c.translate(f.x, f.y); const R = f.r * (0.5 + f.a * 0.9);
      if (ID === 'print') { c.globalAlpha = 1 - f.a; c.strokeStyle = '#d8402c'; c.lineWidth = 2.5; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + 0.2; c.beginPath(); c.moveTo(Math.cos(a) * R * 0.6, Math.sin(a) * R * 0.6); c.lineTo(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9); c.stroke(); } }
      else { glow(c, R, (1 - f.a) * 0.55, L.glow); }
      c.restore();
    }
  }

  // ---------- take over the game's own drawing ----------
  Art.piece = (c, t, s, r, f) => paint(c, t, s, r, f, 2);
  Art.pieceFast = paint; Art.board = board; Art.knife = knife; Art.fishBody = fish;
  Art.pieceCanvas = (t, s, mood, px) => { const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); x.translate(px / 2, px * 0.6); paint(x, t, s, px * 0.34, { mood, t: 0.3 }, 1); return c; };
  return { ready, world, title, putBoard, flare, shine, look: L, id: ID };
})();
