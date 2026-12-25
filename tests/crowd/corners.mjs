// The awkward moments the AI players found, tried again in the real page: node tests/crowd/corners.mjs [port]
import { serve, openPage } from './page.mjs';
const port = +(process.argv[2] || 9310); await serve(port);
const { page, errors, step, ready, browser } = await openPage(844, 390);
const blind = (ms, dt = 50) => step(ms, dt, true);
let bad = 0; const ok = (name, yes, more = '') => { if (!yes) bad++; console.log(yes ? '✓' : '✗', name, yes ? '' : more); };
const fresh = async (save = {}, now = null) => { await page.goto(`http://127.0.0.1:${port}/`); await page.evaluate(([s, n]) => { localStorage.clear(); localStorage.setItem('soosh-v1', JSON.stringify({ taught: 2, keys: true, handTip: true, met: { 1: 1, 3: 1, 4: 1 }, ids: Logic.LEVELS.map(l => l.id), stars: [], ...s })); if (n) localStorage.setItem('soosh-now-v1', n); }, [save, now]); await page.reload(); await ready(); };
const open = async n => { await page.evaluate(() => document.querySelector('#levelsBtn').click()); await blind(300); await page.evaluate(k => document.querySelectorAll('.lvl')[k - 1].click(), n); await go(); };
const card = () => page.evaluate(() => (document.querySelector('#card').hidden ? '' : document.querySelector('#card').innerText.replace(/\s+/g, ' ')));
const press = t => page.evaluate(t => { const b = [...document.querySelectorAll('button')].find(b => b.getClientRects().length && b.innerText.includes(t)); if (b) b.click(); return !!b; }, t);
async function go() { for (let k = 0; k < 400; k++) { if (/Go$/.test((await card()).trim())) { await press('Go'); await blind(200); return; } if (await page.evaluate(() => Scenes.active)) await page.evaluate(() => Scenes.skip()); await blind(100); } throw new Error('no goal card'); }
const saved = () => page.evaluate(() => ({ ...JSON.parse(localStorage.getItem('soosh-v1')), now: JSON.parse(localStorage.getItem('soosh-now-v1') || '[]') }));
const nearly = left => page.evaluate(l => { const g = Off.game; g.goalList().forEach(x => { if (x.kind === 'collect') g.collected[x.t] = 999; }); g.frost.fill(0); g.hand = null; g.movesLeft = l; }, left); // the next swap wins
const swap = () => page.evaluate(() => { const m = Off.game.findMoves(1)[0]; Off.playMove(m[0], m[1]); });
const until = async (f, max = 30000, dt = 50) => { for (let t = 0; t < max; t += 100) { if (await f()) return t; await blind(100, dt); } return -1; };

await fresh(); await open(2); await nearly(9); await swap(); await blind(100);
await page.evaluate(() => document.querySelector('#menuBtn').click()); await blind(6000); await press('Title') || await press('Menu'); await blind(300);
let s = await saved(); ok('a win counts when you pause it and leave', s.stars[1] > 0, JSON.stringify(s.stars.slice(0, 3)));

await fresh(); await open(2); await page.evaluate(() => { Off.game.movesLeft = 1; }); await swap(); await until(async () => /Out of moves/.test(await card()));
await page.screenshot({ path: '/tmp/corner-lose.jpg', type: 'jpeg' });
const clear = await page.evaluate(() => { const a = document.querySelector('.cardGoals.left').getBoundingClientRect(), b = document.querySelector('.cardButtons').getBoundingClientRect(); return a.bottom <= b.top + 8; }); ok('sideways, the lose card shows what is still to go', clear);
await page.reload(); await ready(); await press('Continue'); const back = await until(async () => /Out of moves/.test(await card()), 8000); ok('"+5 moves" is still there after a reload', back >= 0);
await press('Keep going'); await blind(500); await nearly(5); await swap(); await until(async () => /Escaped/.test(await card())); s = await saved();
ok('a win after "+5 moves" is worth one star', s.stars[1] === 1, s.stars[1]); ok('and says so', /little help/.test(await card()), await card());

await fresh(); await open(4); await page.evaluate(() => document.querySelector('#menuBtn').click()); await blind(100); await press('How to play'); await blind(100); await page.keyboard.press('Escape'); await blind(100);
ok('Esc closes How to play', !(await card()) && await page.evaluate(() => !document.querySelector('#pause').hidden)); await press('Resume'); await blind(200);
await nearly(9); await swap(); await until(async () => /Escaped/.test(await card())); await page.mouse.click(5, 200); await blind(300); ok('a tap beside the win card leaves it open', /Escaped/.test(await card()));

await fresh(); await open(4); await swap(); await until(() => page.evaluate(() => !Off.busy)); await blind(300); await page.evaluate(() => document.querySelector('#menuBtn').click()); await press('Title') || await press('Menu'); await blind(300);
const mine = JSON.stringify((await saved()).now); await page.evaluate(() => document.querySelector('#watchBtn').click()); await until(() => page.evaluate(() => Off.mode === 'play' && !Off.busy)); await nearly(9); await until(async () => /Escaped/.test(await card()), 40000);
ok('watching leaves your half-way board alone', mine.length > 50 && JSON.stringify((await saved()).now) === mine);

let longest = 0; for (const seed of [3, 7, 11]) { await fresh(); await open(34); await nearly(14); await swap(); await until(() => page.evaluate(() => Off.game.won())); longest = Math.max(longest, await until(async () => /Escaped/.test(await card()), 40000, 17)); }
ok('the bonus after a win stays under 11 seconds', longest > 0 && longest < 11000, longest); console.log('  longest: ' + longest / 1000 + ' s');

await fresh({ stars: new Array(60).fill(2) }); await open(60); await nearly(3); await swap(); await until(async () => /Escaped/.test(await card())); await press('Finish'); await until(() => page.evaluate(() => Scenes.active)); await blind(500);
await page.evaluate(() => document.querySelector('#skip').click()); const t = await until(() => page.evaluate(() => !Scenes.active)); ok('Skip works in the ending', t >= 0 && t < 7000, t);
ok('no script errors', !errors.length, errors.join(' | '));
await browser.close(); console.log(bad ? 'PROBLEMS: ' + bad : 'All fine'); process.exit(bad ? 1 : 0);
