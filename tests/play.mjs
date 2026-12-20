// Opens the page in a headless browser at phone size, takes screenshots, and reports script errors.
import { chromium } from 'playwright-core';
import Ch from '@sparticuz/chromium';
import { readFileSync } from 'fs';
const page_url = 'file://' + process.argv[2];
const out = process.argv[3] || '/tmp/shots';
const steps = JSON.parse(process.argv[4] || '[]');
const vw = +(process.argv[5] || 390), vh = +(process.argv[6] || 844);
const b = await chromium.launch({ executablePath: await Ch.executablePath(), args: [...Ch.args, '--disable-accelerated-2d-canvas'], headless: true });
const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js', r => r.fulfill({ contentType: 'text/javascript', body: readFileSync('/tmp/sm/node_modules/three/build/three.module.js', 'utf8') }));
await p.route('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.core.js', r => r.fulfill({ contentType: 'text/javascript', body: readFileSync('/tmp/sm/node_modules/three/build/three.core.js', 'utf8') }));
await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
await p.goto(page_url);
await p.waitForTimeout(800);
let n = 0;
for (const s of steps) {
  if (s.eval) { const v = await p.evaluate(s.eval); if (v !== undefined) console.log('eval:', JSON.stringify(v)); }
  if (s.click) await p.click(s.click);
  if (s.key) await p.keyboard.press(s.key);
  if (s.wait) await p.waitForTimeout(s.wait);
  if (s.shot) await p.screenshot({ path: `${out}/${s.shot}.png` });
}
console.log(errs.length ? errs.slice(0, 15).join('\n') : 'no errors');
await b.close();
