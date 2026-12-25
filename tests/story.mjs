// Pictures of a chapter story at chosen moments, on one sheet:
//   node tests/story.mjs <chapter 1-6> <out.jpg> "0,1.5,3" [390x844] [skip=<seconds>]
// "0-12/0.5" means every half second from 0 to 12. skip= presses Skip at that moment. Each drawing takes about a second without a graphics card.
import { createServer } from 'http';
import { createRequire } from 'module';
import { readFileSync, existsSync } from 'fs';
import { extname, join, normalize } from 'path';
const [ch, out, when, ...more] = process.argv.slice(2), size = more.find(a => /^\d+x\d+$/.test(a)) || '390x844', [w, h] = size.split('x').map(Number);
const skipAt = +(more.find(a => a.startsWith('skip=')) || '').slice(5) || 0;
const range = /^([\d.]+)-([\d.]+)\/([\d.]+)$/.exec(when), times = range ? Array.from({ length: Math.floor((range[2] - range[1]) / range[3]) + 1 }, (_, k) => +range[1] + k * range[3]) : when.split(',').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' }, root = new URL('../', import.meta.url).pathname;
const server = createServer((q, s) => { const f = join(root, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/\/$/, '/index.html')); if (!existsSync(f)) { s.statusCode = 404; return s.end(); } s.setHeader('content-type', MIME[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f)); });
await new Promise(r => server.listen(0, '127.0.0.1', r));
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
const p = await b.newPage({ viewport: { width: w, height: h } }); const errs = [];
p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'warning' && /scene|kitchen/i.test(m.text())) errs.push(m.text()); });
await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
await p.goto(`http://127.0.0.1:${server.address().port}/`);
await p.waitForFunction(() => window.Scenes && window.Off && window.Scenes.ready, null, { timeout: 90000 });
await p.evaluate(ch => { window.Off.enterLevel((ch - 1) * Math.ceil(Logic.LEVELS.length / Logic.CHAPTERS.length)); }, +ch);
await p.waitForFunction(() => window.Scenes.active, null, { timeout: 60000 }); await p.evaluate(() => { document.querySelector('#three').style.transition = 'none'; });
const shots = []; let skipped = false;
for (const t of times) {
  if (skipAt && t >= skipAt && !skipped) { skipped = true; await p.evaluate(t => { window.Scenes._at(t); window.Scenes.skip(); }, skipAt); }
  // the camera and actors at this moment, without waiting for real time to pass
  shots.push([t, await p.evaluate(t => { window.Scenes._at(Math.max(0.05, t)); return document.querySelector('#three').toDataURL('image/jpeg', 0.85); }, t)]);
}
const cols = Math.min(shots.length, w > h ? 3 : 6), cw = Math.min(w, w > h ? 520 : 260), sheet = await b.newPage({ viewport: { width: cols * (cw + 4), height: 100 } });
await sheet.setContent(`<body style="margin:0;background:#222;font:14px sans-serif;color:#fff;display:grid;grid-template-columns:repeat(${cols},${cw}px);gap:4px">${shots.map(([t, u]) => `<div style="position:relative"><img src="${u}" style="width:100%;display:block"><b style="position:absolute;left:4px;top:2px;background:#000a;padding:1px 5px">${t.toFixed(2)}</b></div>`).join('')}`);
await sheet.screenshot({ path: out, type: 'jpeg', quality: 82, fullPage: true });
console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'no script errors', '->', out); await b.close(); server.close();
