// Opens the page in a headless browser at phone size, takes screenshots, and reports script errors.
import { chromium } from 'playwright-core';
import Ch from '@sparticuz/chromium';
// argv[2] is the address of the page, e.g. http://localhost:8000/ from `python3 -m http.server` (the 3D kitchen can't load from a file:// page)
const page_url = process.argv[2];
const out = process.argv[3] || '/tmp/shots';
const steps = JSON.parse(process.argv[4] || '[]');
const vw = +(process.argv[5] || 390), vh = +(process.argv[6] || 844);
const b = await chromium.launch({ executablePath: await Ch.executablePath(), args: [...Ch.args, '--disable-accelerated-2d-canvas'], headless: true });
const p = await b.newPage({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2 });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ' ' + m.text()); });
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
