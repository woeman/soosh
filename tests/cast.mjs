// Draws every face, act and escape of one veg on a sheet, big and at phone size, to check the characters by eye.
// Run: node tests/cast.mjs 4 /tmp/shiitake   (piece type, then where to put the pictures). "all" draws the resting faces of the whole cast.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
const [who = 'all', out = '/tmp/cast', only = ''] = process.argv.slice(2);
const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
let chromium, launch = { headless: true };
try { ({ chromium } = await import('playwright-core')); const Ch = (await import('@sparticuz/chromium')).default; launch = { executablePath: process.env.CHROMIUM || await Ch.executablePath(), args: Ch.args, headless: true }; }
catch (e) { const { createRequire } = await import('node:module'); ({ chromium } = createRequire(import.meta.url)('playwright')); }
const b = await chromium.launch(launch);
const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
p.on('pageerror', e => console.log('PAGEERROR', e.message));
p.on('console', m => m.type() === 'error' && console.log(m.text()));
await p.setContent('<!DOCTYPE html><body></body>');
const files = who === 'all' ? readdirSync(new URL('../src/cast/', import.meta.url)).filter(f => /^\d.*\.js$/.test(f)) : readdirSync(new URL('../src/cast/', import.meta.url)).filter(f => f.startsWith(who + '-'));
await p.addScriptTag({ content: ['logic.js', 'art.js', 'cast/cast.js', ...files.map(f => 'cast/' + f)].map(src).join('\n') + '\nObject.assign(window, { Art, Cast });' });
const pics = await p.evaluate(({ who, only }) => {
  const made = {}, errs = [];
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#e8c086'; x.fillRect(0, 0, w, h); x.font = '13px sans-serif'; return [c, x]; };
  const label = (x, s, a, b) => { x.fillStyle = '#3b2418'; x.fillText(s, a, b); };
  const cell = (x, cx, cy, r) => { x.strokeStyle = 'rgba(120,70,30,0.35)'; x.lineWidth = 1; x.strokeRect(cx - r * 1.25, cy - r * 1.25, r * 2.5, r * 2.5); };
  const put = (x, t, cx, cy, r, f) => { x.save(); x.translate(cx, cy); try { Art.pieceFast(x, t, 0, r, { t: 1.3, seed: 1.3, lx: 0.3, ly: -0.2, wob: 0.25, mood: 'scared', ...f }, 1); } catch (e) { errs.push(e.stack.split('\n').slice(0, 3).join(' ')); } x.restore(); };
  const save = (n, c) => { made[n] = c.toDataURL('image/png'); };
  const MOODS = ['scared', 'shock', 'squeeze', 'freeze', 'phew', 'hope', 'happy', 'sleep', 'chatter', 'cry', 'hide'];
  if (who === 'all') {
    const [c, x] = sheet(1150, 740);
    for (let t = 0; t < 7; t++) MOODS.forEach((m, j) => { if (!t) label(x, m, 30 + j * 102, 16); put(x, t, 60 + j * 102, 75 + t * 100, 36, { mood: m, blink: 0 }); });
    save('moods', c); return { made, errs };
  }
  const t = +who, V = Cast.WHO[t];
  { const [c, x] = sheet(1150, 220); MOODS.forEach((m, j) => { label(x, m + (V.faces && V.faces[m] ? '' : ' (shared)'), 10 + j * 103, 16); cell(x, 60 + j * 103, 80, 38); put(x, t, 60 + j * 103, 80, 38, { mood: m }); put(x, t, 60 + j * 103, 175, 17, { mood: m }); }); save('faces', c); }
  const acts = [...(V.idles || []).map((a, i) => ['idle' + i, a, 0]), ...Object.entries(V.on || {}).map(([k, a]) => [k, a, 1])];
  const HELD = { picked: 'shock', bumped: 'shock', hush: 'freeze', phew: 'phew', hope: 'hope', fall: 'squeeze' }, N = 9;
  acts.forEach(([name, a]) => {
    if (only && name !== only) return;
    const [c, x] = sheet(1150, 250), held = HELD[name], len = held ? { bumped: 0.6, phew: 0.9 }[name] || a.dur + 2 : a.dur;
    for (let j = 0; j < N; j++) {
      const s = 0.04 * len + (j / (N - 1)) * 0.92 * len, k = Cast.Kit.smooth, w = Math.min(k(s / 0.16), held ? 1 : k((len - s) / 0.16));
      const f = { mood: held || 'scared', act: a, a: s, q: Math.min(1, s / a.dur), w, t: 1.3 + s, blink: 0 };
      label(x, `${name} ${s.toFixed(2)}s`, 20 + j * 126, 16); cell(x, 66 + j * 126, 105, 44); put(x, t, 66 + j * 126, 105, 44, f); put(x, t, 66 + j * 126, 215, 17, f);
    }
    save('act-' + name, c);
  });
  const E = V.escape;
  if (E && (!only || only === 'escape')) {
    const cs = 100, r = 40, M = 12;
    const step = (x, ox, oy, tt, f0, p, sc) => { const f = { mood: 'happy', act: E, tt, a: tt, w: 1, pace: 1, t: 1.3 + tt, blink: 0, ...f0 }; x.save(); x.translate(ox, oy); if (p.shadow && !f.fly) { x.fillStyle = 'rgba(50,25,10,0.22)'; x.beginPath(); x.ellipse(0, r * 1.15 - (p.y || 0) * cs, r * 0.5, r * 0.13, 0, 0, 7); x.fill(); } x.rotate(p.rot || 0); x.scale(sc * (p.sx || 1), sc * (p.sy || 1)); put(x, t, 0, 0, r, f); x.restore(); };
    { const [c, x] = sheet(1200, 1000); // each moment in its own box, with how far it has got
      for (let j = 0; j < M; j++) { const tt = (j / (M - 1)) * E.dur * 0.98, p = E.run({ tt, q: tt / E.dur, seed: 1.3, t: 1.3 + tt, pace: 1, a: tt }); const cx = 150 + (j % 4) * 300, cy = 190 + ((j / 4) | 0) * 330; label(x, `${tt.toFixed(2)}s x ${(p.x || 0).toFixed(1)} y ${(p.y || 0).toFixed(1)} cells`, cx - 110, cy - 160); cell(x, cx, cy, r * 2.4); step(x, cx, cy + Math.max(-1.2, Math.min(0.4, p.y || 0)) * 60, tt, { q: tt / E.dur }, { ...p, y: Math.max(-1.2, Math.min(0.4, p.y || 0)) * 0.6 }, 1); }
      save('escape-run', c); }
    { const [c, x] = sheet(1200, 700); // the real path across the board, at a quarter size
      x.save(); x.scale(0.5, 0.5); for (let j = 0; j < 18; j++) { const tt = (j / 17) * E.dur * 0.98, p = E.run({ tt, q: tt / E.dur, seed: 1.3, t: 1.3 + tt, pace: 1, a: tt }); step(x, 200 + (p.x || 0) * cs, 1000 + (p.y || 0) * cs, tt, { q: tt / E.dur }, p, 1); } x.restore(); save('escape-path', c); }
    { const [c, x] = sheet(1200, 220); for (let j = 0; j < 9; j++) { const q = j / 8, f = { tt: q * 0.58, q, fly: true, seed: 1.3, t: 1.3 + q * 0.58, pace: 1, a: q * 0.58 }, p = E.fly ? E.fly(f) : {}; label(x, 'fly ' + q.toFixed(2), 30 + j * 130, 16); step(x, 70 + j * 130, 120, f.tt, f, p, 1 - q * 0.45); } save('escape-fly', c); }
  }
  // time to draw: the worst act must stay close to a plain face
  { const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d', { willReadFrequently: true }); x.translate(100, 100); const time = f => { const n = 1500, s = performance.now(); for (let i = 0; i < n; i++) Art.pieceFast(x, t, 0, 34, { t: i / 60, a: (i / 60) % 2, q: (i / 120) % 1, w: 1, seed: 1, lx: 0, ly: 0, mood: 'scared', ...f }, 1); return ((performance.now() - s) / n * 1000).toFixed(0); }; time({}); const rows = [['resting', {}], ...acts.map(([n, a]) => [n, { act: a }])].map(([n, f]) => n + ' ' + time(f)); errs.push('microseconds per draw: ' + rows.join(', ')); }
  return { made, errs };
}, { who, only });
mkdirSync(out, { recursive: true });
for (const [n, u] of Object.entries(pics.made)) writeFileSync(`${out}/${n}.png`, Buffer.from(u.split(',')[1], 'base64'));
console.log([...new Set(pics.errs)].join('\n')); console.log(out + ': ' + Object.keys(pics.made).join(', '));
await b.close();
