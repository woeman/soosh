/* ===== Life kit: the lifelike version of Cast.Kit. Same names, same arguments, so every character in src/cast/ keeps its own acting. ===== */
// Switched on by produce.js once the pictures are in. Sizes are in k (the face) or r (the body), as in cast.js.
// Anything soft or shiny is painted once at a few sizes and kept, because 64 veg are drawn every frame.
const LifeKit = (() => {
  const TAU = Math.PI * 2, INK = '#2b120b';
  // CUTE PROTOTYPE: eye spacing and height, eye size, iris share, mouth size and lift, cheeks, brows
  let EX = 0.25, EY = -0.04, L_ = { eye: 1, iris: 1, mouth: 1, lift: 0, cheek: 1, brow: 1, deep: 0 };
  const look = o => { EX = o.ex || EX; EY = o.ey == null ? EY : o.ey; Object.assign(L_, o); kept.clear(); };
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  let who = 0; // whose face is being drawn: sets the colour of the eyelids and lips
  const SKIN = [['#4a7a2c', '#234816'], ['#ec7f28', '#a3430a'], ['#d6d680', '#8f8a34'], ['#dd4c69', '#8e1735'], ['#cfa97c', '#80552e'], ['#f0c028', '#a87404'], ['#84467f', '#3c123a']];
  const both = (o, fn) => { if (!o.side || o.side < 0) fn(-1); if (!o.side || o.side > 0) fn(1); };

  // ---------- pictures kept by size ----------
  const kept = new Map();
  // paint(c) draws in a square reaching 1 unit from the centre; it is then stamped with half-width s
  function pic(c, key, x, y, sx, sy, paint) {
    const m = c.getTransform(), px = Math.max(sx, sy) * 2 * Math.hypot(m.a, m.b), size = px <= 24 ? 24 : px <= 48 ? 48 : px <= 96 ? 96 : px <= 192 ? 192 : 384, id = key + size; let i = kept.get(id);
    if (!i) { i = document.createElement('canvas'); i.width = i.height = size; const q = i.getContext('2d'); q.scale(size / 2, size / 2); q.translate(1, 1); paint(q); kept.set(id, i); }
    c.drawImage(i, x - sx, y - sy, 2 * sx, 2 * sy);
  }
  const radial = (c, x, y, r0, r1, stops) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach(([p, col]) => g.addColorStop(p, col)); return g; };
  const blob = (c, x, y, a, b, fill) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const tones = new Map();
  function tone(col, f) { // lighter (f > 0) or darker (f < 0)
    const id = col + f; let v = tones.get(id); if (v) return v;
    v = col[0] === '#' && col.length === 7 ? `rgb(${rgb(col).map(n => Math.round(f > 0 ? n + (255 - n) * f : n * (1 + f)))})` : col; tones.set(id, v); return v;
  }
  // a line that swells in the middle and thins at the ends, like a brush stroke
  function swell(c, x0, y0, cx, cy, x1, y1, w, col = INK) {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w, ny = dx / l * w;
    c.fillStyle = c.strokeStyle = col; c.lineWidth = w * 0.42; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx + nx, cy + ny, x1, y1); c.quadraticCurveTo(cx - nx, cy - ny, x0, y0); c.fill(); c.stroke();
  }

  // ---------- eyes ----------
  const white = c => {
    if (L_.button) { blob(c, 0, 0, 0.9, 0.9, radial(c, 0, 0, 0.75, 0.9, [[0, 'rgba(255,250,244,0.95)'], [0.9, 'rgba(255,250,244,0.9)'], [1, 'rgba(255,250,244,0)']])); return; }
    if (L_.deep) { blob(c, 0, 0.03, 1, 1, radial(c, 0, 0.03, 0.8, 1, [[0, 'rgba(60,16,8,0.5)'], [1, 'rgba(60,16,8,0)']])); blob(c, 0, 0, 0.84, 0.84, radial(c, 0, 0.18, 0.2, 0.9, [[0, '#ffffff'], [0.7, '#fdf6f0'], [1, '#dfc0b4']])); return; } // the ball, sitting in a soft hollow
    blob(c, 0, 0, 1, 1, radial(c, 0, 0, 0.8, 1, [[0, 'rgba(50,12,6,0.75)'], [1, 'rgba(50,12,6,0)']]));
    blob(c, 0, 0, 0.86, 0.86, '#38160d'); blob(c, 0, 0.02, 0.82, 0.82, radial(c, 0, 0.18, 0.2, 0.9, [[0, '#ffffff'], [0.62, '#fbf4ee'], [1, '#c9a99c']]));
  };
  const iris = star => c => {
    if (L_.deep) { blob(c, 0, 0, 0.98, 0.98, '#1a0805'); blob(c, 0, 0, 0.93, 0.93, radial(c, 0, 0.55, 0.05, 1.25, [[0, '#b8672e'], [0.35, '#6b3213'], [0.75, '#240c06'], [1, '#160603']])); blob(c, 0, -0.05, 0.6, 0.6, 'rgba(13,4,3,0.75)');
      c.fillStyle = '#fff'; if (star) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 0.22 : 0.52; c.lineTo(-0.28 + Math.cos(a) * q, -0.34 + Math.sin(a) * q); } c.fill(); } else blob(c, -0.32, -0.38, 0.33, 0.35, '#fff');
      blob(c, 0.38, 0.2, 0.15, 0.15, 'rgba(255,255,255,0.95)'); blob(c, 0.02, 0.62, 0.42, 0.2, radial(c, 0.02, 0.62, 0, 0.42, [[0, 'rgba(255,205,150,0.6)'], [1, 'rgba(255,205,150,0)']])); return; }
    blob(c, 0, 0, 0.98, 0.98, '#1c0a06'); blob(c, 0, 0, 0.88, 0.88, radial(c, 0, 0.35, 0.05, 1, [[0, '#c07a3a'], [0.45, '#80431c'], [1, '#32140a']]));
    blob(c, 0, 0, 0.55, 0.55, '#0d0403'); c.fillStyle = '#fff';
    if (star) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 0.2 : 0.5; c.lineTo(-0.28 + Math.cos(a) * q, -0.34 + Math.sin(a) * q); } c.fill(); } else blob(c, -0.32, -0.38, 0.27, 0.25, '#fff');
    blob(c, 0.36, 0.38, 0.13, 0.12, 'rgba(255,240,220,0.85)');
  };
  // one open eye of half-width w. o: lx, ly (-1..1), iris (size against the white), lid (0..1 from the top), slant (+ is cross), low (0..1 lid from below), water, star
  function eye(c, x, y, w, h, s, o) {
    const [skin, dark] = SKIN[who], i = w * o.iris;
    c.save(); c.translate(x, y); pic(c, 'white', 0, 0, w * 1.16, h * 1.16, white);
    let gx = clamp(o.lx || 0, -1, 1) * (w * 0.93 - i), gy = clamp(o.ly || 0, -1, 1) * (h * 0.93 - i); const far = Math.hypot(gx / Math.max(0.01, w * 0.93 - i), gy / Math.max(0.01, h * 0.93 - i)); if (far > 1) { gx /= far; gy /= far; }
    pic(c, o.star ? 'star' : 'iris', gx, gy, i, L_.deep ? i * h / w : i, iris(o.star));
    if (o.water) { const g = c.createLinearGradient(0, h * 0.35, 0, h * 0.95); g.addColorStop(0, L_.deep ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.95)'); g.addColorStop(0.25, L_.deep ? 'rgba(214,236,250,0.12)' : 'rgba(214,236,250,0.4)'); g.addColorStop(1, L_.deep ? 'rgba(170,215,245,0.45)' : 'rgba(150,200,232,0.8)'); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, w * 0.9, h * 0.92, 0, 0.13 * Math.PI, 0.87 * Math.PI); c.quadraticCurveTo(0, h * 0.62, w * 0.82, h * 0.36); c.fill(); }
    const cover = (a, b, top) => { // the part of the eye above (or below) the line Y = a + bX, in eye units
      const q = 1 + b * b, d = Math.sqrt(Math.max(0, q - a * a)), X0 = (-a * b - d) / q, X1 = (-a * b + d) / q, W = w * 1.06, H = h * 1.06, a0 = Math.atan2(a + b * X0, X0), a1 = Math.atan2(a + b * X1, X1);
      c.fillStyle = skin; c.beginPath(); c.ellipse(0, 0, W, H, 0, a0, a1, !top); c.closePath(); c.fill(); c.lineWidth = w * 0.09; c.strokeStyle = dark; c.beginPath(); c.ellipse(0, 0, W, H, 0, a0, a1, !top); c.stroke();
      swell(c, X0 * W, (a + b * X0) * H, 0, a * H + (top ? 1 : -1) * h * 0.1, X1 * W, (a + b * X1) * H, w * (top ? 0.13 : 0.07));
    };
    if (o.low > 0.02) cover(1 - 2 * clamp(o.low, 0, 0.9), 0, false);
    if (o.lid > 0.02) cover(-1 + 2 * clamp(o.lid, 0, 0.93), clamp(-(o.slant || 0) * s, -0.8, 0.8), true);
    else { c.strokeStyle = INK; c.lineCap = 'round'; c.lineWidth = w * 0.13; c.beginPath(); c.ellipse(0, 0, w * 0.99, h * 0.99, 0, 1.14 * Math.PI, 1.86 * Math.PI); c.stroke(); }
    c.restore();
  }
  // the round of a closed lid, under the line that shows how it is closed
  function lid(c, x, y, k, m = 1) {
    const [skin, dark] = SKIN[who];
    pic(c, 'lid' + who, x, y, 0.2 * L_.eye * k * m, 0.17 * L_.eye * k * m, q => { blob(q, 0, 0, 1, 1, radial(q, -0.15, -0.3, 0.1, 1.15, [[0, tone(skin, 0.18)], [0.55, skin], [0.84, dark], [0.9, dark]])); q.globalCompositeOperation = 'destination-in'; blob(q, 0, 0, 1, 1, radial(q, 0, 0, 0.6, 1, [[0, 'rgba(0,0,0,0.95)'], [1, 'rgba(0,0,0,0)']])); });
  }

  const Kit = {
    eyes(c, k, o = {}) {
      const w = 0.182 * L_.eye * k * (o.size || 1), b = clamp(o.blink || 0);
      if (b > 0.8) return Kit.shut(c, k, 'rest', o);
      both(o, s => eye(c, (s * EX + (o.dx || 0)) * k, (EY + (o.dy || 0)) * k, w, w * (L_.deep ? 1.16 : 1.1), s, { ...o, iris: 0.7 * L_.iris, lx: (o.lx || 0) * 0.75, ly: (o.ly || 0) * 0.75, water: o.water && !L_.button, lid: Math.max(o.lid || 0, b), slant: (o.slant || 0) * (1 - b) }));
    },
    wide(c, k, o = {}) {
      const w = 0.186 * L_.eye * k * (o.size || 1);
      both(o, s => eye(c, (s * EX + (o.dx || 0)) * k, (EY + (o.dy || 0)) * k, w, w * 1.13, s, { ...o, iris: clamp(0.42 * (L_.button ? 1.7 : L_.deep ? 1.5 : 1) * (o.pupil || 1), 0.2, 0.84), lid: (o.squint || 0) * 0.5, low: (o.squint || 0) * (L_.deep ? 0.2 : 0.45) }));
    },
    shut(c, k, kind = 'rest', o = {}) {
      both(o, s => {
        const x = (s * EX + (o.dx || 0)) * k, y = (EY + (o.dy || 0)) * k, a = 0.155 * (1 + (L_.eye - 1) * 0.7) * k, dim = who === 0 || who === 6;
        if (kind !== 'happy') lid(c, x, y, k);
        if (kind === 'happy') swell(c, x - a, y + 0.07 * k, x, y - 0.2 * k, x + a, y + 0.07 * k, 0.05 * k);
        else if (kind === 'rest') { if (dim) swell(c, x - a, y + 0.035 * k, x, y + 0.225 * k, x + a, y + 0.035 * k, 0.05 * k, tone(SKIN[who][0], 0.45)); swell(c, x - a, y, x, y + 0.17 * k, x + a, y, (dim ? 0.05 : 0.042) * k); } // a light edge, so it shows on dark skin
        else if (kind === 'tight') { swell(c, x + s * a, y - 0.075 * k, x, y - 0.05 * k, x - s * a * 0.8, y + 0.025 * k, 0.034 * k); swell(c, x + s * a, y + 0.105 * k, x, y + 0.09 * k, x - s * a * 0.8, y + 0.025 * k, 0.034 * k); }
        else swell(c, x - a, y + 0.02 * k, x, y + 0.035 * k, x + a, y + 0.02 * k, 0.04 * k);
      });
    },
    brows(c, k, inn = 0.32, out = 0.22, o = {}) {
      both(o, s => { const y = (EY + (o.dy || 0) - 0.03 - (L_.eye - 1) * 0.2) * k, z = L_.brow; swell(c, s * (EX + 0.16 * z) * k, y - out * k, s * EX * k, y - ((inn + out) / 2 + 0.035 + (o.arch || 0)) * k, s * (EX - 0.12 * z) * k, y - inn * k, 0.036 * k * (o.weight || 1)); });
    },
    mouth(c, k, kind, o = {}) {
      const w = (o.w || 1) * k, op = o.open == null ? 1 : o.open, t = o.t || 0, [, dark] = SKIN[who];
      c.save(); c.translate((o.dx || 0) * k, (0.27 + L_.lift + (o.dy || 0)) * k); c.scale(L_.mouth, L_.mouth);
      // an open mouth: the path is filled dark, with the tongue at the bottom and a soft lip round it
      const inside = (y0, y1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#2a0509'); g.addColorStop(1, '#7d1a24'); c.fillStyle = g; c.fill(); };
      const lip = () => { c.lineJoin = 'round'; c.lineWidth = 0.042 * k; c.strokeStyle = dark; c.stroke(); c.lineWidth = 0.02 * k; c.strokeStyle = INK; c.stroke(); };
      const tongue = (y, a, b) => { blob(c, 0, y, a, b, '#e2606f'); blob(c, -a * 0.25, y - b * 0.25, a * 0.4, b * 0.35, 'rgba(255,190,190,0.6)'); };
      if (kind === 'wavy') { // open, turned down, and trembling
        const j = Math.sin(t * 9) * 0.012 * k * op, h = 0.15 * k * Math.min(1.3, 0.55 + 0.45 * op), sh = () => { c.beginPath(); c.moveTo(-0.15 * w, 0.06 * k + j); c.quadraticCurveTo(-0.1 * w, -h * 0.72, 0.005 * k, -h * 0.72 - j); c.quadraticCurveTo(0.1 * w, -h * 0.72, 0.15 * w, 0.06 * k - j); c.quadraticCurveTo(0.07 * w, 0.03 * k + j, 0, 0.045 * k); c.quadraticCurveTo(-0.07 * w, 0.03 * k - j, -0.15 * w, 0.06 * k + j); };
        sh(); lip(); sh(); inside(-h * 0.7, 0.06 * k); tongue(0.012 * k, 0.065 * w, 0.028 * k);
      } else if (kind === 'smile') swell(c, -0.14 * w, -0.03 * k, 0, 0.1 * k, 0.14 * w, -0.03 * k, 0.034 * k);
      else if (kind === 'frown') swell(c, -0.13 * w, 0.045 * k, 0, -0.08 * k, 0.13 * w, 0.045 * k, 0.034 * k);
      else if (kind === 'flat') swell(c, -0.13 * w, 0, 0, 0.004 * k, 0.13 * w, 0, 0.03 * k);
      else if (kind === 'smirk') swell(c, -0.12 * w, 0.03 * k, 0.05 * w, 0.075 * k, 0.15 * w, -0.05 * k, 0.034 * k);
      else if (kind === 'pout') { swell(c, -0.09 * w, 0.04 * k, 0, -0.06 * k, 0.09 * w, 0.04 * k, 0.04 * k); swell(c, -0.045 * w, 0.075 * k, 0, 0.095 * k, 0.045 * w, 0.075 * k, 0.014 * k, dark); }
      else if (kind === 'o') { const a = 0.08 * w, b = 0.1 * k * op; c.beginPath(); c.ellipse(0, 0.01 * k, a, b, 0, 0, TAU); lip(); inside(-b, b); if (op > 0.6) tongue(0.01 * k + b * 0.6, a * 0.62, b * 0.28); }
      else if (kind === 'grin') {
        const d = 0.29 * k * op, y = -0.1 * k, a = 0.2 * w; c.beginPath(); c.moveTo(-a, y); c.quadraticCurveTo(0, y + 0.05 * k, a, y); c.bezierCurveTo(a * 0.95, y + d * 0.8, a * 0.5, y + d, 0, y + d); c.bezierCurveTo(-a * 0.5, y + d, -a * 0.95, y + d * 0.8, -a, y); c.closePath(); lip(); inside(y, y + d);
        if (op > 0.35) { tongue(y + d * 0.8, a * 0.5, d * 0.17); c.fillStyle = '#fff7ec'; c.beginPath(); c.moveTo(-a * 0.93, y + 0.012 * k); c.quadraticCurveTo(0, y + 0.055 * k, a * 0.93, y + 0.012 * k); c.quadraticCurveTo(a * 0.8, y + d * 0.3, 0, y + d * 0.36); c.quadraticCurveTo(-a * 0.8, y + d * 0.3, -a * 0.93, y + 0.012 * k); c.fill(); }
        [-1, 1].forEach(s => swell(c, s * a * 1.02, y - 0.03 * k, s * a * 1.16, y, s * a * 1.02, y + 0.035 * k, 0.012 * k, dark));
      } else if (kind === 'teeth') {
        const h = (0.105 + 0.03 * Math.abs(Math.sin(t * 26)) * op) * k, a = 0.17 * w; c.beginPath(); c.moveTo(-a, h * 0.25); c.quadraticCurveTo(-a * 0.9, -h * 0.62, 0, -h * 0.5); c.quadraticCurveTo(a * 0.9, -h * 0.62, a, h * 0.25); c.quadraticCurveTo(a * 0.8, h * 0.62, 0, h * 0.5); c.quadraticCurveTo(-a * 0.8, h * 0.62, -a, h * 0.25); c.closePath(); lip(); c.fillStyle = '#fbf1e4'; c.fill();
        c.strokeStyle = 'rgba(90,40,30,0.75)'; c.lineWidth = 0.014 * k; c.beginPath(); c.moveTo(-a * 0.94, h * 0.1); c.quadraticCurveTo(0, 0, a * 0.94, h * 0.1); [-0.55, -0.18, 0.18, 0.55].forEach(q => { c.moveTo(q * a, -h * 0.48); c.lineTo(q * a, h * 0.48); }); c.stroke();
      }
      c.restore();
    },
    blush(c, k, t, m = 1) { const g = c.globalAlpha; c.globalAlpha = g * 0.75; [-1, 1].forEach(s => pic(c, 'blush' + (t === 6 || t === 3 || t === 0 ? 1 : 0), s * (EX + 0.19 + (L_.eye - 1) * 0.12) * k, (0.15 + (L_.cheek - 1) * 0.1) * k, 0.19 * k * m * L_.cheek, 0.13 * k * m * L_.cheek, q => blob(q, 0, 0, 1, 1, radial(q, 0, 0, 0, 1, t === 6 || t === 3 || t === 0 ? [[0, 'rgba(255,150,170,0.65)'], [1, 'rgba(255,150,170,0)']] : [[0, 'rgba(240,80,70,0.7)'], [1, 'rgba(240,80,70,0)']])))); c.globalAlpha = g; },
    // a bead of water, x, y its centre and s its size
    drop(c, x, y, s, a = 1) {
      const g = c.globalAlpha; c.globalAlpha = g * a;
      pic(c, 'drop', x, y, s * 1.9, s * 1.9, q => { const p = () => { q.beginPath(); q.moveTo(0, -0.9); q.bezierCurveTo(0.12, -0.45, 0.56, -0.1, 0.56, 0.32); q.arc(0, 0.32, 0.56, 0, Math.PI); q.bezierCurveTo(-0.56, -0.1, -0.12, -0.45, 0, -0.9); };
        p(); const l = q.createLinearGradient(-0.4, -0.6, 0.4, 0.9); l.addColorStop(0, 'rgba(235,248,255,0.95)'); l.addColorStop(0.5, 'rgba(130,196,240,0.9)'); l.addColorStop(1, 'rgba(210,240,255,0.98)'); q.fillStyle = l; q.fill(); q.lineWidth = 0.1; q.strokeStyle = 'rgba(38,92,140,0.75)'; q.stroke(); blob(q, -0.2, 0.18, 0.14, 0.22, '#fff'); blob(q, 0.2, 0.55, 0.12, 0.08, 'rgba(255,255,255,0.8)'); });
      c.globalAlpha = g;
    },
    // a soft curl of steam or breath
    puff(c, x, y, s, a = 0.8, col = '255,255,255') {
      const g = c.globalAlpha; c.globalAlpha = g * clamp(a);
      pic(c, 'puff' + col, x, y, s * 1.7, s * 1.7, q => { [[0.05, 0.12, 0.62, 'rgba(90,60,45,0.34)'], [-0.4, 0.14, 0.44, 0], [0.4, 0.16, 0.42, 0], [0, -0.24, 0.52, 0], [0.05, 0.18, 0.46, 0]].forEach(([u, v, n, dk]) => blob(q, u, v, n, n, radial(q, u - n * 0.2, v - n * 0.25, 0, n * 1.1, dk ? [[0, dk], [1, 'rgba(90,60,45,0)']] : [[0, `rgba(${col},1)`], [0.55, `rgba(${col},0.85)`], [1, `rgba(${col},0)`]]))); });
      c.globalAlpha = g;
    },
    // a soft round limb ending in a mitten
    arm(c, r, x0, y0, x1, y1, col, bend = 0) {
      const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend, line = (w, q, d = 0) => { const g = c.createRadialGradient(x0 * r, y0 * r, 0.06 * r, x0 * r, y0 * r, 0.26 * r); g.addColorStop(0, q.replace(/^rgb\((.*)\)$/, 'rgba($1,0)')); g.addColorStop(1, q); c.lineWidth = w * r; c.strokeStyle = g; c.beginPath(); c.moveTo((x0 - d) * r, (y0 - d) * r); c.quadraticCurveTo((mx - d) * r, (my - d) * r, (x1 - d) * r, (y1 - d) * r); c.stroke(); };
      c.lineCap = 'round'; line(0.2, tone(col, -0.62)); line(0.15, tone(col, -0.12)); line(0.05, tone(col, 0.35), 0.025); Kit.mitt(c, x1 * r, y1 * r, 0.17 * r, col);
    },
    mitt(c, x, y, s, col) { pic(c, 'mitt' + col, x, y, s * 1.15, s * 1.15, q => { blob(q, 0, 0, 0.95, 0.95, tone(col, -0.62)); blob(q, 0, 0, 0.83, 0.83, radial(q, -0.28, -0.34, 0.05, 1.15, [[0, tone(col, 0.55)], [0.4, tone(col, 0.05)], [1, tone(col, -0.45)]])); }); },
    legs(c, r, ph, col, o = {}) {
      const y0 = o.y == null ? 0.7 : o.y, st = o.stride == null ? 0.42 : o.stride; c.lineCap = 'round';
      [0, Math.PI].forEach(q => {
        const x0 = (q ? 0.2 : -0.2) * r, x1 = x0 + Math.sin(ph + q) * r * st, y1 = r * (1.2 - Math.max(0, Math.cos(ph + q)) * 0.2);
        [[0.19, -0.62], [0.14, -0.15]].forEach(([w, f]) => { c.lineWidth = w * r; c.strokeStyle = tone(col, f); c.beginPath(); c.moveTo(x0, r * y0); c.lineTo(x1, y1); c.stroke(); });
        pic(c, 'foot' + col, x1 + r * 0.08, y1, r * 0.23, r * 0.23, n => { blob(n, 0, 0, 0.95, 0.62, tone(col, -0.62)); blob(n, 0, -0.02, 0.84, 0.5, radial(n, -0.2, -0.25, 0.05, 1.1, [[0, tone(col, 0.45)], [0.5, col], [1, tone(col, -0.4)]])); });
      });
    },
  };

  // The faces everyone shares, for moods a character has no face of its own for.
  function face(c, t, r, f) {
    const P = Art.FACE[t], k = P.k * r, mood = f.mood || 'scared', L = { lx: f.lx, ly: f.ly, blink: f.blink }; who = t;
    c.save(); c.translate(P.x * r, P.y * r);
    if (!(Produce.newBody && (t === 4 || t === 5 || t === 0 && mood === 'scared') && ['scared', 'hide', 'freeze'].includes(mood)) && Cast.face(c, t, k, mood, f)) { c.restore(); return; }
    Kit.blush(c, k, t, mood === 'happy' ? 1.25 : 1);
    if (mood === 'happy') { Kit.shut(c, k, 'happy'); Kit.brows(c, k, 0.3, 0.26, { arch: 0.04 }); Kit.mouth(c, k, 'grin'); }
    else if (mood === 'squeeze') { Kit.shut(c, k, 'tight'); Kit.brows(c, k, 0.24, 0.24); Kit.mouth(c, k, 'teeth', { open: 0 }); }
    else if (mood === 'shock') { Kit.wide(c, k, { ...L, size: 1.08 }); Kit.brows(c, k, 0.34, 0.3, { arch: 0.06 }); Kit.mouth(c, k, 'o'); }
    else if (mood === 'freeze') { Kit.wide(c, k, { size: 1.12, ly: -0.6, pupil: 0.85 }); Kit.brows(c, k, 0.36, 0.28); Kit.mouth(c, k, 'flat'); const q = (f.t || 0) * 0.4 % 1; Kit.drop(c, 0.52 * k, (-0.25 + q * 0.3) * k, 0.06 * k, 0.9); }
    else if (mood === 'phew') { Kit.shut(c, k, 'rest'); Kit.brows(c, k, 0.32, 0.24); Kit.mouth(c, k, 'o', { open: 0.5, w: 0.7 }); const p = (f.t || 0) * 1.3 % 1; Kit.puff(c, (0.22 + p * 0.25) * k, 0.32 * k, (0.05 + p * 0.07) * k, 1 - p); }
    else if (mood === 'cry') { Kit.stream(c, k, f.t || 0); Kit.shut(c, k, 'tight'); Kit.brows(c, k, 0.34, 0.2); Kit.mouth(c, k, 'wavy', { t: (f.t || 0) * 2, open: 1.5, w: 1.1 }); }
    else if (mood === 'chatter') { Kit.wide(c, k, { ...L, pupil: 1.2 }); Kit.brows(c, k, 0.33, 0.22); Kit.mouth(c, k, 'teeth', { t: f.t }); }
    else if (mood === 'hide') { Kit.wide(c, k, { lx: Math.sin((f.t || 0) * 0.9) > 0 ? 0.9 : -0.9, squint: 0.35, pupil: 1.2 }); Kit.brows(c, k, 0.32, 0.22); Kit.mouth(c, k, 'pout', { w: 0.8 }); }
    else if (mood === 'sleep') { Kit.shut(c, k, 'rest'); Kit.brows(c, k, 0.26, 0.2); Kit.mouth(c, k, 'smile', { w: 0.7 }); }
    else if (mood === 'hope') { Kit.eyes(c, k, { ...L, size: 1.06, star: true }); Kit.brows(c, k, 0.32, 0.26, { arch: 0.05 }); Kit.mouth(c, k, 'smile'); }
    else { Kit.eyes(c, k, { ...L, water: true, dx: (f.wob || 0) * Math.sin((f.t || 0) * 47) * 0.012 }); Kit.brows(c, k, 0.36, 0.22); Kit.mouth(c, k, 'wavy', { t: f.t }); if (f.tear) { const q = f.t * 0.5 % 1; Kit.drop(c, -0.4 * k, (0.08 + q * 0.28) * k, 0.055 * k, 1 - q * 0.6); } }
    if (f.sweat) Kit.drop(c, 0.54 * k, -0.3 * k, 0.065 * k, 0.95);
    c.restore();
  }
  // tears pouring from both eyes
  Kit.stream = (c, k, t, o = {}) => both(o, s => {
    const x = s * (EX + 0.05) * k, y = (EY + 0.05) * k, b = y + 0.46 * k * (o.len || 1), n = Math.sin(t * 11 + s) * 0.012 * k; const g = c.createLinearGradient(x - 0.07 * k, 0, x + 0.07 * k, 0); g.addColorStop(0, 'rgba(120,190,236,0.92)'); g.addColorStop(0.4, 'rgba(240,250,255,0.95)'); g.addColorStop(1, 'rgba(96,168,220,0.92)');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - 0.06 * k, y); c.quadraticCurveTo(x - 0.03 * k + n, (y + b) / 2, x - 0.075 * k, b); c.quadraticCurveTo(x, b + 0.07 * k, x + 0.075 * k, b); c.quadraticCurveTo(x + 0.05 * k - n, (y + b) / 2, x + 0.06 * k, y); c.fill();
    for (let i = 0; i < 2; i++) { const q = (t * 1.5 + i * 0.5 + (s > 0 ? 0.3 : 0)) % 1; blob(c, x + n, y + (b - y) * q, 0.018 * k, 0.03 * k, 'rgba(255,255,255,0.9)'); }
  });
  return { look, get EX() { return EX; }, get EY() { return EY; }, Kit, face, swell, pic, radial, blob, tone, SKIN, set who(t) { who = t; } };
})();
