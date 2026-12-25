// The daily boards. node levels/daily.mjs        lays out the year, finds a fair deal for every day, writes src/daily-boards.js
//                   node levels/daily.mjs check  plays the written year again with fresh players and fails if a day is unfair
// Boards drawn for a season or a date are in levels/daily/. The other days use candidates that are not among the 60 levels.
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { createRequire } from 'module';
import { Worker, isMainThread, parentPort } from 'worker_threads';
import { availableParallelism, tmpdir } from 'os';
import { createHash } from 'crypto';
import { fileURLToPath } from 'url';
import { PLAYERS, CAP, passAt, movesFor, summarise, gameScore } from './players.mjs';
const require = createRequire(import.meta.url), L = require('../src/logic.js');
const BOARDS = new URL('../src/daily-boards.js', import.meta.url);
if (!existsSync(BOARDS)) writeFileSync(BOARDS, 'const SOOSH_DAYS = {};\nif (typeof module !== "undefined") module.exports = SOOSH_DAYS;\n');
const Daily = require('../src/daily.js');

// Everyone gets the same deal, so what varies from game to game is the player, not the board.
function play(level, who, n) {
  const g = Daily.deal({ ...level, moves: 9999 }), rnd = L.mulberry(n * 7919 + 17);
  const r = { moves: 0, won: false, specials: 0, big: 0, shuffles: 0, choices: 0, tight: 0, dry: 0, lateAt: 0 };
  while (!g.won() && r.moves < CAP) {
    const c = g.findMoves().length; r.choices += c; if (c <= 3) r.tight++;
    const m = who === 'puzzler' ? g.clone((rnd() * 1e9) | 0).bestMove() : PLAYERS[who](g, rnd);
    if (!m || !g.swap(m[0], m[1])) throw new Error('refused move in ' + level.id);
    r.moves++;
    let ph, steps = 0;
    while ((ph = g.next())) { if (++steps > 400) throw new Error('runaway in ' + level.id); if (ph.type === 'shuffle') r.shuffles++; if (ph.type === 'clear') r.specials += ph.made.length; }
  }
  r.won = g.won(); return r;
}
if (!isMainThread) parentPort.on('message', ({ level, games, from }) => parentPort.postMessage(Object.fromEntries(Object.entries(games).map(([who, n]) => [who, summarise([...Array(n)].map((_, k) => play(level, who, from + k)))]))));

// Results are kept in the temporary folder as they come, so a run that stops half way carries on from there.
const KEPT = tmpdir() + '/soosh-daily-played.json', kept = isMainThread && existsSync(KEPT) ? JSON.parse(readFileSync(KEPT)) : {};
const RULES = L.Game.toString() + Daily.deal + play + readFileSync(new URL('players.mjs', import.meta.url));
async function simulate(levels, games, from = 0) {
  const ids = levels.map(({ id, name, day, d, moves, ...l }) => createHash('sha1').update(RULES + JSON.stringify([l, games, from])).digest('hex'));
  const todo = levels.map((_, k) => k).filter(k => !kept[ids[k]]); let next = 0, done = 0;
  const save = () => writeFileSync(KEPT, JSON.stringify(kept));
  await Promise.all([...Array(Math.min(todo.length, availableParallelism()))].map(() => new Promise((res, rej) => {
    const w = new Worker(fileURLToPath(import.meta.url)); let at;
    const feed = () => { if (next >= todo.length) { w.terminate(); return res(); } at = todo[next++]; w.postMessage({ level: levels[at], games, from }); };
    w.on('error', rej); w.on('message', m => { kept[ids[at]] = m; if (++done % 60 === 0) { save(); console.log(`  ${done}/${todo.length}`); } feed(); }); feed();
  })));
  save(); return ids.map(id => kept[id]);
}
// A board that takes too long: ask for fewer veg, thin the thick ice, or leave out a kind nobody is looking for.
function ease(l) {
  const e = { ...l, goal: { ...l.goal } }, spareKind = l.types.length > 4 && l.types.filter(t => !(l.goal.collect || {})[t]).pop();
  if (l.goal.collect) e.goal.collect = Object.fromEntries(Object.entries(l.goal.collect).map(([t, n]) => [t, Math.max(6, Math.round(n * 0.4) * 2)]));
  else if ((l.frost || []).some(r => r.includes('2'))) e.frost = l.frost.map(r => r.replace(/2/g, '1'));
  else if (spareKind !== false && spareKind !== undefined) e.types = l.types.filter(t => t !== spareKind);
  else return null;
  return e;
}
// Kinder than the levels: most casual players get there first time, and thinking always pays.
function movesNeeded(s) {
  const m = [movesFor(s.casual, 0.88), movesFor(s.newcomer, 0.6), ...(s.puzzler ? [movesFor(s.puzzler, 0.97)] : [])];
  return m.some(x => !x) ? 99 : Math.max(10, ...m);
}
function fair(s, moves) {
  const c = passAt(s.casual, moves), n = passAt(s.newcomer, moves), p = passAt(s.puzzler, moves);
  return { c, n, p, ok: c >= 0.8 && n >= 0.5 && p >= 0.92 };
}

async function main() {
  const DATES = [...Array(366)].map((_, k) => new Date(Date.UTC(2028, 0, 1 + k)).toISOString().slice(5, 10)); // 2028 has a 29 February
  if (process.argv[2] === 'check') {
    const year = +(process.argv[3] || 2028), days = DATES.filter(d => d !== '02-29' || year % 4 === 0).map(d => Daily.on(new Date(+year, +d.slice(0, 2) - 1, +d.slice(3)))); let bad = 0;
    const sim = await simulate(days, { newcomer: 100, casual: 150, puzzler: 40 }, 5000), all = days.map((l, k) => fair(sim[k], l.moves));
    all.forEach((f, k) => { if (!(f.c >= 0.7 && f.n >= 0.4 && f.p >= 0.85)) { bad++; console.log('✗', days[k].day, days[k].name, f); } });
    const low = k => Math.round(Math.min(...all.map(f => f[k])) * 100), mean = k => Math.round(all.reduce((a, f) => a + f[k], 0) / all.length * 100);
    console.log(`${days.length} days of ${year}. First-try wins: casual ${mean('c')}% (hardest day ${low('c')}%), newcomer ${mean('n')}% (${low('n')}%), puzzler ${mean('p')}% (${low('p')}%)`);
    process.exit(bad ? 1 : 0);
  }
  const { candidates, loadResults } = await import('./run.mjs'), { check, alike, goalKind } = await import('./check.mjs');
  const res = loadResults(), used = L.LEVELS, names = new Set(used.map(l => l.name));
  const VEG = /cucumber|carrot|avocado|radish|shiitake|mushroom|lemon|eggplant|aubergine/i, ICY = /frost|snow|ice|icicle|winter|igloo|freez|skat/i;
  const usable = l => { const e = check(l).errors; if (e.length) console.log('✗', l.id, e[0]); return !e.length; };
  // the boards drawn for the daily
  const MONTHS = { winter: ['12-01', '02-29'], spring: ['03-01', '05-31'], summer: ['06-01', '08-31'], autumn: ['09-01', '11-30'] }, year = {}, drawn = [];
  for (const s in MONTHS) for (const { date, ...l } of JSON.parse(readFileSync(new URL(`daily/${s}.json`, import.meta.url)))) if (usable(l)) {
    if (names.has(l.name)) console.log('! name used twice:', l.id, l.name); names.add(l.name);
    drawn.push(l); if (date) { if (year[date]) throw new Error('two boards on ' + date); year[date] = l; } else l.season = s;
  }
  // the rest of the year: unused candidates, best liked first, nothing that looks like another board
  const judges = ['art', 'commuter', 'newcomer', 'puzzler'].map(f => JSON.parse(readFileSync(new URL(`judging/${f}.json`, import.meta.url))));
  const liked = l => { const m = judges.map(j => j[l.id]).filter(Boolean).map(x => x.s); return m.length ? m.reduce((a, b) => a + b, 0) / m.length : 4.5; };
  const pile = candidates().filter(l => !used.some(u => u.id === l.id) && !l.goal.score && !VEG.test(l.name) && res[l.id] && res[l.id].sim.casual.stuck < 0.03 && res[l.id].sim.casual.median <= 20 && usable(l))
    .map(l => ({ l, q: liked(l) + gameScore(res[l.id].sim).total / 25 })).sort((a, b) => b.q - a.q).map(x => x.l);
  const rest = [], same = (a, b) => alike(a, b) > (goalKind(a) === goalKind(b) ? 0.9 : 0.95) && (a.mask || a.frost || a.hand);
  let plain = 0;
  for (const l of pile) {
    if (names.has(l.name) || [...used, ...drawn, ...rest].some(o => same(l, o))) continue;
    if (!l.mask && !l.frost && !l.hand && ++plain > 14) continue; // plain boards are fine now and then
    names.add(l.name); rest.push(l);
  }
  const free = DATES.filter(d => !year[d]), inSeason = (d, s) => { const [a, b] = MONTHS[s]; return a < b ? d >= a && d <= b : d >= a || d <= b; };
  console.log(`${Object.keys(year).length} dated, ${drawn.filter(l => l.season).length} seasonal, ${rest.length} others for ${free.length} open days`);
  // seasonal boards evenly through their season
  for (const s in MONTHS) { const mine = drawn.filter(l => l.season === s), open = [...free.filter(d => inSeason(d, s))]; if (s === 'winter') open.sort((a, b) => ((a < '06' ? 1 : 0) - (b < '06' ? 1 : 0)) || (a < b ? -1 : 1)); const order = L.mulberry(5); mine.map(l => [order(), l]).sort((a, b) => a[0] - b[0]).forEach(([, l], k) => { year[open[Math.floor((k + 0.5) * open.length / mine.length)]] = l; }); }
  // the others where they differ most from the days around them
  const near = (d, l) => { const at = DATES.indexOf(d); let c = 0; for (let k = -4; k <= 4; k++) { const o = k && year[DATES[(at + k + 366) % 366]]; if (!o) continue; const w = 1 / Math.abs(k); if (goalKind(o) === goalKind(l)) c += 2 * w; if (!!o.mask === !!l.mask) c += w; if (o.hand && l.hand) c += 9; if (o.id.split('-')[0] === l.id.split('-')[0]) c += w; if (l.goal.collect && Object.keys(o.goal.collect || {}).join() === Object.keys(l.goal.collect).join()) c += 2 * w; } if (ICY.test(l.name) && d > '04' && d < '11') c += 6; return c; };
  const spare = rest.slice(); const fill = d => { let best = 0, low = 1e9; spare.forEach((l, k) => { const c = near(d, l) + k * 0.012; if (c < low) { low = c; best = k; } }); return spare.splice(best, 1)[0]; };
  DATES.filter(d => !year[d]).forEach(d => { if (!spare.length) throw new Error('not enough boards'); year[d] = fill(d); });
  const never = new Set(JSON.parse(readFileSync(new URL('pins.json', import.meta.url))).never); // turned down for the levels, so not wanted here either
  for (let k = spare.length; k--;) if (never.has(spare[k].id)) spare.splice(k, 1);
  DATES.forEach(d => { if (never.has(year[d].id)) year[d] = fill(d); });

  // find each day a deal that is fair, then play it properly
  const base = ({ season, idea, ...l }) => ({ ...l, types: l.types || [0, 1, 2, 3, 4, 5, 6].slice(0, l.n || 5) });
  let todo = DATES.slice(); const done = {};
  for (let round = 0; todo.length && round < 12; round++) {
    const tries = todo.flatMap(d => [0, 1].map(k => ({ ...base(year[d]), d, seed: 1000 * (DATES.indexOf(d) + 1) + round * 10 + k })));
    console.log(`round ${round + 1}: ${todo.length} days`);
    const quick = await simulate(tries, { newcomer: 30, casual: 40 });
    const best = todo.map(d => tries.map((t, k) => ({ t, s: quick[k] })).filter(x => x.t.d === d).map(({ t, s }) => { // a steady, lively board of about 14 moves where thinking helps
      const m = movesNeeded(s), c = s.casual; return { t, cost: Math.abs(m - 15) * 0.5 + (m > 26 ? 50 : 0) + (c.p80 - c.p20) * 0.8 - Math.min(5, s.newcomer.median - c.median) + c.shuffles * 6 + c.tight * 10 };
    }).sort((a, b) => a.cost - b.cost)[0].t);
    const deep = await simulate(best, { newcomer: 150, casual: 200, puzzler: 40 }, 1000);
    const again = []; let e;
    best.forEach((t, k) => { const moves = movesNeeded(deep[k]), f = fair(deep[k], moves); if (moves <= 26 && f.ok) done[t.d] = { ...t, moves }; else { console.log('  again:', t.d, t.id, moves); again.push(t.d); if (round < 3 && (e = ease(base(year[t.d])))) year[t.d] = e; else if (round && spare.length && rest.some(l => l.id === t.id)) year[t.d] = fill(t.d); } });
    todo = again;
  }
  if (todo.length) throw new Error('no fair deal for ' + todo.join(' '));
  const line = d => { const { d: _, id, n, ...l } = done[d]; return `  ${JSON.stringify(d)}: ${JSON.stringify(l)}`; };
  writeFileSync(BOARDS, `/* ===== Today's board for every date, written by levels/daily.mjs. Change levels/daily/ and run it again, rather than editing here.
   seed: the deal, the same for everyone. Otherwise as in src/levels.js. ===== */
const SOOSH_DAYS = {
${DATES.map(line).join(',\n')}
};
if (typeof module !== 'undefined') module.exports = SOOSH_DAYS;
`);
  const m = DATES.map(d => done[d].moves); console.log('written. moves', Math.min(...m), 'to', Math.max(...m), 'usually', m.sort((a, b) => a - b)[183]);
}
if (isMainThread) await main();
