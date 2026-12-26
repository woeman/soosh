/* ===== The back garden, where freed veg go to live. Every level cleared is one bed, and every bed melts a circle of
   spring into the snow. It borrows the kitchen's renderer, chef and props (scenes.js). Without 3D it's painted flat.
   window.Garden: prepare, arrive (after a level), visit (from the title), show (watch it play), skip. ===== */
import * as THREE from 'three';

const canvas = document.getElementById('three'), $ = id => document.getElementById(id);
const sfx = (n, a) => { try { window.Sfx && window.Sfx[n] && window.Sfx[n](a); } catch (e) {} };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, seg = (t, a, b) => smooth((t - a) / (b - a));
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const mul = s => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

let saved = [], N = 0, visitN = 1; // saved: { stars, kinds: [who, friend] } for each bed (beds.js)

// ---------- where things are, in metres: the house is at z = 0 and the garden steps down towards you ----------
const DOOR = { x: -0.85, w: 0.98, h: 2.02 }, WIN = { x: 0.92, y: 1.42, w: 1.25, h: 0.95 };
const ROW = 0.92, Z0 = 1.75, DROP = 0.3, PER = 4;
const rowZ = k => Z0 + k * ROW;
const riser = t => rowZ(t * 2 + 1) + 0.47;
const pathX = z => -0.2 - 0.6 * Math.cos((z - 0.9) * 0.52);
const terrace = z => { const f = (z - Z0 - ROW - 0.47) / (2 * ROW), i = Math.floor(f); return z < riser(0) - 0.2 ? 0 : (i + smooth((z - riser(i)) / 0.16)); };
const vnoise = (() => { const p = new Float32Array(4096); const r = mul(3); for (let i = 0; i < 4096; i++) p[i] = r(); const h = (x, y) => p[((x * 37 + y * 101) % 4096 + 4096) % 4096]; return (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j); return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v); }; })();
function baseY(x, z) {
  let y = -DROP * Math.max(0, terrace(z));
  const ax = Math.abs(x);
  y += (vnoise(x * 1.1 + 9, z * 1.1) - 0.5) * 0.12 + (vnoise(x * 3.1, z * 3.1 + 40) - 0.5) * 0.035;
  if (ax > 2.6) y += (ax - 2.6) * 0.16 + (vnoise(x * 0.7, z * 0.6) - 0.3) * 0.5 * smooth((ax - 2.6) / 1.4);
  const p = Math.abs(x - pathX(z)); y -= 0.045 * (1 - smooth((p - 0.16) / 0.2));
  return y;
}
const plots = [];
function plotAt(i) {
  const k = Math.floor(i / PER), r = mul(i * 131 + 17), side = [1, -1, 1, -1][i % PER], far = i % PER > 1;
  const z = rowZ(k) + (far ? -0.16 : 0.08) + (r() - 0.5) * 0.18, x = pathX(z) + side * ((far ? 1.55 : 0.74) + (r() - 0.5) * 0.14);
  const L = saved[i];
  return { i, x, z, y: baseY(x, z), r: 0.5 + r() * 0.07, side, stars: L.stars, kinds: L.kinds, seed: r(), g: 1 };
}

// ---------- pictures drawn in code ----------
const ctex = (w, h, draw, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
function noiseTex() { // tileable cloudy noise: r broad, g fine, b speckle
  const S = 256, d = new Uint8Array(S * S * 4), r = mul(11), oct = [8, 16, 32, 64, 128].map(n => ({ n, g: Float32Array.from({ length: n * n }, r) }));
  const at = (o, x, y) => { const fx = x * o.n / S, fy = y * o.n / S, i = Math.floor(fx), j = Math.floor(fy), u = smooth(fx - i), v = smooth(fy - j), n = o.n, g = o.g, i1 = (i + 1) % n, j1 = (j + 1) % n; return lerp(lerp(g[j * n + i], g[j * n + i1], u), lerp(g[j1 * n + i], g[j1 * n + i1], u), v); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = oct.map(o => at(o, x, y)), k = (y * S + x) * 4; d[k] = 255 * (a[0] * 0.5 + a[1] * 0.3 + a[2] * 0.2); d[k + 1] = 255 * (a[2] * 0.4 + a[3] * 0.35 + a[4] * 0.25); d[k + 2] = 255 * r(); d[k + 3] = 255; }
  const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// one sheet for everything flat: 7 veg x 7 moods, then leaves, flowers and little signs
const MOODS = ['sleep', 'happy', 'hope', 'hide', 'shock', 'phew', 'freeze'], COLS = 8, ROWS = 10;
const CELL = 192, EX = { fern: [7, 0], broad: [7, 1], vine: [7, 2], dai: [7, 3], pink: [7, 4], bell: [7, 5], plum: [7, 6], z: [0, 7], heart: [1, 7], puff: [2, 7], note: [3, 7], q: [4, 7], bang: [5, 7], glow: [6, 7], petal: [7, 7], print: [0, 8], clover: [1, 8], bush: [2, 8], shieldA: [3, 8], shieldB: [4, 8], soft: [5, 8], hole: [6, 8], shrub: [7, 8], lemonleaf: [0, 9], aubleaf: [1, 9], mound: [2, 9] };
function sheet() {
  const c = document.createElement('canvas'); c.width = COLS * CELL; c.height = ROWS * CELL; const x = c.getContext('2d'), R = CELL * 0.33, h = CELL / 2, rnd = mul(5);
  const at = (cx, cy, f) => { x.save(); x.beginPath(); x.rect(cx * CELL, cy * CELL, CELL, CELL); x.clip(); x.translate(cx * CELL + h, cy * CELL + h); f(); x.restore(); };
  for (let t = 0; t < 7; t++) MOODS.forEach((m, k) => at(k, t, () => Art.piece(x, t, 0, R, { mood: m, t: 0.3, sweat: m === 'freeze' })));
  const lf = (len, wid, ang, a, b, vein = 1) => { x.save(); x.rotate(ang); const g = x.createLinearGradient(-wid, 0, wid, -len); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(wid, -len * 0.25, wid * 0.9, -len * 0.75, 0, -len); x.bezierCurveTo(-wid * 0.9, -len * 0.75, -wid, -len * 0.25, 0, 0); x.fill(); if (vein) { x.strokeStyle = 'rgba(225,255,190,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -len * 0.9); for (let k = 1; k < 5; k++) { const y = -len * k * 0.17; x.moveTo(0, y); x.lineTo(wid * 0.55, y - len * 0.12); x.moveTo(0, y); x.lineTo(-wid * 0.55, y - len * 0.12); } x.stroke(); } x.restore(); };
  at(...EX.fern, () => { x.translate(0, h * 0.96); for (let k = -4; k <= 4; k++) { x.save(); x.rotate(k * 0.2); const L = h * (1.75 - Math.abs(k) * 0.13); x.strokeStyle = k % 2 ? '#3f8a36' : '#59a944'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(k * 3, -L * 0.5, k * 5, -L); x.stroke(); for (let j = 3; j < 11; j++) { const y = -L * j / 11, w = (12 - j) * 2.3; x.lineWidth = 3.4; x.beginPath(); x.moveTo(k * 5 * j / 11, y); x.lineTo(k * 5 * j / 11 + w, y - 11); x.moveTo(k * 5 * j / 11, y); x.lineTo(k * 5 * j / 11 - w, y - 11); x.stroke(); } x.restore(); } });
  at(...EX.broad, () => { x.translate(0, h * 0.96); [-0.95, 0.95, -0.5, 0.5, 0].forEach((a, k) => lf(h * (1.35 + k * 0.08), h * 0.33, a, k % 2 ? '#2f7a35' : '#3a8a3a', k % 2 ? '#77bd52' : '#8fce5e')); });
  at(...EX.aubleaf, () => { x.translate(0, h * 0.96); [-1.1, 1.1, -0.6, 0.6, 0.08].forEach((a, k) => lf(h * (1.3 + k * 0.09), h * 0.36, a, '#2b5f45', k % 2 ? '#6aa063' : '#7fb56c')); [-0.42, 0.5].forEach(a => { x.save(); x.rotate(a); x.translate(0, -h * 1.15); for (let k = 0; k < 5; k++) { x.rotate(TAU / 5); x.fillStyle = '#b48af0'; x.beginPath(); x.ellipse(0, -12, 9, 14, 0, 0, 7); x.fill(); } x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill(); x.restore(); }); });
  at(...EX.lemonleaf, () => { x.translate(0, h * 0.96); x.strokeStyle = '#5d4329'; x.lineWidth = 7; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -h); x.stroke(); for (let k = 0; k < 26; k++) { x.save(); x.translate((rnd() - 0.5) * h * 1.15, -h * (0.7 + rnd() * 0.8)); lf(h * 0.42, h * 0.13, rnd() * 6.3, '#2c6d30', '#86c656', 0); x.restore(); } for (let k = 0; k < 6; k++) { x.save(); x.translate((rnd() - 0.5) * h, -h * (0.7 + rnd() * 0.8)); for (let j = 0; j < 5; j++) { x.rotate(TAU / 5); x.fillStyle = '#fffaf0'; x.beginPath(); x.ellipse(0, -7, 5, 8, 0, 0, 7); x.fill(); } x.fillStyle = '#ffcf40'; x.beginPath(); x.arc(0, 0, 4, 0, 7); x.fill(); x.restore(); } });
  at(...EX.vine, () => { x.translate(0, h * 0.96); x.strokeStyle = '#4b8d38'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); for (let k = 0; k < 40; k++) x.lineTo(Math.sin(k * 0.32) * h * 0.3, -k * h * 0.047); x.stroke(); for (let k = 0; k < 11; k++) { x.save(); x.translate(Math.sin(k * 1.17) * h * 0.3, -h * (0.12 + k * 0.165)); x.rotate(k % 2 ? 0.9 : -0.9); lf(h * 0.44, h * 0.24, 0, '#2f7a35', '#8ccc58'); x.restore(); } [[0.3, -1.2], [-0.32, -0.75], [0.05, -1.65]].forEach(([a, b]) => { x.save(); x.translate(a * h, b * h); for (let k = 0; k < 5; k++) { x.rotate(TAU / 5); x.fillStyle = '#ffd23c'; x.beginPath(); x.ellipse(0, -9, 7, 11, 0, 0, 7); x.fill(); } x.restore(); }); });
  const flower = (n, r, w, a, b, mid, y0 = 0) => { x.strokeStyle = '#4b8d38'; x.lineWidth = 6; x.beginPath(); x.moveTo(0, h); x.quadraticCurveTo(10, h * 0.4, 0, y0); x.stroke(); lf(0, 0, 0, '#000', '#000', 0); x.save(); x.translate(4, h * 0.65); lf(h * 0.55, h * 0.14, 1, '#2f7a35', '#8ccc58', 0); x.restore(); x.translate(0, y0); for (let k = 0; k < n; k++) { x.rotate(TAU / n); const g = x.createLinearGradient(0, 0, 0, -r); g.addColorStop(0, b); g.addColorStop(1, a); x.fillStyle = g; x.beginPath(); x.ellipse(0, -r * 0.6, w, r * 0.5, 0, 0, 7); x.fill(); } x.fillStyle = mid; x.beginPath(); x.arc(0, 0, r * 0.26, 0, 7); x.fill(); };
  at(...EX.dai, () => flower(11, h * 0.62, h * 0.12, '#ffffff', '#e8e2f5', '#ffc52e', -h * 0.3));
  at(...EX.pink, () => flower(6, h * 0.6, h * 0.23, '#ffc0d4', '#f0688f', '#fff0a8', -h * 0.3));
  at(...EX.bell, () => flower(5, h * 0.56, h * 0.2, '#a9bcff', '#5b6ee0', '#fff7c4', -h * 0.3));
  at(...EX.plum, () => { for (let k = 0; k < 5; k++) { x.rotate(TAU / 5); const g = x.createLinearGradient(0, 0, 0, -h * 0.8); g.addColorStop(0, '#f26f9c'); g.addColorStop(1, '#ffe3ec'); x.fillStyle = g; x.beginPath(); x.ellipse(0, -h * 0.46, h * 0.34, h * 0.4, 0, 0, 7); x.fill(); } x.strokeStyle = '#ffe9a0'; x.lineWidth = 4; for (let k = 0; k < 9; k++) { x.rotate(TAU / 9); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -h * 0.3); x.stroke(); } });
  at(...EX.petal, () => { x.rotate(0.5); x.fillStyle = '#ffd0de'; x.beginPath(); x.ellipse(0, 0, h * 0.3, h * 0.6, 0, 0, 7); x.fill(); });
  const word = (s, col) => { x.font = `700 ${CELL * 0.62}px Fredoka, 'Trebuchet MS', sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 16; x.lineJoin = 'round'; x.strokeStyle = 'rgba(30,34,70,.85)'; x.strokeText(s, 0, 4); x.fillStyle = col; x.fillText(s, 0, 4); };
  at(...EX.z, () => word('z', '#fff3d6')); at(...EX.note, () => word('\u266A', '#ffe08a')); at(...EX.q, () => word('?', '#ffffff')); at(...EX.bang, () => word('!', '#ff9f7a'));
  at(...EX.heart, () => { x.fillStyle = '#ff8fa6'; x.beginPath(); x.moveTo(0, h * 0.55); x.bezierCurveTo(-h * 1.1, -h * 0.1, -h * 0.5, -h * 0.8, 0, -h * 0.22); x.bezierCurveTo(h * 0.5, -h * 0.8, h * 1.1, -h * 0.1, 0, h * 0.55); x.fill(); });
  const rad = (a, col) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, h * 0.98); a.forEach(([p, v]) => g.addColorStop(p, `rgba(${col},${v})`)); x.fillStyle = g; x.fillRect(-h, -h, CELL, CELL); };
  at(...EX.glow, () => rad([[0, 1], [0.12, 0.6], [0.4, 0.16], [1, 0]], '255,190,110')); at(...EX.soft, () => rad([[0, 0.9], [0.5, 0.35], [1, 0]], '255,255,255'));
  at(...EX.puff, () => { x.beginPath(); for (let k = 0; k < 9; k++) x.lineTo(Math.cos(k * 0.7) * h * (0.5 + rnd() * 0.35), Math.sin(k * 0.7) * h * (0.5 + rnd() * 0.35)); x.fillStyle = '#4a2c1a'; x.fill(); x.beginPath(); x.ellipse(-h * 0.15, -h * 0.2, h * 0.3, h * 0.2, 0.4, 0, 7); x.fillStyle = '#7a5032'; x.fill(); }); at(...EX.print, () => rad([[0, 0.75], [0.5, 0.5], [1, 0]], '58,82,140')); at(...EX.hole, () => rad([[0, 1], [0.62, 0.95], [1, 0]], '24,15,12'));
  at(...EX.clover, () => { for (let k = 0; k < 16; k++) { x.save(); x.translate((rnd() - 0.5) * h * 1.3, h * (0.95 - rnd() * 0.75)); const s = 0.6 + rnd() * 0.5; for (let j = 0; j < 3; j++) { x.rotate(TAU / 3); x.fillStyle = ['#4d9a3e', '#6db850', '#3c8436'][k % 3]; x.beginPath(); x.ellipse(0, -13 * s, 11 * s, 13 * s, 0, 0, 7); x.fill(); } x.restore(); } });
  // the soil heaped up in front of whoever is tucked in
  at(...EX.mound, () => { const g = x.createLinearGradient(0, h * 0.35, 0, h); g.addColorStop(0, '#6b442b'); g.addColorStop(1, '#3a2114'); x.fillStyle = g; x.beginPath(); x.moveTo(-h * 0.98, h); for (let k = 0; k <= 24; k++) { const u = k / 24; x.lineTo((u * 2 - 1) * h * 0.96, h * (1 - Math.pow(Math.sin(u * Math.PI), 0.7) * 0.46) - rnd() * 5); } x.lineTo(h * 0.98, h); x.fill(); for (let k = 0; k < 46; k++) { const u = rnd() * 2 - 1, y = h * (0.98 - rnd() * 0.36 * (1 - u * u)); x.fillStyle = k % 3 ? 'rgba(134,90,58,.75)' : 'rgba(35,18,10,.6)'; x.beginPath(); x.ellipse(u * h * 0.8, y, 3 + rnd() * 5, 2 + rnd() * 3, rnd() * 3, 0, 7); x.fill(); } });
  // the avocado that never manages to dig in, with two leaves held in front of it
  at(...EX.shieldA, () => { Art.piece(x, 2, 0, R, { mood: 'freeze', t: 0.3, sweat: true }); x.translate(0, R * 0.95); lf(R * 1.0, R * 0.36, -0.42, '#2f7a35', '#8fce5e'); lf(R * 1.0, R * 0.36, 0.42, '#3a8a3a', '#8fce5e'); });
  at(...EX.shieldB, () => { Art.piece(x, 2, 0, R, { mood: 'hide', t: 0.3 }); x.translate(0, R * 0.95); lf(R * 0.75, R * 0.33, -0.9, '#2f7a35', '#8fce5e'); lf(R * 0.75, R * 0.33, 0.9, '#3a8a3a', '#8fce5e'); });
  at(...EX.shrub, () => { for (let k = 0; k < 90; k++) { const a = rnd() * Math.PI, d = Math.sqrt(rnd()) * h * 0.72; x.save(); x.translate(Math.cos(a) * d, h * 0.9 - Math.sin(a) * d * 1.5); lf(h * 0.3, h * 0.1, rnd() * 6.3, '#17402f', rnd() < 0.4 ? '#4f8f55' : '#2f6b45', 0); x.restore(); } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  // rounded shading for the seven bodies, so lamplight and moonlight wrap around them
  const S = 64, nc = document.createElement('canvas'); nc.width = COLS * S; nc.height = ROWS * S; const nx = nc.getContext('2d', { willReadFrequently: true }); nx.fillStyle = 'rgb(128,128,255)'; nx.fillRect(0, 0, nc.width, nc.height);
  const tmp = document.createElement('canvas'); tmp.width = tmp.height = S; const tx = tmp.getContext('2d', { willReadFrequently: true });
  for (let k = 0; k < 7; k++) {
    tx.setTransform(1, 0, 0, 1, 0, 0); tx.clearRect(0, 0, S, S); tx.translate(S / 2, S / 2); Art.BODY[k](tx, S * 0.33);
    const im = tx.getImageData(0, 0, S, S); let a = new Float32Array(S * S); const m = new Float32Array(S * S); for (let i = 0; i < S * S; i++) a[i] = m[i] = im.data[i * 4 + 3] / 255;
    for (let p = 0; p < 26; p++) { const b = new Float32Array(S * S); for (let y = 1; y < S - 1; y++) for (let q = 1; q < S - 1; q++) { const i = y * S + q; b[i] = m[i] * (a[i] * 0.2 + (a[i - 1] + a[i + 1] + a[i - S] + a[i + S]) * 0.2); } a = b; }
    for (let y = 1; y < S - 1; y++) for (let q = 1; q < S - 1; q++) { const i = y * S + q, H = j => Math.sqrt(a[j]) * 15, dx = H(i - 1) - H(i + 1), dy = H(i + S) - H(i - S), l = Math.hypot(dx, dy, 2); im.data[i * 4] = 128 + 127 * dx / l; im.data[i * 4 + 1] = 128 - 127 * -dy / l; im.data[i * 4 + 2] = 128 + 254 / l; im.data[i * 4 + 3] = 255; }
    for (let c2 = 0; c2 < 7; c2++) nx.putImageData(im, c2 * S, k * S); if (k === 2) { nx.putImageData(im, EX.shieldA[0] * S, EX.shieldA[1] * S); nx.putImageData(im, EX.shieldB[0] * S, EX.shieldB[1] * S); }
  }
  const n = new THREE.CanvasTexture(nc); return [t, n];
}
function wedgeTex() { // the light from the open door, with the chef's long shadow in the green channel
  return ctex(256, 512, (x, w, h) => {
    const im = x.createImageData(w, h), s = document.createElement('canvas'); s.width = w; s.height = h; const g = s.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.filter = 'blur(5px)'; const c = w / 2; // feet at the top of the picture (the door), head far away
    g.fillRect(c - 27, 0, 20, 150); g.fillRect(c + 7, 0, 20, 150); g.beginPath(); g.moveTo(c - 32, 110); g.lineTo(c - 44, 285); g.quadraticCurveTo(c, 325, c + 44, 285); g.lineTo(c + 32, 110); g.fill();
    g.fillRect(c - 60, 130, 15, 150); g.fillRect(c + 45, 130, 15, 150); g.fillRect(c - 10, 290, 20, 40); g.beginPath(); g.ellipse(c, 352, 25, 40, 0, 0, 7); g.fill(); g.fillRect(c - 29, 352, 58, 14); g.fillRect(c + 25, 350, 20, 8);
    const sd = g.getImageData(0, 0, w, h).data;
    for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) { const u = Math.abs(q / w - 0.5) * 2, v = y / h, k = (y * w + q) * 4, soft = 0.03 + v * 0.3; im.data[k] = 255 * (1 - smooth((u - (0.72 - soft)) / (soft * 1.6))) * Math.pow(1 - v, 1.15); im.data[k + 1] = sd[k]; im.data[k + 3] = 255; }
    x.putImageData(im, 0, 0);
  }, false);
}
const texNoren = () => ctex(384, 200, (x, w, h) => { x.fillStyle = '#26366b'; x.fillRect(0, 0, w, h); const r = mul(8); for (let k = 0; k < 1500; k++) { x.fillStyle = `rgba(${k % 3 ? '255,255,255' : '0,0,20'},${r() * 0.08})`; k % 2 ? x.fillRect(r() * w, 0, 1, h) : x.fillRect(0, r() * h, w, 1); } x.strokeStyle = 'rgba(238,230,212,.8)'; x.lineWidth = 4; for (let c = -1; c < 7; c++) for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(c * 64 + 32, 200, 28 - k * 9, Math.PI, TAU); x.stroke(); } x.fillStyle = '#eee6d4'; x.beginPath(); x.moveTo(w / 2 - 24, 62); x.quadraticCurveTo(w / 2, 48, w / 2 + 24, 62); x.quadraticCurveTo(w / 2 + 12, 115, w / 2, 138); x.quadraticCurveTo(w / 2 - 12, 115, w / 2 - 24, 62); x.fill(); [-0.5, 0, 0.5].forEach(a => { x.save(); x.translate(w / 2, 58); x.rotate(a); x.beginPath(); x.ellipse(0, -20, 6, 20, 0, 0, 7); x.fill(); x.restore(); }); });
function skyTex() {
  return ctex(1024, 1024, (x, w, h) => {
    let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#070d24'); g.addColorStop(0.45, '#15264f'); g.addColorStop(0.72, '#37528a'); g.addColorStop(0.8, '#5a77ab'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const r = mul(4); for (let k = 0; k < 420; k++) { x.fillStyle = `rgba(225,235,255,${0.15 + r() * r() * 0.85})`; const s = r() < 0.06 ? 2.4 : 1.2; x.beginPath(); x.arc(r() * w, r() * h * 0.68, s, 0, 7); x.fill(); }
    const ridge = (y0, amp, a, b, f, sd) => { x.beginPath(); x.moveTo(0, h); for (let q = 0; q <= w; q += 4) x.lineTo(q, y0 - amp * (vnoise(q * f + sd, 1.5) * 0.7 + vnoise(q * f * 3.1 + sd, 7) * 0.3)); x.lineTo(w, h); const gg = x.createLinearGradient(0, y0 - amp, 0, y0 + 30); gg.addColorStop(0, a); gg.addColorStop(1, b); x.fillStyle = gg; x.fill(); };
    ridge(h * 0.83, 125, '#a7bbe0', '#4a659c', 0.009, 3); ridge(h * 0.835, 70, '#6c86b8', '#33497a', 0.014, 30);
    for (let k = 0; k < 230; k++) { const q = r() * w, hh = 26 + r() * 46, y = h * 0.84 + r() * 16; x.fillStyle = r() < 0.5 ? '#1b2c52' : '#22365f'; x.beginPath(); x.moveTo(q, y - hh); x.lineTo(q + hh * 0.24, y); x.lineTo(q - hh * 0.24, y); x.fill(); }
    x.fillStyle = '#1a2a4e'; x.fillRect(0, h * 0.84, w, h);
  });
}
const moonTex = () => ctex(256, 256, x => { let g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, 'rgba(200,218,255,.75)'); g.addColorStop(0.35, 'rgba(150,182,250,.25)'); g.addColorStop(1, 'rgba(120,160,240,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); x.save(); x.beginPath(); x.arc(128, 128, 30, 0, 7); x.clip(); g = x.createRadialGradient(120, 118, 4, 128, 128, 34); g.addColorStop(0, '#fffdf2'); g.addColorStop(0.75, '#f3efdf'); g.addColorStop(1, '#cfd6ea'); x.fillStyle = g; x.fillRect(90, 90, 80, 80); const r = mul(6); for (let k = 0; k < 26; k++) { const a = 104 + r() * 46, b = 104 + r() * 46, s = 3 + r() * 8; g = x.createRadialGradient(a, b, 0, a, b, s); g.addColorStop(0, 'rgba(168,176,204,.34)'); g.addColorStop(1, 'rgba(168,176,204,0)'); x.fillStyle = g; x.fillRect(a - s, b - s, s * 2, s * 2); } x.restore(); });
// the chef asleep, as a shadow on the paper window
const winC = document.createElement('canvas'); winC.width = 320; winC.height = 244; const winT = new THREE.CanvasTexture(winC); winT.colorSpace = THREE.SRGBColorSpace;
function drawWindow(t, up, gone) {
  const x = winC.getContext('2d'), w = 320, h = 244; const g = x.createRadialGradient(190, 70, 10, 160, 110, 230); g.addColorStop(0, '#fff0c4'); g.addColorStop(0.5, '#ffc873'); g.addColorStop(1, '#d98235'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.save(); x.globalAlpha = 1 - gone; x.fillStyle = 'rgba(84,38,18,.78)'; x.shadowColor = 'rgba(84,38,18,.8)'; x.shadowBlur = 4;
  const br = Math.sin(t * 1.75) * 4 * (1 - up); x.fillRect(-10, 196, 350, 60);
  x.save(); x.translate(150, 200); x.scale(1, 1 + br * 0.012); x.beginPath(); x.moveTo(-95, 4); x.bezierCurveTo(-95, lerp(-80, -120, up), lerp(-10, -60, up), lerp(-112, -150, up) - br * 0.4, 50, lerp(-52, -96, up)); x.lineTo(75, 4); x.fill(); x.restore();
  // his head: hair, one ear, and the headband with its knot, which lets a little light through
  x.save(); x.translate(lerp(222, 165, up), lerp(158, 68, up) + br * 0.3); x.rotate(lerp(1.0, 0, up)); x.beginPath(); x.ellipse(0, 2, 33, 39, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(-33, 8, 7, 10, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(2, -34, 27, 15, 0, 0, 7); x.fill();
  [-0.5, 0.35].forEach(a => { x.save(); x.translate(-33, -14); x.rotate(a); x.beginPath(); x.ellipse(-15, 0, 17, 6, 0, 0, 7); x.fill(); x.restore(); }); x.shadowBlur = 0; x.fillStyle = 'rgba(255,206,130,.62)'; x.fillRect(-32, -21, 65, 13); x.restore();
  x.shadowBlur = 4; x.fillStyle = 'rgba(84,38,18,.78)'; x.beginPath(); x.ellipse(228, 198, 84, 13, 0, 0, 7); x.fill(); x.restore();
  x.fillStyle = 'rgba(255,255,255,.05)'; for (let k = 0; k < 60; k++) x.fillRect((k * 83) % w, (k * 47) % h, 26, 1); winT.needsUpdate = true;
}

// ---------- renderer and shared light ----------
let R = null, scene, cam, U;
const LIT = /* glsl */`
  uniform sampler2D uWedge; uniform float uDoor, uChef, uTime, uNew, uG; uniform vec3 uMoonC, uAmb;
  vec3 wedge(vec3 p) { float z = p.z; if (z < 0.05 || p.y > 2.5) return vec3(0.0); vec2 q = vec2((p.x - ${DOOR.x.toFixed(2)}) / (1.35 + z * 0.75) + 0.5, 1.0 - z / 11.0); if (q.y < 0.0 || q.x < 0.0 || q.x > 1.0) return vec3(0.0); vec3 w = texture2D(uWedge, q).rgb; float open = smoothstep(0.0, 0.25, uDoor * 1.25 - q.x + 0.12); return vec3(1.0, 0.62, 0.28) * w.r * (1.0 - w.g * uChef * 0.88) * open * 1.75 * smoothstep(2.5, 1.9, p.y); }
  float flick(vec3 p) { return 0.93 + 0.07 * sin(uTime * 5.0 + p.x * 3.0 + p.z * 5.0); }
`;
function snowy(mat, k = 0.45, o = {}) { // snow settles on whatever faces up
  mat.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vWN;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 wq = vec4(transformed, 1.0); vec3 wn = objectNormal;
      #ifdef USE_INSTANCING
        wq = instanceMatrix * wq; wn = mat3(instanceMatrix) * wn;
      #endif
      vW = (modelMatrix * wq).xyz; vWN = normalize(mat3(modelMatrix) * wn); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vWN; uniform sampler2D uNoise;\n${LIT}`).replace('#include <map_fragment>', `#include <map_fragment>
      float nz = texture2D(uNoise, vW.xz * 0.9 + vW.y * 0.7).g; ${o.rough ? 'diffuseColor.rgb *= 0.55 + nz * 0.9;' : ''}
      float sn = smoothstep(${(1 - k - 0.08).toFixed(3)}, ${(1 - k + 0.1).toFixed(3)}, normalize(vWN).y + (nz - 0.5) * 0.5); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.80, 0.87, 1.0), sn);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * wedge(vW) * 0.45;'); };
  mat.customProgramCacheKey = () => 'sn' + k + !!o.rough; return mat;
}

const G = {}; // everything alive in the garden
const lamps = []; // baked warm pools: [x, z, strength, radius]
const porch = [[-1.62, 0.7, 0.6, 1.5], [-0.1, 0.7, 0.6, 1.5], [WIN.x, 0.6, 0.5, 1.3]];
const warmAt = (x, z, all) => { let w = 0; const add = l => { const d = ((x - l[0]) ** 2 + (z - l[1]) ** 2) / (l[3] * l[3]); if (d < 7) w += l[2] * Math.exp(-d); }; lamps.forEach(add); if (all) porch.forEach(add); return Math.min(w, 1.7); };

function groundMat() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aM; varying vec4 vM; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvM = aM; vW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vM; varying vec3 vW; uniform sampler2D uNoise; float gMelt, gSoil;\n${LIT}`)
      .replace('#include <map_fragment>', `
        vec3 a = texture2D(uNoise, vW.xz * 0.31).rgb, b = texture2D(uNoise, vW.xz * 1.35).rgb, c = texture2D(uNoise, vW.xz * 5.1).rgb;
        gMelt = smoothstep(0.42, 0.56, vM.x + (b.g - 0.5) * 0.42 * step(0.02, vM.x) + (a.r - 0.5) * 0.1); gSoil = smoothstep(0.4, 0.62, vM.y + (b.g - 0.5) * 0.5);
        vec3 snow = mix(vec3(0.66, 0.76, 0.96), vec3(0.93, 0.96, 1.0), smoothstep(0.3, 0.7, a.r)) * (0.94 + c.g * 0.1);
        vec3 turf = mix(vec3(0.035, 0.10, 0.03), vec3(0.13, 0.26, 0.06), b.g) * (0.6 + c.g * 0.8);
        vec3 soil = mix(vec3(0.045, 0.024, 0.014), vec3(0.17, 0.095, 0.052), smoothstep(0.25, 0.75, c.g * 0.6 + b.g * 0.4));
        vec3 bare = mix(turf, soil, gSoil);
        float rim = smoothstep(0.2, 0.46, vM.x + (b.g - 0.5) * 0.42 * step(0.02, vM.x)) * (1.0 - gMelt); snow = mix(snow, vec3(0.50, 0.63, 0.78), rim * 0.6);
        diffuseColor.rgb = mix(snow, bare, gMelt);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.8, 0.95, gMelt);')
      .replace('#include <normal_fragment_maps>', `{ float e = 0.02, f = 0.007; float h0 = texture2D(uNoise, vW.xz * 1.35).g; vec2 g1 = vec2(texture2D(uNoise, vW.xz * 1.35 + vec2(e, 0.0)).g, texture2D(uNoise, vW.xz * 1.35 + vec2(0.0, e)).g) - h0;
        float h1 = texture2D(uNoise, vW.xz * 4.0).g; vec2 g2 = vec2(texture2D(uNoise, vW.xz * 4.0 + vec2(e, 0.0)).g, texture2D(uNoise, vW.xz * 4.0 + vec2(0.0, e)).g) - h1;
        vec2 gg = g1 * mix(1.0, 1.6, gMelt) + g2 * mix(0.25, 2.6, gMelt); normal = normalize(normal - (viewMatrix * vec4(gg.x, 0.0, gg.y, 0.0)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `vec3 wl = vec3(1.0, 0.56, 0.22) * vM.z * flick(vW) * 1.25; totalEmissiveRadiance += diffuseColor.rgb * (wl + wedge(vW));
        float sp = texture2D(uNoise, vW.xz * 3.7).b * texture2D(uNoise, vW.xz * 2.9 + cameraPosition.xz * 0.05).b; totalEmissiveRadiance += vec3(0.7, 0.8, 1.0) * smoothstep(0.93, 0.99, sp) * (1.0 - gMelt) * 0.5;`); };
  return m;
}
const zEnd = () => rowZ(Math.ceil(Math.max(1, N) / PER)) + 5.5;
function buildGround() {
  const xs = [], zs = []; for (let x = -13; x < -2.9; x += lerp(0.9, 0.16, (x + 13) / 10.1)) xs.push(x); for (let x = -2.9; x <= 2.9; x += 0.062) xs.push(x); for (let x = 2.96; x < 13; x += lerp(0.16, 0.9, (x - 2.9) / 10.1)) xs.push(x);
  const ze = zEnd(); const step = 0.066 * Math.max(1, ze / 24); for (let z = 0.1; z < ze; z += step) zs.push(z); // coarser once the garden is very long
  const nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), m = new Float32Array(nx * nz * 4), idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let k = 0; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; idx.set([a, a + nx, a + 1, a + 1, a + nx, a + nx + 1], k); k += 6; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aM', new THREE.BufferAttribute(m, 4)); g.setIndex(new THREE.BufferAttribute(idx, 1));
  const mesh = new THREE.Mesh(g, G.gmat || (G.gmat = groundMat())); mesh.receiveShadow = true; mesh.frustumCulled = false; G.ground = mesh; G.xs = xs; G.zs = zs; scene.add(mesh);
  shapeGround(0, nx, 0, nz); g.computeVertexNormals();
}
function shapeGround(i0, i1, j0, j1) {
  const { xs, zs } = G, nx = xs.length, p = G.ground.geometry.attributes.position, m = G.ground.geometry.attributes.aM;
  for (let j = j0; j < j1; j++) { const z = zs[j], near = plots.filter(q => Math.abs(q.z - z) < 1.1 && q.g > 0);
    for (let i = i0; i < i1; i++) { const x = xs[i]; let y = baseY(x, z), melt = 0, soil = 0;
      for (const q of near) { const d = Math.hypot(x - q.x, (z - q.z) * 1.12) / (q.r * q.g * 1.18); if (d < 1.4) { const v = 1 - smooth((d - 0.45) / 0.85); melt = 1 - (1 - melt) * (1 - v); const rr = Math.hypot(x - q.x, z - q.z); if (q.meadow) continue; soil = Math.max(soil, 1 - smooth((rr / q.g - 0.13) / 0.16)); y += 0.075 * q.g * Math.exp(-(((rr - 0.13) / 0.085) ** 2)); } }
      y -= melt * 0.05; const k = j * nx + i; p.setXYZ(k, x, y, z); m.setXYZW(k, melt, soil, warmAt(x, z), 0); } }
  [p, m].forEach(a => { a.addUpdateRange(j0 * nx * a.itemSize, (j1 - j0) * nx * a.itemSize); a.needsUpdate = true; }); // a growing bed only sends its own rows
}
const groundY = (x, z) => { let y = baseY(x, z); for (const q of plots) { if (Math.abs(q.z - z) > 1) continue; const d = Math.hypot(x - q.x, (z - q.z) * 1.12) / (q.r * 1.18); if (d < 1.3) y -= (1 - smooth((d - 0.45) / 0.85)) * 0.05; } return y; };

// ---------- flat things that always face you, all in one draw ----------
class Cards {
  constructor(max, o = {}) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.a = at('iA', 4); this.b = at('iB', 4); this.c = at('iC', 4); this.n = 0; this.max = max; this.g = g;
    const mat = new THREE.ShaderMaterial({ uniforms: { ...U, uSheet: { value: G.sheet }, uNorm: { value: G.norm } }, transparent: !!o.blend, depthWrite: !o.blend, side: THREE.DoubleSide, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, alphaToCoverage: !o.blend,
      vertexShader: `attribute vec4 iA, iB, iC; varying vec2 vUv; varying vec3 vW; varying float vWarm, vA, vH; varying vec2 vR; uniform float uTime, uNew, uG;
        void main() { // iA: place, size. iB: cell x, cell y, roll, squash. iC: warmth, sway, plot, alpha
          float g = abs(iC.z - uNew) < 0.5 ? uG : 1.0; vec2 p = position.xy; p.x *= 1.0 + iB.w; p.y *= 1.0 - iB.w; float s = iB.z + sin(uTime * 1.3 + iA.x * 4.0 + iA.z * 2.0) * iC.y * (position.y + 0.5); float cs = cos(s), sn = sin(s); vR = vec2(cs, sn);
          vec2 q = vec2(p.x * cs - p.y * sn, p.x * sn + p.y * cs); vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), u = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          u = ${o.flat ? 'vec3(0.0, 0.12, -1.0); r = vec3(1.0, 0.0, 0.0)' : 'normalize(mix(vec3(0.0, 1.0, 0.0), u, ' + (o.face ? '1.0' : '0.45') + '))'}; float sz = iA.w * g; vec3 w = iA.xyz + (r * q.x + u * (q.y + ${o.foot ? '0.5' : '0.0'})) * sz;
          vW = w; vH = position.y + 0.5; vWarm = iC.x; vA = iC.w; vUv = vec2((iB.x + position.x + 0.5) / ${COLS}.0, 1.0 - (iB.y + 0.5 - position.y) / ${ROWS}.0); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
      fragmentShader: `varying vec2 vUv, vR; varying vec3 vW; varying float vWarm, vA, vH; uniform sampler2D uSheet, uNorm; ${LIT}
        void main() { vec4 t = texture2D(uSheet, vUv); t.a *= vA; ${o.blend ? 'if (t.a < 0.01) discard;' : 't.a = clamp((t.a - 0.5) / max(fwidth(t.a), 0.001) + 0.5, 0.0, 1.0); if (t.a < 0.1) discard;'}
          ${o.glow ? 'vec3 c = t.rgb;' : `vec3 n = texture2D(uNorm, vUv).xyz * 2.0 - 1.0; n.xy = vec2(n.x * vR.x - n.y * vR.y, n.x * vR.y + n.y * vR.x);
          float moon = pow(clamp(dot(n, normalize(vec3(-0.55, 0.75, 0.05))), 0.0, 1.0), 1.3), lamp = clamp(dot(n, normalize(vec3(0.35, 0.1, 0.9))) * 0.7 + 0.3, 0.0, 1.0);
          vec3 li = uAmb * (0.72 + 0.28 * n.y) + uMoonC * (moon * 1.25 + 0.08) + vec3(1.0, 0.66, 0.36) * vWarm * lamp * 1.05 * flick(vW) + wedge(vW) * (0.35 + 0.65 * max(0.0, n.y)); vec3 c = t.rgb * li${o.foot ? ' * mix(0.22, 1.02, smoothstep(0.0, 0.6, vH))' : ''};`}
          gl_FragColor = vec4(c, t.a);
          ${o.glow && !o.add ? '' : '#include <tonemapping_fragment>'}
          #include <colorspace_fragment>
        }` });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = o.order || 0; scene.add(this.mesh);
  }
  put(x, y, z, size, cell, warm = 0, o = {}) { const i = this.n; if (i >= this.max) return; this.n++; this.a.setXYZW(i, x, y, z, size); this.b.setXYZW(i, cell[0], cell[1], o.roll || 0, o.sq || 0); this.c.setXYZW(i, warm, o.sway || 0, o.plot === undefined ? -9 : o.plot, o.a === undefined ? 1 : o.a); }
  done() { this.g.instanceCount = this.n; this.a.needsUpdate = this.b.needsUpdate = this.c.needsUpdate = true; }
  drop() { scene.remove(this.mesh); this.g.dispose(); this.mesh.material.dispose(); }
}

// ---------- the house ----------
const M = {};
function mesh(g, m, x = 0, y = 0, z = 0, par = scene, sh = true) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = true; par.add(o); return o; }
const box = (w, h, d, m, x, y, z, par, sh) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, par, sh);
function inst(geo, mat, list, sh = true, par = G.dyn) { const o = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); o.count = list.length; const d = new THREE.Object3D(); list.forEach((l, i) => { d.position.set(l[0], l[1], l[2]); d.rotation.set(l[4] || 0, l[5] || 0, l[6] || 0); Array.isArray(l[3]) ? d.scale.set(...l[3]) : d.scale.setScalar(l[3]); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.castShadow = sh; o.receiveShadow = true; o.frustumCulled = false; par.add(o); return o; }
function rockGeo(seed) { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), k = 0.78 + vnoise(v.x * 1.7 + seed + v.z, v.y * 1.7 + 20 + v.z) * 0.42; v.multiplyScalar(k); p.setXYZ(i, v.x, v.y * 0.8, v.z); } const s = g.toNonIndexed ? g : g; s.computeVertexNormals(); const n = s.attributes.normal; for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i) * 1.4, p.getZ(i)).normalize().lerp(V(n.getX(i), n.getY(i), n.getZ(i)), 0.45).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return s; }
function buildHouse(T) {
  const std = o => new THREE.MeshStandardMaterial(o), H = new THREE.Group(); scene.add(H);
  T.plaster.wrapS = T.plaster.wrapT = T.walnut.wrapS = T.walnut.wrapT = THREE.MirroredRepeatWrapping;
  M.wood = snowy(std({ map: T.walnut, color: 0x9a7a62, roughness: 0.75 }), 0.2); M.dark = snowy(std({ map: T.walnut, color: 0x5d4636, roughness: 0.8 }), 0.2); M.stone = snowy(std({ color: 0xa9a49c, roughness: 0.95 }), 0.4, { rough: 1 }); M.flag = snowy(std({ color: 0xa8abb0, roughness: 0.9 }), -0.2, { rough: 1 }); M.bamboo = snowy(std({ color: 0xa89a5a, roughness: 0.6 }), 0.25); M.bark = snowy(std({ color: 0x4a382e, roughness: 0.95 }), 0.38, { rough: 1 }); M.snow = snowy(std({ color: 0xccdcff, roughness: 0.85 }), 1.9); M.pine = snowy(std({ color: 0x2c5a50, roughness: 0.95, side: THREE.DoubleSide }), 0.36, { rough: 1 });
  const wall = std({ map: T.plaster, color: 0xb3a596, roughness: 0.95 });
  const part = (x0, x1, y0, y1) => { const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / 1.6, (y0 + uv.getY(i) * (y1 - y0)) / 1.6); mesh(g, wall, (x0 + x1) / 2, (y0 + y1) / 2, 0, H, false); };
  const F = 0.24, W = 4.4, dl = DOOR.x - DOOR.w / 2, dr = DOOR.x + DOOR.w / 2, wl = WIN.x - WIN.w / 2, wr = WIN.x + WIN.w / 2; // F: floor height
  part(-W, dl, 0, 2.9); part(dr, wl, 0, 2.9); part(wr, W, 0, 2.9); part(dl, dr, F + DOOR.h, 2.9); part(wl, wr, 0, WIN.y - WIN.h / 2); part(wl, wr, WIN.y + WIN.h / 2, 2.9);
  for (let k = 0; k < 58; k++) { const x = -W + k * 0.152; if (x > dl - 0.1 && x < dr + 0.1) continue; box(0.142, 0.78 + (k % 3) * 0.006, 0.035, M.wood, x, 0.4, 0.02, H, false); }
  box(W * 2, 0.07, 0.08, M.dark, 0, 0.8, 0.03, H);
  [-W, -2.55, dl - 0.07, dr + 0.07, wr + 0.42, 3.1, W].forEach(x => box(0.13, 2.9, 0.13, M.dark, x, 1.45, 0.03, H)); box(W * 2, 0.13, 0.12, M.dark, 0, F + DOOR.h + 0.06, 0.04, H); box(W * 2, 0.15, 0.16, M.dark, 0, 2.82, 0.04, H);
  // porch deck
  for (let k = 0; k < 5; k++) box(3.9, 0.05, 0.165, M.wood, -0.1, F - 0.03, 0.12 + k * 0.175, H); [-1.9, -0.6, 0.7, 1.75].forEach(x => box(0.1, 0.25, 0.1, M.dark, x, 0.08, 0.84, H)); box(0.85, 0.13, 0.3, M.stone, DOOR.x, 0.06, 1.08, H);
  // window: paper, bars, frame
  M.win = new THREE.MeshBasicMaterial({ map: winT, color: new THREE.Color(1.35, 1.3, 1.2) }); mesh(new THREE.PlaneGeometry(WIN.w, WIN.h), M.win, WIN.x, WIN.y, 0.01, H, false);
  for (let k = 0; k <= 5; k++) box(k % 5 ? 0.016 : 0.07, WIN.h + 0.07, k % 5 ? 0.02 : 0.09, M.dark, wl + (k * WIN.w) / 5, WIN.y, 0.04, H, false); for (let k = 0; k <= 4; k++) box(WIN.w + 0.07, k % 4 ? 0.016 : 0.07, k % 4 ? 0.02 : 0.09, M.dark, WIN.x, WIN.y - WIN.h / 2 + (k * WIN.h) / 4, 0.042, H, false); box(WIN.w + 0.3, 0.05, 0.2, M.wood, WIN.x, WIN.y - WIN.h / 2 - 0.05, 0.1, H);
  // what you see through the open door
  const inside = ctex(256, 512, (x, w, h) => { const g = x.createRadialGradient(150, 130, 10, 128, 220, 330); g.addColorStop(0, '#ffe9b8'); g.addColorStop(0.35, '#f5a950'); g.addColorStop(1, '#5a2c14'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(70,30,12,.55)'; [150, 215].forEach(y => { x.fillRect(10, y, 236, 7); for (let k = 0; k < 7; k++) x.fillRect(20 + k * 32, y - 26 - (k * 7) % 14, 22, 26 + (k * 7) % 14); }); x.fillRect(0, 300, 256, 212); x.fillStyle = 'rgba(255,190,100,.18)'; x.fillRect(0, 300, 256, 10); });
  mesh(new THREE.PlaneGeometry(1.7, 2.3), new THREE.MeshBasicMaterial({ map: inside }), DOOR.x, F + 1.1, -0.95, H, false);
  mesh(new THREE.BoxGeometry(1.7, 0.05, 1.0), new THREE.MeshBasicMaterial({ color: 0x6b3518 }), DOOR.x, F - 0.03, -0.52, H, false); [-1, 1].forEach(q => mesh(new THREE.BoxGeometry(0.04, 2.3, 1), new THREE.MeshBasicMaterial({ color: 0xa8602c }), DOOR.x + q * 0.56, F + 1.1, -0.55, H, false));
  // the sliding door, its paper glowing
  G.door = new THREE.Group(); G.door.position.set(DOOR.x, F, 0.0); H.add(G.door); const paper = ctex(128, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffdf9e'); g.addColorStop(0.6, '#f7ab55'); g.addColorStop(1, '#a85a24'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  mesh(new THREE.PlaneGeometry(DOOR.w, DOOR.h), new THREE.MeshBasicMaterial({ map: paper, color: new THREE.Color(1.05, 1, 0.95) }), 0, DOOR.h / 2, 0, G.door, false); for (let k = 0; k <= 4; k++) box(k % 4 ? 0.016 : 0.06, DOOR.h, 0.03, M.dark, -DOOR.w / 2 + (k * DOOR.w) / 4, DOOR.h / 2, 0.01, G.door, false); for (let k = 0; k <= 6; k++) box(DOOR.w, k % 6 ? 0.016 : 0.07, 0.03, M.dark, 0, (k * DOOR.h) / 6, 0.012, G.door, false); box(DOOR.w, 0.42, 0.025, M.wood, 0, 0.21, 0.012, G.door, false);
  // short curtain over the door, like the one inside
  const nt = texNoren(); G.noren = []; for (let k = 0; k < 3; k++) { const g = new THREE.PlaneGeometry(0.325, 0.42, 6, 4); g.translate(0, -0.21, 0); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) { uv.setX(i, (uv.getX(i) + k) / 3); p.setZ(i, Math.sin(p.getX(i) * 24 + k) * 0.05 * -p.getY(i)); } g.computeVertexNormals(); const n = mesh(g, std({ map: nt, side: THREE.DoubleSide, roughness: 0.95, emissive: 0x1a2550, emissiveIntensity: 0.6 }), DOOR.x + (k - 1) * 0.33, F + DOOR.h - 0.02, 0.16, H, false); G.noren.push(n); }
  // roof: tiles under a heavy quilt of snow
  const roof = new THREE.Group(); roof.position.set(0, 3.32, -0.28); roof.rotation.x = 0.46; H.add(roof); box(W * 2 + 0.9, 0.09, 3.2, M.dark, 0, 0, 0, roof); const tl = []; for (let k = 0; k < 52; k++) tl.push([-W - 0.35 + k * 0.185, 0.05, 0.1, [1, 1, 1], Math.PI / 2]); inst(new THREE.CylinderGeometry(0.06, 0.06, 3.08, 14), M.stone, tl, false, roof);
  const sg = new THREE.PlaneGeometry(W * 2 + 0.8, 3.3, 150, 46), sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), v = sp.getY(i) / 3.3 + 0.5, e = 1 - v, ex = 1 - Math.abs(x) / (W + 0.4), n = vnoise(x * 1.3, v * 3) * 0.1 + vnoise(x * 3.7, 2) * 0.05; const r = Math.sqrt(clamp(v / 0.09, 0, 1)) * Math.sqrt(clamp(ex / 0.03, 0, 1)); sp.setXYZ(i, x, 0.07 + (0.2 + n) * r, -1.62 + e * 3.17 + n * 0.8 - (1 - r) * 0.04); } sg.computeVertexNormals(); const sm = mesh(sg, M.snow, 0, 0, 0, roof); sm.material.side = THREE.DoubleSide;
  const ic = []; const r = mul(9); for (let k = 0; k < 46; k++) { const l = 0.05 + r() * r() * 0.28; ic.push([-W + r() * W * 2, 2.62 - l / 2, 1.13, [0.6 + l, l, 0.6 + l], Math.PI]); } inst(new THREE.ConeGeometry(0.02, 1, 6), std({ color: 0xbfd8ff, roughness: 0.1, transparent: true, opacity: 0.75, emissive: 0x3a5a90, emissiveIntensity: 0.4 }), ic, false, H);
  box(0.5, 0.9, 0.5, M.stone, 2.5, 4.3, -0.9, H); mesh(new THREE.SphereGeometry(0.34, 14, 8), M.snow, 2.5, 4.74, -0.9, H).scale.y = 0.4;
  // the timber never moves, so each material becomes one piece
  [M.wood, M.dark, M.stone].forEach(m => { const l = H.children.filter(o => o.isMesh && !o.isInstancedMesh && o.material === m); const gs = l.map(o => { o.updateMatrix(); return o.geometry.applyMatrix4(o.matrix); }); l.forEach(o => H.remove(o)); mesh(merge(gs), m, 0, 0, 0, H); });
  G.F = F;
}
function pineGeo() { const parts = [], n = 11; for (let k = 0; k < n; k++) { const u = k / n, rad = (1 - u) * 0.98 + 0.07, hgt = 0.62, g = new THREE.ConeGeometry(rad, hgt, 26, 2, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / hgt + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), e = (1 - y) * (1 - y), tw = Math.sin(a * 9 + k * 2.4) * 0.5 + Math.sin(a * 17 + k) * 0.3, s = 1 + (tw * 0.24 + (vnoise(a * 2 + 30 + k * 7, k * 5) - 0.5) * 0.5) * e; p.setXYZ(i, p.getX(i) * s, p.getY(i) - e * (0.12 + tw * 0.09) * (1.2 - u), p.getZ(i) * s); } g.translate(0, 0.5 + k * 0.36, 0); parts.push(g); } return merge(parts); }
function merge(gs) { const P = [], Nn = [], UVs = [], I = []; let o = 0; gs.forEach(g => { g.computeVertexNormals(); P.push(...g.attributes.position.array); Nn.push(...g.attributes.normal.array); UVs.push(...(g.attributes.uv ? g.attributes.uv.array : new Float32Array(g.attributes.position.count * 2))); (g.index ? Array.from(g.index.array) : [...Array(g.attributes.position.count).keys()]).forEach(i => I.push(i + o)); o += g.attributes.position.count; }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UVs, 2)); g.setIndex(I); return g; }
function limb(a, b, r0, r1) { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 7, 1, true); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); return g; }
function plumTree(x, z, seed, s = 1) { const r = mul(seed), y = baseY(x, z) - 0.05, gs = []; const grow = (p, dir, len, rad, dep) => { const e = p.clone().addScaledVector(dir, len); gs.push(limb(p, e, rad, rad * 0.72)); if (dep < 3) for (let k = 0; k < 3; k++) { const q = p.clone().lerp(e, 0.4 + r() * 0.6); G.blossom.push([q.x + (r() - 0.5) * 0.16, q.y + (r() - 0.5) * 0.12, q.z + (r() - 0.5) * 0.16, 0.085 + r() * 0.05, r() * 6]); } if (!dep) return; const n = dep > 3 ? 3 : 2 + (r() < 0.5); for (let k = 0; k < n; k++) { const v = dir.clone().add(V((r() - 0.5) * 1.7, r() * 0.35 - 0.05, (r() - 0.5) * 1.3)).normalize(); grow(e, v, len * (0.68 + r() * 0.2), rad * 0.66, dep - 1); } }; grow(V(x, y, z), V(-Math.sign(x) * 0.28, 1, 0.1).normalize(), 0.72 * s, 0.085 * s, 5); mesh(merge(gs), M.bark, 0, 0, 0, G.dyn); }

// ---------- what turns up as the levels go by. It never runs out: the list goes round, each time further down the hill ----------
const TREATS = ['spout', 'string', 'scarecrow', 'plum', 'teapot', 'snowman', 'plum', 'string', 'stone', 'plum'];
const treatLevel = j => 3 + j * 6;
const BUILD = {
  string(z) { // paper lanterns strung across the garden
    const h = 2.15, x0 = -2.75, x1 = 2.75; [x0, x1].forEach(x => { const y = baseY(x, z); mesh(new THREE.CylinderGeometry(0.035, 0.045, h + 0.5, 8), M.bamboo, x, y + h / 2, z, G.dyn); }); const y0 = baseY(x0, z) + h + 0.15, y1 = baseY(x1, z) + h + 0.15, pts = [];
    for (let k = 0; k <= 24; k++) { const u = k / 24; pts.push(V(lerp(x0, x1, u), lerp(y0, y1, u) - Math.sin(u * Math.PI) * 0.42, z)); } mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.007, 4), M.dark, 0, 0, 0, G.dyn, false);
    for (let k = 1; k < 8; k++) { const u = k / 8, p = [lerp(x0, x1, u), lerp(y0, y1, u) - Math.sin(u * Math.PI) * 0.42 - 0.13, z]; G.lan.push([...p, 0.115, k % 2]); lamps.push([p[0], z, 0.42, 0.75]); }
  },
  spout(z, s) { // the bamboo that fills, tips and goes "tok"
    const x = s * 2.42, y = baseY(x, z); const rocks = []; for (let k = 0; k < 11; k++) { const a = (k / 11) * TAU; rocks.push([x + Math.cos(a) * 0.4, y + 0.02, z + 0.12 + Math.sin(a) * 0.3, [0.11 + (k % 3) * 0.025, 0.09, 0.1], 0, k]); } inst(rockGeo(4), M.stone, rocks);
    const w = mesh(new THREE.CircleGeometry(0.4, 28), new THREE.MeshStandardMaterial({ color: 0x1d3a5c, roughness: 0.05, metalness: 0.4, emissive: 0x2a4a80, emissiveIntensity: 0.55 }), x, y + 0.05, z + 0.12, G.dyn, false); w.rotation.x = -Math.PI / 2; w.scale.y = 0.75;
    [-0.09, 0.09].forEach(d => mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.5, 8), M.bamboo, x + s * 0.18, y + 0.22, z + 0.02 + d, G.dyn)); G.tok = new THREE.Group(); G.tok.position.set(x + s * 0.18, y + 0.4, z + 0.02); G.dyn.add(G.tok); const t = mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.62, 10), M.bamboo, -s * 0.05, 0, 0, G.tok); t.rotation.z = s * 1.35; G.tokS = s;
    const p = mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.5, 8), M.bamboo, x + s * 0.3, y + 0.68, z - 0.06, G.dyn); p.rotation.z = s * 1.2; mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 8), M.bamboo, x + s * 0.5, y + 0.4, z - 0.08, G.dyn); G.spots.push([x + s * 0.02, y + 0.14, z - 0.28]);
  },
  stone(z, s) { // a stone garden lamp
    const x = s * 2.4, y = baseY(x, z); const st = (g, yy, sc) => { const m = mesh(g, M.stone, x, y + yy, z, G.dyn); if (sc) m.scale.set(...sc); return m; }; st(new THREE.CylinderGeometry(0.16, 0.2, 0.12, 6), 0.05); st(new THREE.CylinderGeometry(0.075, 0.1, 0.42, 8), 0.3); st(new THREE.CylinderGeometry(0.19, 0.12, 0.09, 6), 0.54); st(new THREE.ConeGeometry(0.3, 0.2, 6), 0.9); st(new THREE.SphereGeometry(0.05, 8, 6), 1.02);
    mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.22, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.7, 0.95, 0.4) }), x, y + 0.69, z, G.dyn, false); lamps.push([x, z + 0.1, 0.9, 0.95]); G.halo.push([x, y + 0.69, z + 0.15, 1.1]); G.spots.push([x - s * 0.2, y + 0.13, z - 0.1]);
  },
  scarecrow(z, s) { // the veg built it. It is meant to look like the chef
    const x = s * 2.36, y = baseY(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(0.03, -s * 0.35, s * 0.05); G.dyn.add(g); const std = o => new THREE.MeshStandardMaterial(o), white = std({ color: 0xe9e2d2, roughness: 0.95, side: THREE.DoubleSide }), navy = std({ color: 0x2b3a6d, roughness: 0.95, side: THREE.DoubleSide });
    mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.3, 8), M.bamboo, 0, 0.6, 0, g); const arm = mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.3, 8), M.bamboo, 0, 1.0, 0, g); arm.rotation.z = Math.PI / 2 + 0.05;
    const jp = [[0.24, 0.5], [0.23, 0.62], [0.2, 0.8], [0.2, 0.95], [0.15, 1.06], [0.05, 1.12]].map(([a, b]) => new THREE.Vector2(a, b)); const j = mesh(new THREE.LatheGeometry(jp, 26), white, 0, 0, 0, g), p = j.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.sin(a * 6) * 0.05 * (1.15 - p.getY(i)) * 2; p.setXYZ(i, p.getX(i) * k, p.getY(i) + Math.sin(a * 5) * 0.012, p.getZ(i) * k * 0.72); } j.geometry.computeVertexNormals();
    [-1, 1].forEach(q => { const sl = mesh(new THREE.CylinderGeometry(0.07, 0.115, 0.36, 14, 1, true), white, q * 0.31, 1.0, 0, g); sl.rotation.z = q * 1.5; const gl = mesh(new THREE.SphereGeometry(0.062, 10, 8), std({ color: 0xd8b56a, roughness: 1 }), q * 0.66, 1.0 - q * 0.03, 0, g); gl.scale.set(1.4, 0.8, 0.8); });
    const ap = mesh(new THREE.CylinderGeometry(0.212, 0.262, 0.36, 22, 1, true, -0.95, 1.9), navy, 0, 0.63, 0.0, g); ap.scale.z = 0.78;
    const face = ctex(256, 128, (x2, w, h) => { x2.fillStyle = '#d9b877'; x2.fillRect(0, 0, w, h); const r = mul(3); for (let k = 0; k < 500; k++) { x2.strokeStyle = `rgba(${r() < 0.5 ? '120,80,30' : '255,235,180'},.35)`; const a = r() * w, b = r() * h; x2.beginPath(); x2.moveTo(a, b); x2.lineTo(a + r() * 14 - 7, b + r() * 14 - 7); x2.stroke(); } x2.strokeStyle = '#3b2418'; x2.lineWidth = 4.5; x2.lineCap = 'round'; [-17, 17].forEach(d => { x2.beginPath(); x2.arc(192 + d, 62, 8, 0.3, 2.9); x2.stroke(); x2.beginPath(); x2.moveTo(192 + d - 9, 50); x2.lineTo(192 + d + 9, 48); x2.stroke(); }); x2.beginPath(); x2.moveTo(180, 82); x2.quadraticCurveTo(192, 76, 204, 82); x2.stroke(); x2.beginPath(); x2.ellipse(192, 92, 6, 5, 0, 0, 7); x2.stroke(); });
    const hd = mesh(new THREE.SphereGeometry(0.17, 26, 18), std({ map: face, roughness: 1 }), 0, 1.27, 0, g); hd.rotation.y = -Math.PI; hd.rotation.z = 0.1; const bd = mesh(new THREE.CylinderGeometry(0.175, 0.178, 0.06, 26, 1, true), white, 0, 1.345, 0, g); bd.rotation.z = -0.1; const kn = mesh(new THREE.ConeGeometry(0.05, 0.12, 6), white, 0.19, 1.34, -0.03, g); kn.rotation.z = 1.2;
    mesh(new THREE.SphereGeometry(0.15, 14, 8, 0, 7, 0, 1.4), M.snow, 0.01, 1.355, 0, g).scale.y = 0.75; G.crow = g; G.spots.push([x, y + 1.56, z + 0.04]); // on his hat
  },
  snowman(z, s) { // a snow chef, a bit lopsided
    const x = s * 2.4, y = baseY(x, z), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = -s * 0.4; G.dyn.add(g); mesh(new THREE.SphereGeometry(0.27, 24, 18), M.snow, 0, 0.2, 0, g); mesh(new THREE.SphereGeometry(0.18, 22, 16), M.snow, 0.02, 0.56, 0, g); const dk = new THREE.MeshStandardMaterial({ color: 0x2b1c16, roughness: 0.6 }); [-0.06, 0.07].forEach(d => { const e = mesh(new THREE.TorusGeometry(0.024, 0.007, 6, 10, Math.PI), dk, d, 0.585, 0.172, g, false); e.rotation.z = Math.PI; }); mesh(new THREE.SphereGeometry(0.02, 8, 6), dk, 0.005, 0.5, 0.178, g, false);
    const nb = new THREE.MeshStandardMaterial({ color: 0x33468a, roughness: 0.95 }); const b = mesh(new THREE.TorusGeometry(0.165, 0.026, 8, 26), nb, 0.02, 0.655, 0, g); b.rotation.x = Math.PI / 2 - 0.1; [-1, 1].forEach(q => { const l = mesh(new THREE.ConeGeometry(0.035, 0.12, 5), nb, 0.2, 0.66 + q * 0.03, -0.05, g); l.rotation.z = q > 0 ? -1.0 : -2.2; }); [-1, 1].forEach(q => { const t = mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.34, 5), M.bark, q * 0.33, 0.38, 0, g); t.rotation.z = q * -1.0; }); G.spots.push([x, y + 0.86, z + 0.03]); // on its head
  },
  teapot(z, s) { // one of the chef's teapots, with somebody's light on
    const x = s * 2.38, y = baseY(x, z) - 0.02, g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = -s * 0.35; G.dyn.add(g);
    const glaze = snowy(new THREE.MeshStandardMaterial({ color: 0x3f8a7a, roughness: 0.25, side: THREE.DoubleSide }), 0.16), P = l => l.map(([a, b]) => new THREE.Vector2(a, b));
    const curve = l => new THREE.SplineCurve(P(l)).getPoints(18).map(q => new THREE.Vector2(Math.max(0, q.x), q.y)), tube = (l, r, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.map(q => V(...q))), n, r, 9);
    mesh(new THREE.LatheGeometry(curve([[0.18, 0], [0.24, 0.03], [0.34, 0.2], [0.32, 0.32], [0.19, 0.44], [0.14, 0.47]]), 32), glaze, 0, 0, 0, g); mesh(new THREE.LatheGeometry(curve([[0.17, 0.465], [0.16, 0.5], [0.06, 0.54], [0, 0.545]]), 26), glaze, 0, 0, 0, g); mesh(new THREE.SphereGeometry(0.042, 14, 10), glaze, 0, 0.575, 0, g);
    mesh(tube([[-s * 0.28, 0.16, 0], [-s * 0.41, 0.23, 0], [-s * 0.46, 0.36, 0], [-s * 0.54, 0.45, 0]], 0.05, 18), glaze, 0, 0, 0, g); mesh(tube([[0.19, 0.4, 0], [0.3, 0.6, 0], [0, 0.78, 0], [-0.3, 0.6, 0], [-0.19, 0.4, 0]], 0.02, 26), M.bamboo, 0, 0, 0, g);
    const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.95, 0.42) }), arch = (w, h) => { const a = new THREE.Shape(); a.moveTo(-w, 0); a.lineTo(w, 0); a.lineTo(w, h - w); a.absarc(0, h - w, w, 0, Math.PI); a.lineTo(-w, 0); return a; };
    const frame = arch(0.115, 0.27); frame.holes.push(arch(0.088, 0.24)); mesh(new THREE.ShapeGeometry(arch(0.088, 0.24), 10), lit, 0, 0.0, 0.338, g, false); mesh(new THREE.ExtrudeGeometry(frame, { depth: 0.03, bevelEnabled: false, curveSegments: 10 }), M.dark, 0, 0, 0.325, g); mesh(new THREE.SphereGeometry(0.012, 8, 6), M.dark, 0.055, 0.12, 0.345, g, false);
    [-1, 1].forEach(q => { const w = new THREE.Group(); w.rotation.y = q * 0.75; g.add(w); mesh(new THREE.CircleGeometry(0.048, 20), lit, 0, 0.29, 0.342, w, false).rotation.x = -0.15; mesh(new THREE.TorusGeometry(0.05, 0.011, 7, 22), M.dark, 0, 0.29, 0.342, w).rotation.x = -0.15; });
    lamps.push([x, z + 0.45, 0.95, 0.7]); G.halo.push([x, y + 0.16, z + 0.4, 0.8]); G.spots.push([x - s * 0.02, y + 0.72, z + 0.02]);
  },
  plum(z, s, j) { plumTree(s * 2.62, z, 40 + j * 13, j > 5 ? 1.12 : 0.95); G.spots.push([s * 2.35, baseY(s * 2.35, z) + 0.13, z - 0.05]); },
};

function addPlotPlants(q, C) { // greenery that belongs to the veg's kind, and a ring of flowers
  const r = mul(q.i * 53 + 7), k = q.kinds[0], w = (x, z) => warmAt(x, z, true), put = (dx, dz, size, cell, sway = 0.03) => { const x = q.x + dx, z = q.z + dz; C.put(x, groundY(x, z) - size * 0.05, z, size, cell, w(x, z), { sway, plot: q.i, roll: (r() - 0.5) * 0.16 }); };
  const o = q.side; if (!q.meadow) { C.put(q.x, q.y - 0.055, q.z + 0.1, 0.46, EX.mound, w(q.x, q.z), { plot: q.i }); if (q.stars >= 2) C.put(q.x + o * 0.27, groundY(q.x + o * 0.27, q.z + 0.24) - 0.03, q.z + 0.24, 0.3, EX.mound, w(q.x + o * 0.27, q.z + 0.24), { plot: q.i });
  if (k === 1) { put(-0.2, -0.17, 0.46, EX.fern); put(0.2, -0.2, 0.4, EX.fern); } else if (k === 0) { put(-0.13, -0.17, 0.74, EX.vine, 0.012); put(0.16, -0.19, 0.64, EX.vine, 0.012); G.canes.push([q.x - 0.24, q.y + 0.34, q.z - 0.2, [1, 0.82, 1], 0, 0, -0.18], [q.x + 0.24, q.y + 0.34, q.z - 0.2, [1, 0.82, 1], 0, 0, 0.18], [q.x, q.y + 0.44, q.z - 0.22, [0.8, 0.5, 0.8], 0, 0, Math.PI / 2]); }
  else if (k === 5) put(0.02 + o * 0.12, -0.18, 0.78, EX.lemonleaf, 0.015); else if (k === 6) { put(-0.17, -0.16, 0.5, EX.aubleaf); put(0.2, -0.2, 0.44, EX.aubleaf); } else if (k === 3) { put(-0.2, -0.15, 0.36, EX.broad); put(0.2, -0.18, 0.34, EX.broad); } else if (k === 2) { put(0.18 * o, -0.18, 0.55, EX.broad, 0.02); put(-0.2 * o, -0.16, 0.38, EX.lemonleaf, 0.02); } else { G.logs.push([q.x, q.y + 0.035, q.z - 0.22, [1, 0.66, 1], 0, 0.15 * o, Math.PI / 2]); put(-0.25, -0.12, 0.3, EX.fern); } }
  const fl = [EX.dai, EX.pink, EX.bell]; const n = 4 + q.stars * 2; for (let j = 0; j < n; j++) { const a = r() * TAU, d = 0.27 + r() * 0.24, dx = Math.cos(a) * d, dz = Math.sin(a) * d * 0.9; if (dz > 0.05 && Math.abs(dx) < 0.16) continue; put(dx, dz, 0.105 + r() * 0.065, fl[Math.floor(r() * r() * 3 + q.i) % 3], 0.1); } for (let j = 0; j < 7; j++) { const a = r() * TAU, d = 0.24 + r() * 0.3; put(Math.cos(a) * d, Math.sin(a) * d, 0.17, EX.clover, 0.02); }
}
function grass(list) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -0.7, 0.5, 0, 0.7, 0.5, 0, 0, 1, 0]), 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); const A = new Float32Array(list.length * 4), B = new Float32Array(list.length * 4); list.forEach((l, i) => { A.set(l.slice(0, 4), i * 4); B.set(l.slice(4, 8), i * 4); }); g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iB', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = list.length;
  const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: `attribute vec4 iA, iB; varying vec3 vC, vW; varying float vWarm, vY; uniform float uTime, uNew, uG;
      void main() { float g = abs(iB.z - uNew) < 0.5 ? uG : 1.0; float a = iB.x, y = position.y; vec3 w = iA.xyz; vec2 d = vec2(cos(a), sin(a)); w.xz += d * position.x * 0.0085 * g; float bend = (0.35 + 0.22 * sin(uTime * 1.6 + iA.x * 2.5 + iA.z * 1.5)) * iA.w * y * y * g; w.xz += vec2(-d.y, d.x) * bend + vec2(0.12 * iA.w * y * y, 0.0); w.y += y * iA.w * g; vW = w; vY = y; vWarm = iB.w; vC = mix(vec3(0.11, 0.27, 0.06), vec3(0.34, 0.50, 0.12), iB.y); gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }`,
    fragmentShader: `varying vec3 vC, vW; varying float vWarm, vY; ${LIT} void main() { vec3 li = uAmb * 0.85 + uMoonC * (0.15 + 0.75 * vY) + vec3(1.0, 0.6, 0.28) * vWarm * flick(vW) + wedge(vW); gl_FragColor = vec4(vC * li * (0.25 + 0.95 * vY), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}

// ---------- the veg ----------
const SINK = [0.3, 0.3, 0.22, 0.2, 0.05, 0.12, 0.02], DUCK = [1.62, 1.55, 1.45, 1.48, 1.0, 1.25, 1.32]; // in body radii: asleep, and hiding with only the leaves showing
class Veg {
  constructor(q, kind, x, z, r, main) { Object.assign(this, { q, kind, x, z, r, main, y: q.y - 0.045, home: [x, z], sink: SINK[kind], want: SINK[kind], mood: 'sleep', sq: 0, roll: 0, up: 0, hop: 0, seed: q.seed * 9 + (main ? 0 : 3), until: 0, tag: 0, warm: 0, cell: null, hid: false }); this.shy = kind === 2 && main; }
  poke(t, mood = 'happy', d = 2.6) { this.until = t + d; this.mood = mood; this.jump = t; }
}
let veg = [], hider = null, clock = 0, newest = null;
function rebuild(list, arriving) {
  saved = list; const n = N = list.length; check = arrive = null; fx.length = 0; if (G.dyn) { scene.remove(G.dyn); G.dyn.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } if (G.ground) { scene.remove(G.ground); G.ground.geometry.dispose(); } ['plants', 'cast', 'fx', 'halos'].forEach(k => G[k] && G[k].drop());
  G.dyn = new THREE.Group(); scene.add(G.dyn); lamps.length = 0; plots.length = 0; Object.assign(G, { canes: [], logs: [], lan: [], halo: [], blossom: [], spots: [[-2.12, 0.42, 1.12], [WIN.x + 0.75, 0.17, 1.12]], tok: null, crow: null });
  for (let i = 0; i < n; i++) plots.push(plotAt(i)); const beds = plots.slice();
  const rowsN = Math.ceil(Math.max(1, n) / PER), ze = zEnd();
  G.treat = null; for (let j = 0; treatLevel(j) <= n; j++) { const lv = treatLevel(j), kind = TREATS[j % TREATS.length], s = j % 2 ? -1 : 1, z = rowZ(Math.floor((lv - 1) / PER)); if (lv === n) { const x = kind === 'string' ? 0 : kind === 'scarecrow' ? -2.3 : s * 2.3; G.treat = [x, baseY(x, z) + (kind === 'string' ? 1.4 : kind === 'plum' ? 1.1 : 0.5), z, kind === 'string' || kind === 'plum' ? 3.4 : 2.3]; } BUILD[kind](kind === 'string' ? z + 0.46 : z - 0.05, kind === 'scarecrow' ? -1 : s, j); }
  plots.forEach(q => { if (q.stars >= 3) { const x = q.x + q.side * 0.36, z = q.z - 0.05; lamps.push([x, z + 0.1, 0.85, 0.62]); G.canes.push([x, q.y + 0.22, z, [0.7, 0.6, 0.7]]); G.lan.push([x, q.y + 0.5, z, 0.085, 0]); } });
  // once a row is full, spring spreads out to the edges by itself
  for (let k = 0; k < Math.floor(n / PER); k++) for (const s of [-1, 1]) { const x = clamp(pathX(rowZ(k)) + s * 2.4, -2.55, 2.55) + (vnoise(k * 3.1, s) - 0.5) * 0.3, z = rowZ(k) + 0.1; plots.push({ i: 1e4 + k * 2 + s, x, z, y: baseY(x, z), r: 0.52, side: s, stars: 2, kinds: [], seed: 0, g: 1, meadow: 1 }); }
  buildGround();
  G.plants = new Cards(plots.length * 22 + G.blossom.length + 200, { foot: 1 }); plots.forEach(q => addPlotPlants(q, G.plants));
  G.blossom.forEach(b => G.plants.put(b[0], b[1] - b[3] / 2, b[2], b[3], EX.plum, warmAt(b[0], b[2], true) * 0.6 + 0.06, { roll: b[4], sway: 0.05 }));
  // evergreen shrubs along the edges
  const r = mul(31); for (let z = 1.2; z < ze + 1; z += 0.55) for (const s of [-1, 1]) { const x = s * (3.55 + r() * 1.6), sz = 0.6 + r() * 0.75; G.plants.put(x, baseY(x, z) - 0.1, z, sz, EX.shrub, 0, { sway: 0.008, roll: (r() - 0.5) * 0.3 }); }
  G.plants.done();
  const gl = []; plots.forEach(q => { const g = mul(q.i * 19 + 3), n2 = Math.round(150 * Math.min(1, 80 / plots.length)); for (let k = 0; k < n2; k++) { const a = g() * TAU, d = (q.meadow ? 0 : 0.17) + Math.sqrt(g()) * 0.5 * q.r / 0.53, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d * 0.92; if (Math.abs(x - pathX(z)) < 0.2) continue; gl.push([x, groundY(x, z) - 0.012, z, (0.055 + g() * 0.085) * (d > 0.45 ? 0.75 : 1), g() * TAU, g(), q.i, warmAt(x, z, true)]); } }); if (gl.length) G.dyn.add(grass(gl));
  // canes, logs, paper lanterns
  if (G.canes.length) inst(new THREE.CylinderGeometry(0.011, 0.013, 0.95, 6), M.bamboo, G.canes); if (G.logs.length) inst(new THREE.CylinderGeometry(0.075, 0.08, 0.6, 12), M.bark, G.logs);
  if (G.lan.length) { const lt = G.lanT || (G.lanT = ctex(64, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#c8622a'); g.addColorStop(0.3, '#ffb45c'); g.addColorStop(0.55, '#ffe0a0'); g.addColorStop(1, '#d97a34'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(120,45,15,.4)'; for (let k = 0; k < 9; k++) x.fillRect(0, k * 7 + 3, w, 1.6); })), sph = new THREE.SphereGeometry(1, 16, 12); inst(sph, new THREE.MeshBasicMaterial({ map: lt, color: new THREE.Color(1.5, 1.25, 1.05) }), G.lan.map(l => [l[0], l[1], l[2], [l[3], l[3] * 1.15, l[3]]]), false); inst(new THREE.CylinderGeometry(0.5, 0.55, 0.22, 10), M.dark, G.lan.flatMap(l => [[l[0], l[1] + l[3] * 1.15, l[2], l[3]], [l[0], l[1] - l[3] * 1.13, l[2], l[3] * 0.9]]), false); G.lan.forEach(l => G.halo.push([l[0], l[1], l[2] + l[3] * 1.5, l[3] * 7.5])); }
  G.halos = new Cards(G.halo.length + 12, { blend: 1, add: 1, glow: 1, face: 1, order: 6 }); G.halo.forEach(h => G.halos.put(h[0], h[1], h[2], h[3], EX.glow, 0, { a: 0.55 })); [[-1.62, 1.95, 0.45, 1.7], [-0.08, 1.95, 0.45, 1.7], [WIN.x, WIN.y, 0.25, 2.8]].forEach(h => G.halos.put(h[0], h[1], h[2], h[3], EX.glow, 0, { a: h[3] > 2 ? 0.28 : 0.5 })); G.halos.done();
  // the path: flat stones to hop on, and boulders holding each step of the hill
  const st = [], pr = mul(12), pe = rowZ(rowsN) + 0.4; for (let z = 1.45; z < pe; z += 0.36) { const x = pathX(z) + (pr() - 0.5) * 0.07; st.push([x, baseY(x, z) + 0.0, z, [0.185 + pr() * 0.05, 0.04, 0.135 + pr() * 0.025], 0, (pr() - 0.5) * 0.8]); } inst(rockGeo(2), M.flag, st);
  const rk = [[], []]; for (let t = 0; riser(t) < ze - 0.5; t++) { const z = riser(t); for (let x = -3.2; x < 3.2;) { const w = 0.13 + pr() * 0.13; x += w; if (Math.abs(x - pathX(z)) > 0.3) rk[pr() < 0.5 ? 0 : 1].push([x, baseY(x, z - 0.1) - 0.13 + pr() * 0.03, z + 0.07, [w * 1.12, 0.11 + pr() * 0.08, 0.12 + pr() * 0.04], 0, pr() * 0.6 - 0.3]); x += w * 0.85; } } rk.forEach((l, i) => l.length && inst(rockGeo(7 + i * 5), M.stone, l));
  // bamboo fence, pines beyond it
  const fc = [], rl = []; for (const s of [-1, 1]) for (let z = 0.35; z < ze; z += 0.115) { const x = s * (2.95 + vnoise(z * 0.4, s) * 0.2); fc.push([x, baseY(x, z) + 0.33, z, [2.5, 0.92 + vnoise(z * 9, 4) * 0.12, 2.5], (pr() - 0.5) * 0.05, 0, (pr() - 0.5) * 0.06]); if (rl.length < 9999 && Math.round(z / 0.115) % 8 === 0) for (const h of [0.2, 0.55]) rl.push([x - s * 0.035, baseY(x, z + 0.46) + h, z + 0.46, [1.6, 1.0, 1.6], Math.PI / 2]); } const cg = new THREE.CylinderGeometry(0.0125, 0.0125, 0.95, 7); inst(cg, M.bamboo, fc); inst(cg, M.bamboo, rl, false);
  const pn = []; for (let z = 0.6; z < ze + 2; z += 1.45) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const x = s * (5.4 + k * 2.3 + pr() * 1.3), zz = z + pr() * 1.2; if (zz > rowZ(rowsN) - 1.5 && k < 2) continue; const sc = 0.75 + pr() * 0.55; pn.push([x, baseY(x, zz) - 0.35, zz, [sc, sc * (0.9 + pr() * 0.35), sc], 0, pr() * 6]); } for (let k = 0; k < 14; k++) pn.push([-13 + k * 2 + pr(), -0.6, -4.5 - pr() * 4, 1.1 + pr() * 0.6, 0, pr() * 6]); inst(G.pine || (G.pine = pineGeo()), M.pine, pn);
  // the cast
  veg = []; beds.forEach(q => { const mk = (k, dx, dz, r2, main) => { const v = new Veg(q, k, q.x + dx, q.z + dz, r2, main); v.warm = warmAt(v.x, v.z, true) + 0.05; v.y = groundY(v.x, v.z) + (main ? 0 : -0.005); veg.push(v); }; mk(q.kinds[0], 0, 0, 0.168, true); if (q.stars >= 2) mk(q.kinds[1], q.side * (0.27), 0.17, 0.112, false); });
  veg.sort((a, b) => a.z - b.z); G.cast = new Cards(veg.length + 4, {}); G.fx = new Cards(420, { blend: 1, glow: 1, face: 1, order: 8 }); const late = veg.find(v => v.main && v.kind === 4); if (late) late.late = true;
  newest = veg.filter(v => v.q.i === n - 1 && v.main)[0] || null; hider = null;
  if (n >= 2 && !arriving) { const pool = veg.filter(v => v.main && v !== newest && v.kind !== 2), rr = mul(visitN * 91 + n); if (pool.length) { hider = pool[Math.floor(rr() * pool.length)]; hider.hid = true; const sp = G.spots[Math.floor(rr() * G.spots.length)]; hider.spot = sp; hider.x = sp[0]; hider.z = sp[2]; hider.gy = sp[1]; hider.mood = 'hide'; } }
  G.moon.shadow.needsUpdate = true; U.uNew.value = -99; U.uG.value = 1;
}

// ---------- little things that float: sleepy zs, hearts, soil, petals, snow ----------
const fx = []; const puff = (cell, x, y, z, o) => { if (fx.length < 120) fx.push(Object.assign({ cell, x, y, z, vx: 0, vy: 0.2, vz: 0, g: 0, life: 1.6, t: 0, size: 0.13, spin: 0, grow: 0 }, o)); };
const flakes = Array.from({ length: 170 }, (_, i) => { const r = mul(i + 400); return [r(), r(), r(), 0.012 + r() * 0.02, 0.05 + r() * 0.06, r() * 7]; });

// ---------- the director ----------
let check = null, arrive = null, lastTouch = 0, shot = 'wide', shotAt = 0, idleN = 0;
const knock = () => { if (!check && !arrive) { check = { t: 0, fired: {} }; sfx('snort'); } };
const once = (o, k, f) => { if (!o.fired[k]) { o.fired[k] = 1; f(); } };
// bed i is new (was = 0) or has earned more stars than it had
function startArrival(list, i, was) {
  const now = list[i].stars, friend = was < 2 && now >= 2;
  rebuild(was && !friend ? list.map((b, k) => (k === i ? { ...b, stars: was } : b)) : list, true);
  const q = plots[i], v = was ? veg.filter(o => o.q === q && !o.main && friend) : veg.filter(o => o.q === q);
  arrive = { t: 0, q, v, fired: {}, grow: !was, list, over: 0 };
  if (!was) { q.g = 0.001; U.uNew.value = q.i; U.uG.value = 0.001; regrow(q); }
  snap = true;
}
function regrow(q) { const { xs, zs } = G, i0 = xs.findIndex(x => x > q.x - 1.1), i1 = xs.findIndex(x => x > q.x + 1.1), j0 = Math.max(0, zs.findIndex(z => z > q.z - 1.1)), j1 = zs.findIndex(z => z > q.z + 1.1); shapeGround(i0 < 0 ? 0 : i0, i1 < 0 ? xs.length : i1, j0, j1 < 0 ? zs.length : j1); }
const walkT = q => 1.5 + Math.min(1.1, q.z * 0.09);
function stepArrive(dt) {
  const a = arrive, q = a.q; a.t += dt; const wt = a.v.length ? walkT(q) : 0.2, t = a.t; G.doorWant = a.v.length && t < 1.0 ? 0.55 : 0; if (a.v.length) { once(a, 'door', () => sfx('door')); const hop = Math.floor((t - 0.35) / 0.42); if (hop >= 0 && t < 0.35 + wt && hop !== a.hop) { a.hop = hop; sfx('patter'); } }
  a.v.forEach((v, i) => { const u = clamp((t - 0.35 - i * 0.22) / wt, 0, 1), hops = Math.round(4 + q.z * 0.5), z = lerp(0.75, v.home[1], u), k = smooth((u - 0.72) / 0.28), x = lerp(pathX(z), v.home[0], k), ph = (u * hops) % 1; v.walk = u < 1; v.vis = t > 0.3 + i * 0.22; v.x = x; v.z = z; v.gy = z < 1.0 ? G.F : baseY(x, z); v.hop = u < 1 ? Math.sin(ph * Math.PI) * 0.2 : 0; v.sq = u < 1 ? (ph < 0.12 || ph > 0.88 ? 0.16 : -0.08) : 0; v.mood = u < 1 ? 'happy' : v.mood; v.roll = u < 1 ? Math.sin(u * hops * Math.PI) * 0.12 : 0;
    const d = t - 0.35 - i * 0.22 - wt; if (d >= 0) { v.sink = d < 0.35 ? 0 : lerp(0, SINK[v.kind], smooth((d - 0.35) / 0.8)); v.roll = d < 1.15 && d > 0.35 ? Math.sin(d * 30) * 0.16 : 0; v.gy = groundY(v.home[0], v.home[1]) + (1 - q.g) * 0.05; v.hop = d < 0.35 ? Math.sin((d / 0.35) * Math.PI) * 0.16 : 0; v.mood = d < 1.25 ? 'hope' : d < 2.1 ? 'phew' : 'sleep'; if (d > 0.35 && d < 1.1 && Math.random() < dt * 40) puff(EX.puff, v.x + (Math.random() - 0.5) * 0.2, v.gy + 0.05, v.z + 0.12, { vx: (Math.random() - 0.5) * 0.9, vy: 0.9 + Math.random() * 0.5, g: -4, life: 0.6, size: 0.075 }); } });
  const g = smooth((t - 0.35 - wt - 0.45) / 1.25); if (a.grow && g > 0 && q.g !== g) { q.g = Math.max(0.001, g); U.uG.value = g < 1 ? g * (1 + Math.sin(g * Math.PI) * 0.18) : 1; regrow(q); }
  if (g > 0.5) once(a, 'pop', () => { sfx('make'); if (!a.grow && !a.v.length) { const keep = arrive; rebuild(a.list, true); keep.q = plots[q.i]; arrive = keep; veg.filter(v => v.q === keep.q).forEach(v => v.poke(clock)); } // the third star lights a lantern
    for (let k = 0; k < 12; k++) puff(k % 3 ? EX.petal : EX.heart, q.x + (Math.random() - 0.5) * 0.5, q.y + 0.2, q.z + 0.1, { vx: (Math.random() - 0.5) * 0.5, vy: 0.4 + Math.random() * 0.4, g: -0.35, life: 1.6, size: 0.05 + Math.random() * 0.04, spin: 2 }); });
  if (t > wt + 3.1) { a.q.g = 1; if (a.grow) { regrow(a.q); G.ground.geometry.computeVertexNormals(); } U.uNew.value = -99; a.v.forEach(v => { v.walk = false; v.x = v.home[0]; v.z = v.home[1]; v.gy = undefined; v.vis = true; }); arrive = null; shotAt = clock; }
}
// the chef wakes, slides the door open and looks at a perfectly ordinary vegetable garden
function stepCheck(dt) {
  const c = check; c.t += dt; const t = c.t; c.up = seg(t, 0.2, 0.8); c.gone = seg(t, 1.1, 1.6) - seg(t, 11.2, 11.9); G.doorWant = t > 1.9 && t < 10.6 ? 1 : 0;
  if (t > 0.35) once(c, 'b', () => puff(EX.bang, WIN.x + 0.1, WIN.y + 0.62, 0.35, { vy: 0.08, life: 1.3, size: 0.34, pop: 1 }));
  if (t > 0.5) once(c, 'hush', () => sfx('hush')); if (t > 1.9) once(c, 'open', () => sfx('door')); if (t > 5) once(c, 'hm', () => sfx('mumble')); if (t > 10.6) once(c, 'shut', () => sfx('door'));
  veg.forEach(v => { if (v.hid) { v.mood = t > 0.7 && t < 11.2 ? 'freeze' : 'hide'; return; } const d = 0.55 + v.z * 0.055 + v.seed * 0.03 + (v.late ? 1.5 : 0), u = 11.0 + v.z * 0.05 + v.seed * 0.04; if (t > d && t < u) { if (v.shy) { v.cell = t > d + 0.5 ? (Math.sin(t * 1.5 + v.seed) > 0.93 ? EX.shieldB : EX.shieldA) : null; v.mood = 'shock'; v.want = 0; } else { v.mood = t < d + 0.22 ? 'shock' : 'freeze'; v.want = t < d + 0.18 ? -0.15 : DUCK[v.kind]; } v.busy = 1; if (!v.shy && t > d + 0.18) once(c, 'p' + v.home, () => { for (let k = 0; k < 3; k++) puff(EX.puff, v.x + (Math.random() - 0.5) * 0.16, v.y + 0.07, v.z + 0.12, { vx: (Math.random() - 0.5) * 0.7, vy: 0.7, g: -3.4, life: 0.5, size: 0.06 }); }); } else if (t >= u) { v.cell = null; v.want = t < u + 1.6 ? 0.0 : SINK[v.kind]; v.mood = t < u + 0.7 ? 'phew' : t < u + 1.9 ? 'happy' : 'sleep'; } });
  if (t > 5.1) once(c, 'q', () => puff(EX.q, DOOR.x + 0.42, G.F + 1.72, 0.55, { vy: 0.05, life: 1.7, size: 0.32, pop: 1 })); if (t > 8.0) once(c, 'n', () => puff(EX.note, DOOR.x + 0.4, G.F + 1.7, 0.5, { vy: 0.14, vx: 0.08, life: 2, size: 0.28, pop: 1 }));
  if (t > 14.6) { check = null; veg.forEach(v => { if (!v.hid) { v.mood = 'sleep'; v.want = SINK[v.kind]; v.cell = null; } }); shotAt = clock; }
}
function chefPose(t) { // t: seconds since the knock
  const z = lerp(-0.62, 0.36, seg(t, 2.3, 3.4)) - 1.0 * seg(t, 10.0, 10.9), walking = (t > 2.3 && t < 3.4) || t > 10; let p;
  if (walking) p = { clip: 'Casual_Walk', time: t * 1.0, fade: 0.15, face: 'awake' }; else if (t < 5.0) p = { clip: 'Look_Around_Dumbfounded', time: (t - 3.4) * 1.0 + 0.4, fade: 0.2, face: t < 4.2 ? 'wide' : 'awake', look: [0, 0.14, 0] }; else if (t < 7.6) p = { clip: 'Confused_Scratch', time: 0.4 + (t - 5.0) * 1.1, fade: 0.25, face: 'awake', look: [Math.sin(t * 1.7) * 0.25, 0.2, 0] }; else p = { clip: 'Shrug', time: Math.min(1.95, (t - 7.6) * 1.0), fade: 0.2, face: 'happy', look: [0, 0.1, 0] };
  G.chef.root.position.set(DOOR.x, G.F, z); G.chef.root.rotation.y = 0.18 + Math.PI * seg(t, 9.7, 10.2); return p;
}

// ---------- each moment ----------
let doorK = 0, yaw = 0, pitch = 0, dolly = 0, nextIdle = 6, zAt = 0; const keys = new Set();
function tick(dt) {
  clock += dt; const t = clock; U.uTime.value = t; G.doorWant = 0;
  if (arrive) stepArrive(dt); if (check) stepCheck(dt);
  doorK += (G.doorWant - doorK) * (1 - Math.exp(-dt * 5)); U.uDoor.value = doorK; G.door.position.x = DOOR.x - doorK * (DOOR.w - 0.06); G.door.position.z = -0.05 * smooth(doorK * 4); G.lDoor.intensity = 2.2 + doorK * 3.2;
  const cv = check && check.t > 2.0 && check.t < 11; G.chef.root.visible = !!cv; if (cv) G.chef.pose(chefPose(check.t), t, dt, check.t < 2.1); U.uChef.value = cv ? seg(check.t, 2.5, 3.4) * (1 - seg(check.t, 10, 10.7)) : 0;
  drawWindow(t, check ? check.up : 0, check ? clamp(check.gone, 0, 1) : 0);
  G.noren.forEach((n, k) => { n.rotation.x = Math.sin(t * 1.1 + k) * 0.03 + (cv ? 0.12 * Math.sin(t * 5 + k) * (1 - Math.min(1, Math.abs(check.t - 3) / 1.4)) : 0); }); if (G.crow) G.crow.rotation.z = 0.05 * Math.sin(t * 0.7) - 0.05;
  // the bamboo fills slowly, tips, and everyone near it flinches
  if (G.tok) { const c = t % 7, tip = seg(c, 5.6, 5.9) - seg(c, 6.3, 6.42); G.tok.rotation.z = -G.tokS * (-0.18 + tip * 0.75) + (c > 6.42 && c < 6.7 ? Math.sin(c * 60) * 0.02 : 0); if (c > 6.42 && c - dt <= 6.42 && !check && !arrive) { sfx('tok'); veg.filter(v => !v.hid && (v === newest || Math.hypot(v.x - G.tok.position.x, v.z - G.tok.position.z) < 2.4)).forEach(v => v.poke(t, 'shock', v === newest ? 1.4 : 0.7)); } } // it sounds just like a knife on a board, and the newest guest flinches hardest
  // someone always stirs
  if (!check && !arrive && t > nextIdle && veg.length) { nextIdle = t + 1.6 + Math.random() * 2; const v = veg[Math.floor(Math.random() * veg.length)]; if (!v.hid && v.until < t) v.poke(t, ['hope', 'happy', 'phew', 'hide'][Math.floor(Math.random() * 4)], 2.2); }
  if (hider && hider.hid && hider.back === undefined && !check && t > (G.gig || 3)) { G.gig = t + 5; puff(EX.note, hider.x + 0.1, hider.gy + 0.35, hider.z, { vy: 0.2, vx: 0.05, life: 2, size: 0.2, pop: 1 }); }
  if (t > zAt && !check) { zAt = t + 0.5; const s = veg.filter(v => v.mood === 'sleep' && v.main); if (s.length) { const v = s[Math.floor(Math.random() * s.length)]; puff(EX.z, v.x + 0.13, v.y + 0.36, v.z + 0.05, { vx: 0.06, vy: 0.17, life: 2.2, size: 0.085, grow: 0.05 }); } if (!s.length || Math.random() < 0.3) puff(EX.z, WIN.x + 0.45, WIN.y + 0.25, 0.3, { vx: 0.05, vy: 0.2, life: 2.6, size: 0.15, grow: 0.08 }); }
  const C = G.cast; C.n = 0; G.fx.n = 0;
  if (hider && hider.hid) G.fx.put(hider.home[0], hider.y + 0.03, hider.home[1] + 0.05, 0.3, EX.hole, 0, { a: 0.8 });
  veg.forEach(v => {
    if (arrive && arrive.v.includes(v)) { if (!v.vis) return; const y = v.gy + v.r * (1 - v.sink) + v.hop; C.put(v.x, y, v.z, v.r * 3.03, [MOODS.indexOf(v.mood), v.kind], v.warm + 0.25 * (1 - smooth(v.z / 4)), { sq: v.sq, roll: v.roll }); return; }
    if (v.back !== undefined) { v.back += dt / 1.6; const u = clamp(v.back, 0, 1), ph = (u * 6) % 1; v.x = lerp(v.spot[0], v.home[0], u); v.z = lerp(v.spot[2], v.home[1], u); v.hop = Math.sin(ph * Math.PI) * 0.24; v.gy = Math.max(baseY(v.x, v.z), lerp(v.spot[1] - 0.17, v.y, Math.min(1, u * 3))); if (u >= 1) { v.back = undefined; v.hid = false; v.gy = undefined; v.hop = 0; v.x = v.home[0]; v.z = v.home[1]; v.poke(t, 'happy', 2); hider = null; } C.put(v.x, v.gy === undefined ? v.y + v.r : v.gy + v.r + v.hop, v.z, v.r * 3.03, [1, v.kind], v.warm, { roll: Math.sin(u * 19) * 0.14 }); return; }
    if (v.hid) { const peek = Math.sin(t * 0.8) * 0.02; C.put(v.x, v.gy + peek, v.z, v.r * 3.03, [MOODS.indexOf(v.mood), v.kind], warmAt(v.x, v.z, true) + 0.25, { roll: Math.sin(t * 0.8) * 0.06 }); return; }
    let want = v.want; if (!check) { if (t < v.until) want = v.mood === 'happy' ? -0.05 : SINK[v.kind] * 0.4; else { v.mood = 'sleep'; want = SINK[v.kind]; } }
    v.sink += (want - v.sink) * (1 - Math.exp(-dt * (check ? 17 : 9))); const br = Math.sin(t * 1.7 + v.seed * 5), j = v.jump !== undefined ? t - v.jump : 9, hop = v.mood === 'happy' && t < v.until ? Math.abs(Math.sin(j * 6)) * 0.07 * Math.max(0, 1 - j * 0.45) : 0, shake = v.mood === 'freeze' && v.shy ? Math.sin(t * 47) * 0.012 : 0;
    C.put(v.x + shake * 0.4, v.y + v.r * (1 - v.sink) + hop, v.z, v.r * 3.03, v.cell || [MOODS.indexOf(v.mood), v.kind], v.warm, { sq: v.mood === 'sleep' ? br * 0.022 : -hop * 0.7, roll: v.mood === 'sleep' ? Math.sin(v.seed * 7) * 0.13 + br * 0.012 : Math.sin(j * 8) * 0.09 * Math.max(0, 1 - j * 0.4) + shake });
  }); C.done();
  // snow, petals, fireflies, and whatever is floating
  if (G.blossom.length && Math.random() < dt * 2.2) { const b = G.blossom[Math.floor(Math.random() * G.blossom.length)]; puff(EX.petal, b[0], b[1], b[2], { vx: 0.12 + Math.random() * 0.12, vy: -0.16, vz: 0.05, life: 6, size: 0.05, spin: 1.4 }); }
  for (let i = fx.length - 1; i >= 0; i--) { const p = fx[i]; p.t += dt; if (p.t > p.life) { fx.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const u = p.t / p.life; G.fx.put(p.x, p.y, p.z, (p.size + p.grow * u) * (p.pop ? Math.min(1, smooth(p.t / 0.18) * 1.08) : 1), p.cell, 0, { a: Math.min(1, (1 - u) * 3) * Math.min(1, p.t * 9), roll: p.spin * p.t * 1.7 + (p.cell === EX.z ? Math.sin(p.t * 3) * 0.15 : 0) }); }
  const cz = cam.position.z, cy = cam.position.y; flakes.forEach(f => { const h = 6, y = ((f[1] - t * f[4] * 1.1) % 1 + 1) % 1; G.fx.put((f[0] - 0.5) * 9 + Math.sin(t * 0.5 + f[5]) * 0.25, cy + 1.5 - (1 - y) * h, cz - 1.6 - f[2] * 11, f[3] * 1.9, EX.soft, 0, { a: 0.7 }); });
  const nf = Math.min(26, Math.floor(N * 0.6)); for (let i = 0; i < nf; i++) { const q = plots[(i * 7) % N], a = t * (0.25 + (i % 5) * 0.06) + i * 2.1; G.fx.put(q.x + Math.cos(a) * 0.5, q.y + 0.35 + Math.sin(a * 1.7) * 0.16, q.z + Math.sin(a) * 0.45, 0.13, EX.glow, 0, { a: Math.max(0, Math.sin(t * 1.4 + i * 1.9)) * 0.9 }); }
  G.fx.done(); moveCam(dt);
  // left alone, the garden shows itself off
  if (guest && t - lastTouch > 9 && !check && !arrive && t - shotAt > 9) { shotAt = t; if (idleN++ % 2) knock(); else shot = 'near'; }
  if (shot === 'near' && t - shotAt > 8) { shot = 'wide'; shotAt = t; }
}

// ---------- camera: it steps back as the garden grows, and never further than about sixty beds ----------
const P0 = V(0, 0, 0), L0 = V(0, 0, 0), eye = V(0, 1, 5), look = V(0, 0, 0); let snap = true, openAt = 0;
function wideShot() {
  const asp = innerWidth / innerHeight, wide = smooth((asp - 0.7) / 0.7), rows = Math.ceil(Math.max(1, N) / PER), L = rowZ(rows - 1), k = clamp((rows - 1) / 14, 0, 1) * lerp(0.12, lerp(0.72, 1, wide), smooth((clock - openAt - 2.2) / 4)), s = Math.sqrt(k); // opens close to the newest beds, then steps back
  const few = (1 - wide) * (1 - smooth((rows - 1) / 3)), f = few * 5 + lerp(lerp(48, 54, k), lerp(38, 40, k), wide), yL = baseY(0, L + 0.3);
  P0.set(lerp(0.4, 0.3, Math.sqrt(k)) + wide * lerp(0.5, 1.6, k), yL + lerp(1.75, 5.1, Math.pow(k, 0.7)) - wide * k * 1.1, L + lerp(5.0, 6.7, Math.pow(k, 0.6)) + wide * lerp(0.1, 0.6, k));
  const down = Math.atan2(P0.y - yL, P0.z - L - 0.3), pit = down - f * lerp(0.29, 0.37, Math.pow(k, 0.3)) * Math.PI / 180, far = lerp(4, 12, k); L0.set(lerp(0.1, -0.1, Math.sqrt(k)) - wide * 0.05, P0.y - Math.tan(pit) * far, P0.z - far);
  P0.x += few * 0.22; L0.x += few * 0.24; // with only a bed or two, the sleeping chef's whole window fits in
  P0.z -= dolly; L0.z -= dolly; P0.y += dolly * DROP / ROW / 2; L0.y += dolly * DROP / ROW / 2; return f;
}
let fov = 45;
function moveCam(dt) {
  if (keys.has('j')) yaw += dt * 0.9; if (keys.has('l')) yaw -= dt * 0.9; if (keys.has('i')) pitch += dt * 0.6; if (keys.has('k')) pitch -= dt * 0.6; yaw = clamp(yaw, -0.75, 0.75); pitch = clamp(pitch, -0.3, 0.45); dolly = clamp(dolly, 0, Math.max(0, rowZ(Math.ceil(N / PER) - 1) - 3));
  const f = wideShot(), wide = innerWidth / innerHeight > 1; let rate = 1.7;
  if (check && check.t > 0.15 && check.t < 14) { yaw *= Math.exp(-dt * 3); pitch *= Math.exp(-dt * 3); const a = seg(check.t, 0, 14); P0.set(wide ? 0.95 : 0.36, 1.16, (wide ? 4.85 : 5.1) - a * 0.2); L0.set(wide ? 0.0 : -0.22, wide ? 0.52 : 0.72, 0.5); if (check.t > 11.2) { P0.set(0.5, 1.05, 5.0); L0.set(0.0, 0.35, 1.7); } rate = 2.6; }
  if (arrive) { const q = arrive.q, v = arrive.v[0], late = smooth((arrive.t - 0.9) / 1.2); const tx = lerp(DOOR.x, q.x, late), tz = lerp(1.2, q.z, late), ty = lerp(0.6, q.y + 0.12, late); L0.set(tx, ty, tz); P0.set(lerp(tx + 0.3, q.x + 0.15, late), ty + lerp(0.75, 0.95, late), tz + lerp(3.2, 1.9, late)); rate = 4; }
  if (shot === 'treat' && G.treat && !check && !arrive) { const [x, y, z, d] = G.treat; L0.set(x, y, z); P0.set(x * 0.55, y + 0.75, z + d); rate = 3; }
  if (shot === 'near' && !check && !arrive && veg.length) { const u = (clock - shotAt) / 8, L = rowZ(Math.ceil(N / PER) - 1), z = lerp(L, Math.max(Z0, L - 5), smooth(u)), y = baseY(0, z); P0.set(0.5 - u * 0.5, y + 0.95, z + 2.4); L0.set(-0.15, y + 0.15, z); }
  if (film) { const q = film(clock - openAt, { P0, L0, rowZ, baseY, plots, N, DOOR, PER, pathX, treat: G.treat, check, arrive }); if (q) { rate = q.rate || 2; if (q.snap) snap = true; } }
  if (snap || reduced) { eye.copy(P0); look.copy(L0); snap = false; } else { const k = 1 - Math.exp(-dt * rate); eye.lerp(P0, k); look.lerp(L0, k); }
  const d = eye.clone().sub(look), sp = new THREE.Spherical().setFromVector3(d); sp.theta += yaw + (reduced ? 0 : Math.sin(clock * 0.16) * 0.025); sp.phi = clamp(sp.phi - pitch, 0.3, 1.56); d.setFromSpherical(sp); cam.position.copy(look).add(d); { const side = Math.max(2.2, Math.abs(P0.x) + 0.4); cam.position.x = clamp(cam.position.x, -side, side); } cam.position.y = Math.max(cam.position.y, baseY(cam.position.x, cam.position.z) + 0.3); cam.lookAt(look); fov = film && film.fov || f; if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
  G.sky.position.set(cam.position.x * 0.92, cam.position.y + 21.5, cam.position.z - 46);
  { const cz2 = cam.position.z, el = Math.atan2(4.5 - cam.position.y, cz2 + 1.7) + 0.045, D = 45; G.moonS.position.set(cam.position.x - D * lerp(0.1, 0.27, smooth(innerWidth / innerHeight - 0.6)), cam.position.y + Math.tan(el) * D, cz2 - D); G.moonS.quaternion.copy(cam.quaternion); }
}
const draw = () => R.render(scene, cam);
let quality = Math.min(devicePixelRatio || 1, 1.5);
function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(quality); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); snap = true; }

// ---------- fingers and keys ----------
function pick(px, py) { const v = V(0, 0, 0); let best = null, bd = 46; veg.forEach(g => { if (g.cell) return; v.set(g.x, g.hid ? g.gy : g.y + g.r * 0.5, g.z).project(cam); if (v.z > 1) return; const d = Math.hypot((v.x * 0.5 + 0.5) * innerWidth - px, (0.5 - v.y * 0.5) * innerHeight - py); if (d < bd) { bd = d; best = g; } }); if (best) return best; for (const [x, y, z] of [[DOOR.x, 1.2, 0], [WIN.x, WIN.y, 0]]) { v.set(x, y, z).project(cam); if (Math.hypot((v.x * 0.5 + 0.5) * innerWidth - px, (0.5 - v.y * 0.5) * innerHeight - py) < 70) return 'door'; } return null; }
function touch(px, py) { const g = pick(px, py); if (g === 'door') return knock(); if (!g || check || arrive) return; if (g.hid) { if (g.back === undefined) { g.back = 0; sfx('ding'); for (let k = 0; k < 6; k++) puff(EX.heart, g.x, g.gy + 0.15, g.z + 0.1, { vx: (Math.random() - 0.5) * 0.6, vy: 0.5 + Math.random() * 0.3, g: -0.4, life: 1.3, size: 0.09 }); } return; } g.poke(clock); sfx('yay'); puff(EX.heart, g.x, g.y + 0.38, g.z, { vy: 0.28, life: 1.3, size: 0.1 }); veg.filter(o => o !== g && !o.hid && Math.hypot(o.x - g.x, o.z - g.z) < 0.9).forEach(o => { o.until = clock + 1.6; o.mood = 'hope'; }); }
let down = null; const user = () => { lastTouch = shotAt = clock; shot = 'wide'; };
canvas.addEventListener('pointerdown', e => { if (!on || !built) return; down = [e.clientX, e.clientY, 0]; user(); });
addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down[0], dy = e.clientY - down[1]; down[2] += Math.abs(dx) + Math.abs(dy); down[0] = e.clientX; down[1] = e.clientY; if (down[2] > 8 && guest) { yaw -= dx * 0.004; dolly += dy * 0.02; user(); } });
addEventListener('pointerup', e => { if (down && on && down[2] <= 8) { if (guest) touch(e.clientX, e.clientY); else Garden.skip(); } down = null; });
canvas.addEventListener('wheel', e => { if (guest) { dolly -= e.deltaY * 0.005; user(); } }, { passive: true });
addEventListener('keydown', e => {
  if (!on) return; const k = e.key.toLowerCase();
  if ('ijkl'.includes(k)) { keys.add(k); user(); }
  else if (k === 'escape') { e.preventDefault(); Garden.skip(); }
  else if (k === ' ' || k === 'enter') { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); if (guest) { user(); if (built) knock(); } else Garden.skip(); }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
addEventListener('resize', () => { if (on && built) size(); });

// ---------- the first build, out of sight ----------
let built = false, on = false, guest = false; // guest: the player is visiting, rather than passing through after a level
function build() {
  const S = window.Scenes.share(), { T } = S.assets, P = S.K.props; R = S.R; G.home = S;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b1430); scene.fog = new THREE.FogExp2(0x1c2f5c, 0.022); cam = new THREE.PerspectiveCamera(45, 1, 0.1, 120);
  const own = t => { const c = t.clone(); c.repeat.set(1, 1); c.needsUpdate = true; return c; };
  [G.sheet, G.norm] = sheet(); U = { uWedge: { value: wedgeTex() }, uNoise: { value: noiseTex() }, uDoor: { value: 0 }, uChef: { value: 0 }, uTime: { value: 0 }, uNew: { value: -99 }, uG: { value: 1 }, uMoonC: { value: new THREE.Color(0.50, 0.66, 1.05) }, uAmb: { value: new THREE.Color(0.50, 0.56, 0.80) } };
  scene.add(new THREE.HemisphereLight(0x86a4e4, 0x4a5480, 1.05));
  const moon = new THREE.DirectionalLight(0xa9c4ff, 2.1); moon.position.set(-9, 15, -4); moon.target.position.set(0, -1.5, 7.5); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); const sc = moon.shadow.camera; sc.left = -11; sc.right = 11; sc.top = 11; sc.bottom = -11; sc.near = 1; sc.far = 45; moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.03; moon.shadow.radius = 3; moon.shadow.autoUpdate = false; scene.add(moon, moon.target); G.moon = moon; // nothing big moves, so the shadows are drawn once
  G.lDoor = new THREE.PointLight(0xffa858, 3.2, 7, 1.7); G.lDoor.position.set(-0.5, 2.3, 1.7); const l2 = new THREE.PointLight(0xffb768, 1.5, 6, 1.7); l2.position.set(WIN.x, 1.5, 0.75); scene.add(G.lDoor, l2);
  G.sky = new THREE.Mesh(new THREE.PlaneGeometry(74, 62), new THREE.MeshBasicMaterial({ map: skyTex(), fog: false, toneMapped: false, depthWrite: false })); G.sky.renderOrder = -10; G.sky.frustumCulled = false; scene.add(G.sky);
  G.moonS = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ map: moonTex(), fog: false, toneMapped: false, transparent: true, depthWrite: false })); G.moonS.renderOrder = -9; scene.add(G.moonS);
  buildHouse({ walnut: own(T.walnut), plaster: own(T.plaster) });
  // copies of the kitchen's props, with their own materials so the kitchen keeps its look
  const put = (name, s, x, y, z, ry, hang) => {
    const o = P[name].clone(true), h = new THREE.Group(); o.position.set(0, 0, 0); const bb = new THREE.Box3().setFromObject(o); o.position.y = -(hang ? bb.max.y : bb.min.y);
    o.traverse(m => { if (!m.isMesh) return; m.castShadow = !hang; m.receiveShadow = true; m.material = m.material.clone(); m.material.metalness = Math.min(m.material.metalness, 0.2); if (hang) { m.material.emissive = new THREE.Color(0xff7a3c); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = 2.4; } });
    h.add(o); h.scale.setScalar(s); h.position.set(x, y, z); h.rotation.y = ry; scene.add(h);
  };
  put('lantern', 0.23, -1.62, 2.2, 0.32, 0.4, true); put('lantern', 0.23, -0.1, 2.2, 0.32, 2.1, true); put('barrels', 0.42, -2.3, 0, 0.62, 0.4); put('crate', 0.27, 1.72, 0.24, 0.44, 0.25); put('bonsai', 0.2, 0.35, 0.24, 0.45, -0.2); put('stool', 0.17, -2.75, 0, 1.25, 0.3);
  G.chef = S.K.chef; built = true;
}
// there is only one chef, so he goes back and forth between the kitchen and the garden
const borrowChef = yes => { (yes ? scene : G.home.scene).add(G.chef.root); G.chef.root.visible = !yes; };
const ready3D = () => { if (built) return true; if (!window.Scenes || !window.Scenes.ready) return false; try { build(); return true; } catch (e) { console.warn('The garden could not start in 3D, so it is painted flat.', e); return false; } };

// ---------- without 3D: the same beds, veg and naps, painted flat in front of a still picture of the house ----------
const Flat = (() => {
  const c = $('gardenFlat'), x = c.getContext('2d'), im = new Image(); let t = 0, timer = 0, from = null, poke = -1, spots = [];
  function paint() {
    const dpr = Math.min(2, devicePixelRatio || 1), n = saved.length, w = c.width = innerWidth * dpr, h = c.height = innerHeight * dpr, ok = im.naturalWidth > 0, hw = Math.min(w * 1.02, h * 0.95), hh = ok ? hw * im.naturalHeight / im.naturalWidth : h * 0.4;
    let g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2b3f70'); g.addColorStop(0.35, '#8c86a6'); g.addColorStop(0.6, '#8398cc'); g.addColorStop(1, '#a9bfe8'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    const shown = Math.min(n, 40), rows = Math.max(1, Math.ceil(shown / 4)), top = hh * lerp(1, 0.62, clamp((rows - 2) / 8, 0, 1)), dy = Math.min(h * 0.125, (h - top - 60 * dpr) / rows), m = Math.min(w, h * 0.75);
    if (ok) x.drawImage(im, (w - hw) / 2, top - hh, hw, hh); g = x.createLinearGradient(0, top - h * 0.05, 0, top); g.addColorStop(0, 'rgba(140,134,166,0)'); g.addColorStop(1, '#8c86a6'); x.fillStyle = g; x.fillRect(0, top - h * 0.05, w, h * 0.05 + 1);
    const at = i => { const k = Math.floor(i / 4), u = (k + 1) / rows, s = Math.min(m * 0.085, dy * 0.62) * (0.72 + 0.28 * u); return [w / 2 + ((i % 4) - 1.5) * m * 0.24 + (k % 2 ? 1 : -1) * m * 0.02, top + dy * (k + 0.55), s]; };
    const first = n - shown, walk = from === null ? 1 : clamp((t - 0.3) / 1.8, 0, 1), grown = from === null ? 1 : smooth((t - 2.3) / 0.9), size = i => (first + i === from ? grown : 1); spots = [];
    for (let i = 0; i < shown; i++) { const [px, y, s] = at(i), r = s * 2.3 * size(i); if (r < 1) continue; x.save(); x.translate(px, y + s * 0.7); x.scale(1, 0.42); g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, '#2f5a22'); g.addColorStop(0.62, '#46752f'); g.addColorStop(0.8, 'rgba(90,130,80,.75)'); g.addColorStop(1, 'rgba(120,150,130,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.restore(); }
    for (let i = 0; i < shown; i++) {
      const b = saved[first + i], [px, y, s0] = at(i), r = mul(first + i + 5), s = s0, k0 = size(i); spots.push([px / dpr, y / dpr, s * 1.6 / dpr, i]);
      const moving = first + i === from && walk < 1, awake = i === poke || first + i === from || i === Math.floor(t / 2) % shown;
      for (let k = -4; k <= 4; k++) { x.save(); x.translate(px + k * s * 0.33, y + s * 0.45); x.rotate(k * 0.16 + Math.sin(t + k) * 0.03); x.scale(k0, k0); x.fillStyle = k % 2 ? '#2f6b2c' : '#4f963c'; x.beginPath(); x.ellipse(0, -s * 0.45, s * 0.13, s * (0.6 + r() * 0.3), 0, 0, 7); x.fill(); x.restore(); }
      x.save();
      if (moving) x.translate(lerp(w / 2 - hw * 0.1, px, walk), lerp(top - s * 0.4, y, walk) - Math.abs(Math.sin(walk * 16)) * s * 0.5);
      else { x.beginPath(); x.rect(px - s * 2, y - s * 3, s * 4, s * 3.62); x.clip(); x.translate(px, y + Math.sin(t * 1.7 + i) * s * 0.03); }
      Art.piece(x, b.kinds[0], 0, s, { mood: awake ? 'happy' : 'sleep', t }); x.restore();
      if (!moving) { x.fillStyle = '#4a2c1a'; x.beginPath(); x.ellipse(px, y + s * 0.68, s * 0.85, s * 0.19, 0, 0, 7); x.fill(); }
      for (let k = 0; k < 2 + b.stars * 2; k++) { const a = px + (r() - 0.5) * s * 3.4, e = y + s * (0.75 + r() * 0.55); x.fillStyle = ['#fff', '#f7a8c0', '#a9b8ff'][Math.floor(r() * 3)]; for (let j = 0; j < 5; j++) { x.beginPath(); x.arc(a + Math.cos(j * 1.257) * s * 0.07 * k0, e + Math.sin(j * 1.257) * s * 0.06 * k0, s * 0.055 * k0, 0, 7); x.fill(); } x.fillStyle = '#ffd04a'; x.beginPath(); x.arc(a, e, s * 0.045 * k0, 0, 7); x.fill(); }
    }
  }
  const stop = () => { clearInterval(timer); c.hidden = true; };
  c.addEventListener('pointerdown', e => { if (!guest) return Garden.skip(); const hit = spots.find(q => Math.hypot(q[0] - e.clientX, q[1] - e.clientY) < q[2]); if (hit) { poke = hit[3]; sfx('yay'); } });
  return {
    get t() { return t; }, paint, stop, step: d => { t += d; paint(); },
    start(list, i = null) { stop(); saved = list; N = list.length; t = 0; poke = -1; from = i; if (!im.src) im.src = 'models/garden-house.webp'; im.onload = paint; c.hidden = false; paint(); timer = setInterval(() => { t += 0.066; paint(); if (plan) plan(t); }, 66); },
  };
})();

// ---------- coming and going ----------
let film = null; // a camera of its own (see tour)
let raf = 0, last = 0, slow = 0, frames = 0, plan = null, finish = null; // plan: called every frame with the time since the garden opened, until it calls finish
const veil = $('veil'), dark = async () => { veil.classList.add('on'); await new Promise(r => setTimeout(r, reduced ? 0 : 340)); };
function loop(now) {
  if (!on || !built) return; raf = requestAnimationFrame(loop); if (document.hidden) { last = now; return; }
  const el = Math.max(0, now - last) / 1000, dt = Math.min(0.05, el); // the first frame can carry a time from before the garden opened
  last = now; tick(dt); draw(); if (plan) plan(clock - openAt);
  // too slow for this device? draw fewer pixels
  if (el > 0.03) slow++; if (++frames >= 60) { if (slow > 30 && quality > 0.75) { quality = Math.max(0.75, quality * 0.8); const s = snap; size(); snap = s; } slow = frames = 0; }
}
// Shows the garden until something calls finish. begin3 and beginFlat set the picture up.
async function run(list, o) {
  if (on || !list.length) return;
  on = true; guest = !!o.guest; down = null; keys.clear(); yaw = pitch = dolly = 0; let done; const over = new Promise(r => (done = r)); finish = done;
  await dark(); if (window.Scenes) window.Scenes.stopLive();
  const three = ready3D();
  visitN = Math.floor(Math.random() * 1e6); shot = 'wide'; idleN = 0; openAt = lastTouch = shotAt = clock; nextIdle = clock + 2; G.gig = clock + 3; zAt = clock;
  if (three) { borrowChef(true); snap = true; o.begin3(); size(); tick(0.016); snap = true; tick(0.016); draw(); canvas.classList.add('cut', 'on'); canvas.offsetWidth; canvas.classList.remove('cut'); last = performance.now(); slow = frames = 0; raf = requestAnimationFrame(loop); }
  else o.beginFlat();
  plan = o.plan(three); $('gardenBack').hidden = !guest; if (document.activeElement) document.activeElement.blur(); // so Space knocks, instead of pressing a button
  veil.classList.remove('on'); await over; await dark();
  plan = finish = null; on = guest = false; cancelAnimationFrame(raf); check = arrive = null; $('gardenBack').hidden = true; Flat.stop();
  if (built) borrowChef(false); canvas.classList.add('cut'); canvas.classList.remove('on'); canvas.offsetWidth; canvas.classList.remove('cut');
  setTimeout(() => veil.classList.remove('on'), 60); // lifts on whatever the game shows next
}
const Garden = {
  get open() { return on; },
  // build ahead of time, while a card is up, so opening doesn't stutter
  prepare(list) { if (on || built || !list.length || !ready3D()) return; borrowChef(true); G.chef.root.visible = true; rebuild(list); size(); tick(0.016); G.chef.root.visible = true; if (R.compileAsync) R.compileAsync(scene, cam).catch(() => {}); borrowChef(false); window.Scenes.relive({}); },
  // after a level. i: the bed, was: the stars it had before (0 for a new bed), show: "watch it play" stays to look round
  arrive(list, i, was, show) {
    return run(list, {
      begin3() { startArrival(list, i, was); }, beginFlat() { Flat.start(list, i); },
      plan(three) {
        if (!three) return t => { if (t > 4.4) finish(); };
        let end = 0, woke = false;
        return () => {
          if (arrive || check) return;
          if (!end) { end = clock + (G.treat && !was ? 3 : 1.1); shot = G.treat && !was ? 'treat' : 'wide'; if (G.treat && !was) sfx('ding'); return; }
          if (clock < end) return;
          if (show && !woke && N % 3 === 0) { woke = true; knock(); return; }
          finish();
        };
      },
    });
  },
  visit(list) { return run(list, { guest: true, begin3: () => rebuild(list), beginFlat: () => Flat.start(list), plan: () => null }); },
  // "watch it play" with nothing new to plant: a look round, and the chef comes to the door
  show(list) { return run(list, { begin3: () => rebuild(list), beginFlat: () => Flat.start(list), plan(three) { let woke = false; return t => { if (!three) { if (t > 6) finish(); } else if (t > 5 && !check) { if (woke) finish(); else { woke = true; knock(); } } }; } }); },
  skip() { if (finish) finish(); },
  // for watch/: a visit with a plan and a camera of its own. o.arrive = [bed, stars before] brings somebody new
  tour(list, o) { return run(list, { begin3() { film = o.film || null; if (o.arrive) startArrival(list, ...o.arrive); else rebuild(list); }, beginFlat: () => Flat.start(list), plan: () => t => o.plan(t, { knock, done: finish, busy: !!(check || arrive), veg, clock, find() { if (hider && hider.hid && hider.back === undefined) { hider.back = 0; } } }) }).then(() => { film = null; }); },
  // for tests: stop the clock, step it by hand, and look at one picture
  _step(sec, d = 1 / 15) { cancelAnimationFrame(raf); if (!built) return Flat.step(sec); for (let k = 0; k < Math.round(sec / d) && on; k++) { tick(d); if (plan) plan(clock - openAt); } draw(); },
  _: { knock, touch, get veg() { return veg; }, get hider() { return hider; }, get built() { return built; }, get busy() { return !!(check || arrive); }, get info() { return R.info.render; }, get cam() { return cam; } },
};
$('gardenBack').addEventListener('click', () => Garden.skip());
// the phone took the graphics away: carry on in the painted garden
addEventListener('kitchenlost', () => { built = false; cancelAnimationFrame(raf); check = arrive = null; if (on) { Flat.start(saved); plan = guest ? null : t => { if (t > 2) finish(); }; } });
window.Garden = Garden;
