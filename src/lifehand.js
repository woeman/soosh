/* ===== Life hand: the chef's sleepy hand and sleeve, painted to match the 3D chef. Same shapes and poses as in art.js, which keeps each one as a picture. ===== */
const LifeHand = (() => {
  const TAU = Math.PI * 2;
  // light or shade creeping in from the edge of a shape: many thin see-through strokes, shifted away from the light
  function edge(c, path, w, col, a, dx = 0, dy = 0) {
    c.save(); path(); c.clip(); c.translate(dx, dy); c.strokeStyle = col; const g = c.globalAlpha, n = 12;
    for (let i = 1; i <= n; i++) { c.globalAlpha = g * a / n * 1.7; c.lineWidth = w * 2 * i / n; path(); c.stroke(); } c.restore();
  }
  const spot = (c, x, y, a, b, rot, col, al) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, b / a); const g = c.createRadialGradient(0, 0, 0, 0, 0, a); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(0, 0, a, 0, TAU); c.fill(); c.restore(); };
  // a fine crease with a lit lower lip
  function crease(c, u, x0, y0, cx, cy, x1, y1, a = 0.5, w = 0.022) { [['255,226,196', 0.022, a * 0.7], ['104,48,26', 0, a]].forEach(([col, d, al]) => { c.strokeStyle = `rgba(${col},${al})`; c.lineWidth = w * u; c.beginPath(); c.moveTo(x0, y0 + d * u); c.quadraticCurveTo(cx, cy + d * u, x1, y1 + d * u); c.stroke(); }); }
  function pores(c, u, x0, y0, w, h) { const R = Logic.mulberry(5); for (let i = 0; i < 150; i++) { c.fillStyle = i % 2 ? 'rgba(120,58,34,0.09)' : 'rgba(255,232,206,0.12)'; c.beginPath(); c.arc(x0 + R() * w, y0 + R() * h, u * (0.008 + R() * 0.014), 0, TAU); c.fill(); } }

  function hand(c, u, pose) {
    const parts = Art.handParts(u, pose), palm = () => Art.palmPath(c, u); c.lineCap = c.lineJoin = 'round';
    const each = (p, fn) => { c.save(); c.translate(p.x, p.y); c.rotate(p.a); fn(() => Art.fingerPath(c, p)); c.restore(); };
    // a thin dark rim keeps it clear of the wood
    c.strokeStyle = '#6b3520'; c.lineWidth = u * 0.045; parts.forEach(p => each(p, path => { path(); c.stroke(); })); palm(); c.stroke();
    parts.forEach(p => each(p, path => {
      const w = p.w, L = p.len, g = c.createLinearGradient(-w * 0.5, 0, w * 0.55, 0); g.addColorStop(0, '#d99c74'); g.addColorStop(0.32, '#f0bd95'); g.addColorStop(0.7, '#d4946b'); g.addColorStop(1, '#9e5c3c');
      path(); c.fillStyle = g; c.fill(); edge(c, path, w * 0.36, '#8a4427', 0.75, -w * 0.05, -w * 0.05);
      c.save(); path(); c.clip();
      spot(c, 0, L - w * 0.32, w * 0.6, w * 0.55, 0, '214,92,74', 0.42); spot(c, 0, L * 0.45, w * 0.5, w * 0.36, 0, '206,104,78', 0.3); spot(c, -w * 0.12, L * 0.2, w * 0.2, L * 0.24, 0, '255,232,205', 0.5); spot(c, -w * 0.12, L * 0.68, w * 0.17, L * 0.13, 0, '255,232,205', 0.4);
      [-0.045, 0, 0.05].forEach((d, i) => crease(c, u, -w * (0.27 - Math.abs(i - 1) * 0.07), L * (0.44 + d), 0, L * (0.47 + d * 1.3), w * (0.27 - Math.abs(i - 1) * 0.07), L * (0.44 + d), 0.42));
      crease(c, u, -w * 0.2, L * 0.72, 0, L * 0.735, w * 0.2, L * 0.72, 0.25); pores(c, u, -w * 0.5, 0, w, L);
      // the nail, seated in its skin
      const n = w * 0.25, y = L - w * 0.32, nail = () => Art.rr(c, -n, y - n * 1.25, n * 2, n * 2.4, n * 0.92); c.strokeStyle = 'rgba(120,52,34,0.55)'; c.lineWidth = u * 0.03; nail(); c.stroke();
      const q = c.createLinearGradient(0, y - n * 1.2, 0, y + n * 1.2); q.addColorStop(0, '#f6cdbf'); q.addColorStop(0.55, '#eeb2a2'); q.addColorStop(0.82, '#eeb2a2'); q.addColorStop(0.9, '#fff0e2'); c.fillStyle = q; nail(); c.fill(); spot(c, -n * 0.3, y - n * 0.3, n * 0.35, n * 0.8, 0.1, '255,255,255', 0.75);
      c.restore();
    }));
    const g = c.createRadialGradient(-0.3 * u, -1.55 * u, 0.1 * u, 0, -1.35 * u, 1.05 * u); g.addColorStop(0, '#f2c29a'); g.addColorStop(0.5, '#e0a67d'); g.addColorStop(1, '#ab6844'); palm(); c.fillStyle = g; c.fill();
    c.save(); palm(); c.clip(); edge(c, palm, 0.2 * u, '#8a4427', 0.5, -0.04 * u, -0.03 * u);
    // tendons fanning from the wrist, rosy knuckles, one vein
    [-0.56, 0, 0.56].forEach((x, k) => { const y = k === 1 ? -1.05 : -1.12; spot(c, x * 0.62 * u, -1.5 * u, 0.09 * u, 0.42 * u, -x * 0.5, '255,230,204', 0.34); spot(c, (x * 0.62 + 0.13) * u, -1.48 * u, 0.09 * u, 0.4 * u, -x * 0.5, '120,60,36', 0.2);
      spot(c, x * u, y * u, 0.27 * u, 0.22 * u, 0, '205,88,68', 0.45); spot(c, (x - 0.05) * u, (y - 0.07) * u, 0.13 * u, 0.09 * u, 0, '255,236,214', 0.6); crease(c, u, (x - 0.1) * u, (y + 0.01) * u, x * u, (y + 0.05) * u, (x + 0.1) * u, (y + 0.01) * u, 0.45); });
    spot(c, 0.28 * u, -1.62 * u, 0.05 * u, 0.3 * u, 0.5, '86,104,120', 0.22); pores(c, u, -0.85 * u, -2.1 * u, 1.7 * u, 1.3 * u);
    crease(c, u, -0.74 * u, -1.62 * u, -0.54 * u, -1.48 * u, -0.78 * u, -1.24 * u, 0.55, 0.03); [-0.3, 0.3].forEach(x => { spot(c, x * u, -0.86 * u, 0.06 * u, 0.13 * u, 0, '96,40,22', 0.6); });
    spot(c, 0, -2.02 * u, 0.95 * u, 0.24 * u, 0, '70,32,20', 0.6); c.restore();
  }

  function sleeve(c, u, len) {
    const top = -2.1 - len - 0.5, R = Logic.mulberry(9), arm = () => { c.beginPath(); c.moveTo(-0.72 * u, -2.05 * u); let y = -2.05, k = 0; const l = []; while (y > top) { l.push([y, (0.8 + (k++ % 2 ? 0.05 : -0.02))]); y -= 0.46; } l.forEach(([v, w]) => c.quadraticCurveTo(-(w + 0.05) * u, (v - 0.23) * u, -w * u, (v - 0.46) * u)); l.reverse().forEach(([v, w]) => { c.lineTo(w * u, (v - 0.46) * u); c.quadraticCurveTo((w + 0.05) * u, (v - 0.23) * u, w * u, v * u); }); c.closePath(); };
    const cloth = () => { const g = c.createLinearGradient(-0.85 * u, 0, 0.85 * u, 0); g.addColorStop(0, '#cdbda6'); g.addColorStop(0.25, '#f7efe0'); g.addColorStop(0.55, '#e9dcc6'); g.addColorStop(1, '#a08a72'); return g; };
    c.lineJoin = c.lineCap = 'round'; arm(); c.strokeStyle = '#7d6853'; c.lineWidth = u * 0.03; c.stroke(); c.fillStyle = cloth(); c.fill(); c.save(); arm(); c.clip();
    for (let y = -2.5, k = 0; y > top; y -= 0.3, k++) { const s = k % 2 ? 1 : -1, x = s * (0.3 + R() * 0.2) * u, a = s * (0.18 + R() * 0.2), w = (0.55 + R() * 0.3) * u; spot(c, x, y * u, w, 0.09 * u, a, '92,68,48', 0.42); spot(c, x - 0.04 * u, (y - 0.1) * u, w * 0.9, 0.07 * u, a, '255,252,242', 0.75); }
    spot(c, 0, -2.42 * u, 0.95 * u, 0.2 * u, 0, '70,48,34', 0.5); c.restore();
    const cuff = () => Art.rr(c, -0.86 * u, -2.34 * u, 1.72 * u, 0.46 * u, 0.15 * u); cuff(); c.strokeStyle = '#7d6853'; c.stroke(); c.fillStyle = cloth(); c.fill(); edge(c, cuff, 0.09 * u, '#6e563f', 0.5, -0.02 * u, -0.03 * u);
    c.save(); cuff(); c.clip(); c.fillStyle = '#2f3d68'; c.fillRect(-u, -2.04 * u, 2 * u, 0.06 * u); c.fillStyle = 'rgba(80,58,42,0.45)'; for (let x = -0.8; x < 0.82; x += 0.075) c.fillRect(x * u, -2.27 * u, 0.04 * u, 0.012 * u); spot(c, -0.35 * u, -2.2 * u, 0.4 * u, 0.09 * u, 0, '255,255,250', 0.7); c.restore();
  }
  return { hand, sleeve };
})();
