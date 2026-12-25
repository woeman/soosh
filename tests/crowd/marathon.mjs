// Plays levels in the real page with real slides, all the way through the opening scenes, cards and garden visits,
// and checks after every move that the picture, the counters and the rules agree.
//   node tests/crowd/marathon.mjs [first level] [last level] [390x844] [port]
import { mkdirSync, writeFileSync } from 'fs';
import { serve, openPage } from './page.mjs';

const from = +(process.argv[2] || 1), to = +(process.argv[3] || 60), [vw, vh] = (process.argv[4] || '390x844').split('x').map(Number), port = +(process.argv[5] || 9300);
const out = `/tmp/marathon/${from}-${to}`; mkdirSync(out, { recursive: true });
await serve(port);
const { page, errors, step: move3d, ready, browser } = await openPage(vw, vh);
const step = ms => move3d(ms, 50, true); // no 3D drawing, except for pictures
const photo = async path => { await move3d(50, 50); await page.screenshot({ path, type: 'jpeg', quality: 70 }); };
await page.goto(`http://127.0.0.1:${port}/`); await ready();

const found = []; let lv = 0, move = 0;
const log = async (what, shot = true) => {
  const f = `${out}/${lv}-${move}-${found.length}.jpg`; if (shot && found.length < 60) await photo(f);
  found.push({ lv, move, what, shot: f }); console.log(`! level ${lv} move ${move}: ${what} ${f}`);
};
// what the page shows, next to what the rules say
const state = () => page.evaluate(() => {
  const g = Off.game, wrong = [], show = el => { const r = el.getBoundingClientRect(); return !el.hidden && r.width > 0; };
  const calm = Off.mode === 'play' && !Off.busy;
  if (calm) {
    const ids = new Set();
    g.c.forEach((p, i) => {
      if (!p) { if (g.active[i]) wrong.push('empty square ' + i); return; } ids.add(p.id);
      const s = Off.sprites.get(p.id); if (!s) return wrong.push('no picture for ' + i);
      if (s.t !== p.t || s.s !== p.s) wrong.push(`square ${i} shows ${s.t}/${s.s} but is ${p.t}/${p.s}`);
      if (Math.abs(s.x - (i % g.W)) > 0.02 || Math.abs(s.y - ((i / g.W) | 0)) > 0.02) wrong.push(`square ${i} is drawn at ${s.x.toFixed(2)},${s.y.toFixed(2)}`);
    });
    if (Off.sprites.size !== ids.size) wrong.push('left-over pictures');
    if (g.findRuns().length) wrong.push('a line nobody cleared');
    if (!g.won() && g.movesLeft > 0 && !g.findMoves(1).length) wrong.push('no moves left on the board');
    if (+document.querySelector('#movesN').textContent !== g.movesLeft) wrong.push('move counter');
    const els = [...document.querySelectorAll('#goals .goal b')].map(b => b.textContent);
    g.goalList().forEach((gl, k) => { const left = gl.need - gl.have; if (gl.kind !== 'score' && els[k] !== (left ? String(left) : '✓')) wrong.push(`goal ${gl.kind} shows ${els[k]}, really ${left}`); });
    // everything on the screen, nothing on top of the board
    const [x0, y0] = Off.cell(-0.5, -0.5), [x1, y1] = Off.cell(g.W - 0.5, g.H - 0.5);
    if (x0 < 0 || y0 < 0 || x1 > innerWidth || y1 > innerHeight) wrong.push('board runs off the screen');
    ['#menuBtn', '#goals', '#moves', '#score'].forEach(q => { const el = document.querySelector(q), r = el.getBoundingClientRect(); if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) wrong.push(q + ' runs off the screen'); if (r.right > x0 && r.left < x1 && r.bottom > y0 + 2 && r.top < y1) wrong.push(q + ' covers the board'); });
  }
  const card = document.querySelector('#card');
  return { mode: Off.mode, busy: Off.busy, calm, scene: !!(window.Scenes && Scenes.active), won: g.won(), left: g.movesLeft, wrong, card: show(card) ? { text: card.innerText.replace(/\s+/g, ' '), buttons: [...card.querySelectorAll('button')].map(b => b.innerText.replace(/\s+/g, ' ')), fits: (b => b.top >= -1 && b.bottom <= innerHeight + 1 && b.left >= -1 && b.right <= innerWidth + 1)(([...card.children].find(show) || card).getBoundingClientRect()) } : null };
});
const press = text => page.evaluate(t => { const b = [...document.querySelectorAll('#card button')].find(b => b.innerText.includes(t)); b && b.click(); }, text);
async function until(test, max, name) { // game time until something is true
  for (let t = 0; t <= max; t += 100) { const s = await state(); if (test(s)) return { t, s }; await step(100); }
  await log('waited too long for ' + name + ' ' + JSON.stringify(await state())); return { t: max, s: await state() };
}
const stats = [];
await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('soosh-v1')) || {}; s.taught = 2; s.keys = true; localStorage.setItem('soosh-v1', JSON.stringify(s)); });
await page.reload(); await ready();
await page.click('#levelsBtn'); await step(300); await page.locator('.lvl').nth(from - 1).click(); // the way in that a player takes
for (lv = from; lv <= to; lv++) {
  move = 0; const r = { lv, scene: 0, slow: 0, settle: 0, swaps: 0, tries: 1, more: 0, quiet: 0, finale: 0, garden: 0 }; stats.push(r);
  const start = async () => {
    await step(200); let quiet = 0, shown = 0;
    for (let t = 0; quiet < 10; t += 100) { // the board counts as open once no card has come up for a second
      const s = await state(); if (t > 60000) return log('the board never opened ' + JSON.stringify(s));
      if (s.card) { if (!shown++) r.scene = Math.max(r.scene, t); if (!s.card.fits) await log('card does not fit: ' + s.card.text.slice(0, 60)); quiet = 0; await press(s.card.buttons[0]); }
      quiet = s.calm ? quiet + 1 : 0; await step(100);
    }
  };
  await start(); await photo(`${out}/start-${lv}.jpg`);
  let dry = 0, was = null;
  for (let guard = 0; guard < 120; guard++) {
    let s = await state();
    for (let k = 0; k < 20 && s.calm && s.wrong.every(w => /^goal /.test(w)) && s.wrong.length; k++) { await step(100); s = await state(); } // the counters wait for the veg to land
    if (s.wrong.length) await log(s.wrong.slice(0, 4).join('; '));
    if (errors.length) await log('script error: ' + errors.splice(0).join(' | '));
    if (s.card) {
      if (!s.card.fits) await log('card does not fit: ' + s.card.text.slice(0, 60));
      if (/Escaped/.test(s.card.text)) { r.card = s.card.text; break; }
      if (/Out of moves/.test(s.card.text)) { if (r.more < 2) { r.more++; r.short = (r.short || '') + s.card.text.slice(0, 60) + ' / '; await press('Keep going'); await step(300); } else { r.more = 0; r.tries++; if (r.tries > 4) { await log('gave up'); await press('Start again'); break; } await press('Start again'); await start(); } }
      else { await press('Got it'); await step(300); }
      continue;
    }
    if (!s.calm) { await step(100); continue; }
    // someone who sees most moves, now and then asks for a hint, and sometimes slips
    const m = await page.evaluate(k => {
      const g = Off.game, px = m => [Off.cell(m[0] % g.W, (m[0] / g.W) | 0), Off.cell(m[1] % g.W, (m[1] / g.W) | 0)];
      if (k % 9 === 4) { const ok = g.findMoves().map(String); for (let i = 0; i < g.c.length - 1; i++) if ((i + 1) % g.W && g.c[i] && g.c[i + 1] && !g.covered(i) && !g.covered(i + 1) && !ok.includes([i, i + 1].join())) return { slip: true, at: px([i, i + 1]) }; }
      const m = k % 3 ? g.bestMove() : g.hintMove(); return m && { at: px(m), left: JSON.stringify(g.goalList().map(x => x.have)) };
    }, move);
    if (!m) { await log('nobody can move'); break; }
    if (!m.slip) { if (was === m.left) dry++; else dry = 0; was = m.left; r.quiet = Math.max(r.quiet, dry); }
    const [[ax, ay], [bx, by]] = m.at; move++; r.swaps++;
    await page.mouse.move(ax, ay); await page.mouse.down(); await page.mouse.move((ax + bx) / 2, (ay + by) / 2); await page.mouse.move(bx, by); await page.mouse.up();
    const before = s.left; await step(100);
    const last = await until(s => s.calm || !!s.card || s.won, 45000, 'the board to settle'), rest = await until(s => s.calm || !!s.card, 45000, 'the win card'), w = { t: last.t, s: rest.s };
    r.finale = Math.max(r.finale, rest.t);
    if (!m.slip && !w.s.card && w.s.left !== before - 1) await log(`a slide did not count (${before} to ${w.s.left})`);
    r.slow = Math.max(r.slow, w.t); r.settle += w.t;
  }
  r.settle = Math.round(r.settle / Math.max(1, r.swaps));
  const save = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('soosh-v1')); return { stars: s.stars, beds: s.beds.filter(Boolean).length }; });
  if (r.card && !save.stars[lv - 1]) await log('stars were not saved');
  if (lv === to) { console.log(JSON.stringify(r)); break; }
  await press('Next'); await step(100);
  r.garden = (await until(s => s.mode !== 'garden', 40000, 'the garden visit to end')).t; await step(100);
  const now = await page.evaluate(() => Logic.LEVELS.indexOf(Off.game.level) + 1); if (now !== lv + 1) await log('Next went to level ' + now);
  console.log(JSON.stringify(r));
}
writeFileSync(`${out}/report.json`, JSON.stringify({ stats, found }, null, 1));
console.log(found.length ? 'PROBLEMS: ' + found.length : 'All fine');
await browser.close(); process.exit(found.length ? 1 : 0);
