// Pictures of levels with the game's own art: node levels/sheet.mjs levels.json out-folder [per-sheet]
// levels.json is a list of levels, or a list of { level, note }. Needs Playwright.
import { readFileSync, mkdirSync } from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const src = f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const [file, out, per = 12] = process.argv.slice(2);
const items = JSON.parse(readFileSync(file)).map(x => (x.level ? x : { level: x, note: '' }));
mkdirSync(out, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1240, height: 1000 } });
p.on('pageerror', e => { console.log('PAGE ERROR', e.message); process.exitCode = 1; });
await p.setContent(`<body style="margin:0;background:#4a2c1c;font:600 15px sans-serif;color:#fff"><div id="g" style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;padding:14px"></div>`);
for (const f of ['levels.js', 'logic.js', 'art.js']) { let code = ''; try { code = src(f); } catch { continue; } await p.addScriptTag({ content: code }); }
for (let s = 0; s * per < items.length; s++) {
  await p.evaluate(list => {
    const g = document.getElementById('g'); g.innerHTML = '';
    for (const { level, note } of list) {
      const game = new Logic.Game({ moves: 20, ...level }, 7), cs = 32, pad = 13, box = document.createElement('div');
      const c = document.createElement('canvas'); c.width = game.W * cs + pad * 2; c.height = game.H * cs + pad * 2; const x = c.getContext('2d');
      x.drawImage(Art.board(game.W, game.H, cs, game.active, 1).canvas, 0, 0, c.width, c.height);
      game.frost.forEach((f, i) => { if (f) Art.frost(x, pad + (i % game.W) * cs, pad + ((i / game.W) | 0) * cs, cs, f, 0.5); });
      game.c.forEach((q, i) => { if (!q) return; x.save(); x.translate(pad + (i % game.W + 0.5) * cs, pad + (((i / game.W) | 0) + 0.5) * cs); Art.piece(x, q.t, 0, cs * 0.4, { mood: 'scared', t: 0 }); x.restore(); });
      if (game.hand) { // the art when it is there, a plain shape if not
        const hx = pad + (game.hand.x + 1) * cs, hy = pad + game.hand.reach * cs;
        if (Art.handImage) [['sleeve', { len: game.H + 1 }], ['hand', { curl: 0, wig: 0, ph: 0 }]].forEach(([k, q]) => { const im = Art.handImage(cs, 1, k, q); x.save(); x.beginPath(); x.rect(0, 0, c.width, c.height); x.clip(); x.drawImage(im.c, hx - im.w / 2, hy - im.up); x.restore(); });
        else { x.fillStyle = '#f2c9a4'; x.fillRect(hx - cs, 0, cs * 2, hy); }
      }
      const goal = [...Object.entries(level.goal.collect || {}).map(([t, n]) => n + ' ' + Logic.TYPES[t].name.toLowerCase()), ...(level.goal.frost ? ['all frost'] : []), ...(level.goal.hand ? ['the hand gone'] : []), ...(level.goal.score ? [level.goal.score + ' points'] : [])].join(', ');
      const t = document.createElement('div'); t.textContent = `${level.name}${level.name.includes(". ") ? "" : ` (${level.id})`}`;
      const u = document.createElement('div'); u.style.cssText = 'font-weight:400;font-size:13px'; u.textContent = `Free ${goal}. ${note}`;
      box.append(t, c, u); g.append(box);
    }
  }, items.slice(s * per, s * per + +per));
  await p.locator('#g').screenshot({ path: `${out}/sheet-${String(s + 1).padStart(2, '0')}.jpg`, type: 'jpeg', quality: 85 });
}
await b.close();
console.log(Math.ceil(items.length / per) + ' sheets in ' + out);
