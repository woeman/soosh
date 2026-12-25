// Opens a built page, runs steps and saves pictures.
// node contest/look.mjs <page.html in the repo root> <outDir> '<steps JSON>' [width=390] [height=844] [scale=1]
// steps: {eval:"js"} {wait:ms} {key:"h"} {click:"#playBtn"} {shot:"name"} {move:[a,b]} (move = play that swap and wait for it to settle)
import http from 'http'; import { readFile } from 'fs/promises'; import { mkdirSync } from 'fs'; import path from 'path'; import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [page, out, steps = '[]', w = 390, h = 844, scale = 1] = process.argv.slice(2);
const root = path.resolve(new URL('..', import.meta.url).pathname), T = { html: 'text/html', js: 'text/javascript', mp3: 'audio/mpeg', webp: 'image/webp', png: 'image/png', glb: 'model/gltf-binary' };
const srv = http.createServer(async (q, s) => { try { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); const b = await readFile(f); s.writeHead(200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); s.end(b); } catch { s.writeHead(404); s.end(); } }).listen(0);
await new Promise(r => srv.once('listening', r)); mkdirSync(out, { recursive: true });
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +scale }), errs = [];
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/404|ERR_/.test(m.text())) errs.push(m.text()); });
await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
await p.goto(`http://localhost:${srv.address().port}/${page}`); await p.waitForTimeout(500);
for (const s of JSON.parse(steps)) {
  if (s.eval) { const v = await p.evaluate(s.eval); if (v !== undefined) console.log('eval:', JSON.stringify(v)); }
  if (s.click) await p.click(s.click);
  if (s.key) await p.keyboard.press(s.key);
  if (s.move) await p.evaluate(m => Off.playMove(m[0], m[1]), s.move);
  if (s.wait) await p.waitForTimeout(s.wait);
  if (s.shot) await p.screenshot({ path: `${out}/${s.shot}.jpg`, type: 'jpeg', quality: 85 });
}
console.log(errs.length ? errs.slice(0, 15).join('\n') : 'no errors');
await b.close(); srv.close();
