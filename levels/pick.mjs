// node levels/pick.mjs [tested]   'tested' uses only levels that had the deep run
// Chooses 60 levels, orders them and writes src/levels.js. Same input always gives the same answer.
// Wanted: well-liked levels, difficulty that climbs in waves, neighbours that feel different, one new thing at a time.
import { readFileSync, writeFileSync, readdirSync } from 'fs';
import { createRequire } from 'module';
import { candidates, loadResults } from './run.mjs';
import { alike, goalKind, check } from './check.mjs';
import { gameScore, movesFor, passAt } from './players.mjs';
const { mulberry } = createRequire(import.meta.url)('../src/logic.js');
const read = f => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const COUNT = 60, PER = 10, CHAPTERS = ['Early morning', 'Mid-morning', 'Lunch lull', 'Tea time', 'Closing up', 'Midnight'];
const pins = read('pins.json'), res = loadResults();
const judges = readdirSync(new URL('judging', import.meta.url)).filter(f => f.endsWith('.json')).map(f => read('judging/' + f));

// How often a casual player should pass first time: eases from 97% to about 60%, with a peak ending each chapter and a rest after it.
export const target = s => { const c = Math.floor(s / PER), k = s % PER; return Math.max(0.5, 0.97 - 0.055 * c - 0.014 * k * (c ? 1 : 0.5) - (k === PER - 1 && c ? 0.05 : 0) + (k === 0 && c ? 0.03 : 0)); };
const heft = s => { const c = Math.floor(s / PER), k = s % PER; return 9 + c * 2.1 + k * 0.45; }; // a casual player's usual number of moves

const all = candidates().filter(l => res[l.id] && judges.every(j => j[l.id]) && !pins.never.includes(l.id) && (process.argv[2] !== 'tested' || res[l.id].sim.casual.games >= 1000)).map(l => {
  const sim = res[l.id].sim, marks = judges.map(j => j[l.id].s), avg = marks.reduce((a, b) => a + b, 0) / marks.length, games = gameScore(sim).total;
  const c = check(l).info, two = !!(l.frost && l.frost.some(r => r.includes('2')));
  const parts = Object.keys(l.goal.collect || {}).length + (l.goal.frost ? 1 : 0) + (l.goal.score ? 1 : 0);
  return { l, sim, avg, games, q: avg * 0.7 + games / 10 * 0.3 - (Math.min(...marks) <= 2 ? 0.7 : 0), kind: goalKind(l), gaps: !!l.mask && l.mask.some(r => r.includes(' ')), odd: (l.w || 8) !== 8 || (l.h || 8) !== 8, two, parts, kinds: c.kinds, moves: Array.from({ length: COUNT }, (_, s) => movesFor(sim.casual, target(s)) || 99) };
});
const near = all.map(a => all.map(b => alike(a.l, b.l)));
const group = new Map(); pins.oneOf.forEach((g, k) => g.forEach(id => group.set(id, k)));

function slotCost(k, s) { // how badly level k suits slot s
  const a = all[k], m = a.moves[s]; let c = -a.q * 3;
  if (m > 34) c += 15 + (m - 34) * 3; if (m < 8) c += (8 - m) * 6;
  c += Math.abs(a.sim.casual.median - heft(s)) * 0.55;
  c += Math.max(0, 0.9 - passAt(a.sim.puzzler, m)) * 60 + Math.max(0, 0.3 - passAt(a.sim.newcomer, m)) * 40;
  // one new thing at a time
  if (s === 0 && (a.kind !== 'collect' || a.parts > 1 || a.gaps || a.odd)) c += 60;
  if (s === 1 && (a.kind !== 'collect' || a.gaps)) c += 40;
  if (s === 2 && a.l.frost) c += 40;                 // the specials tip comes here
  if (s === 3 && (a.kind !== 'frost' || a.two || a.gaps || a.odd)) c += 60; // first frost, after the chef's trip to the cool room
  if (s < 20 && a.l.hand) c += 200;                   // the chef's hand waits for the third chapter
  if (s < 5 && a.gaps) c += 25;
  if (s < 8 && a.two) c += 20;
  if (s < 8 && a.kind.includes('+')) c += 25;
  if (s < 10 && a.kinds > 5) c += 12;
  if (s < 25 && a.parts > 2) c += 12;
  return c;
}
const base = all.map((_, k) => Array.from({ length: COUNT }, (_, s) => slotCost(k, s)));
function total(order) {
  let c = 0, icy = 0, hands = 0, lastHand = -9; const used = {}, kinds = {}; let shaped = 0;
  for (let s = 0; s < COUNT; s++) {
    const k = order[s], a = all[k]; c += base[k][s];
    kinds[a.kind] = (kinds[a.kind] || 0) + 1; if (a.gaps || a.odd) shaped++;
    icy = a.l.frost ? icy + 1 : 0; if (icy > 3) c += 8; // a break from frost
    if (a.l.hand) { if (s - lastHand < 2) c += 25; else if (s - lastHand > 6 && hands) c += 8; hands++; lastHand = s; } // spread his naps out
    const g = group.get(a.l.id); if (g != null) { if (used[g]) c += 40; used[g] = 1; }
    for (let d = 1; d <= 3 && s >= d; d++) {
      const b = all[order[s - d]]; let same = 0;
      if (a.kind === b.kind) same += 1.6; if ((a.gaps || a.odd) === (b.gaps || b.odd)) same += 0.8;
      if (a.l.id.split('-')[0] === b.l.id.split('-')[0]) same += 0.9;
      if (Object.keys(a.l.goal.collect || {}).join() === Object.keys(b.l.goal.collect || {}).join() && a.l.goal.collect) same += 1.5;
      c += same / d;
    }
    for (let t = 0; t < s; t++) { const x = near[k][order[t]]; if (x > 0.8 && !(all[order[t]].kind === 'collect' && s < 12)) c += (x - 0.8) * 12; }
  }
  c += Math.max(0, 12 - hands) * 12 + Math.max(0, hands - 14) * 12;
  const frosty = order.filter(k => all[k].l.frost).length;
  c += Math.max(0, 24 - shaped) * 3 + Math.max(0, frosty - 40) * 6 + Math.max(0, (kinds.score || 0) - 2) * 6;
  for (const k in kinds) c += Math.max(0, kinds[k] - 26) * 3;
  return c;
}
function anneal(seed) {
  const rnd = mulberry(seed), idx = id => { const k = all.findIndex(a => a.l.id === id); if (k < 0) throw new Error('pinned level not judged: ' + id); return k; };
  const fixed = {}; for (const n in pins.slot) fixed[n - 1] = idx(pins.slot[n]);
  const taken = new Set(Object.values(fixed)), rest = all.map((_, k) => k).filter(k => !taken.has(k)).sort((a, b) => all[b].q - all[a].q);
  const order = []; for (let s = 0; s < COUNT; s++) order[s] = s in fixed ? fixed[s] : rest.shift();
  let cost = total(order), best = order.slice(), top = cost; const N = 60000;
  for (let n = 0; n < N; n++) {
    const T = 6 * Math.pow(0.02, n / N), s = (rnd() * COUNT) | 0; if (s in fixed) continue;
    if (rnd() < 0.5) {
      const t = (rnd() * COUNT) | 0; if (t in fixed || t === s) continue;
      [order[s], order[t]] = [order[t], order[s]]; const c = total(order);
      if (c < cost || rnd() < Math.exp((cost - c) / T)) cost = c; else [order[s], order[t]] = [order[t], order[s]];
    } else {
      const r = (rnd() * rest.length) | 0; [order[s], rest[r]] = [rest[r], order[s]]; const c = total(order);
      if (c < cost || rnd() < Math.exp((cost - c) / T)) cost = c; else [order[s], rest[r]] = [rest[r], order[s]];
    }
    if (cost < top) { top = cost; best = order.slice(); }
  }
  return { best, top };
}
const tries = [1, 2, 3].map(anneal).sort((a, b) => a.top - b.top), order = tries[0].best;

const pct = (s, q) => movesFor(s, q) || 99;
const lines = [], report = [];
order.forEach((k, s) => {
  const a = all[k], { name, idea, ...lv } = a.l, moves = a.moves[s];
  // stars by moves left: three for playing like the puzzler, two for beating a casual player's usual game
  const three = Math.max(2, moves - pct(a.sim.puzzler, 0.55)), two = Math.max(1, Math.min(three - 1, moves - pct(a.sim.casual, 0.5)));
  const out = { id: lv.id, name: pins.names[lv.id] || name, ...lv, moves, stars: [two, three] };
  if (s === 0) out.scene = 'intro'; else if (s === 3) out.scene = 'restock'; else if (s % PER === 0) out.scene = 'sleep';
  if (s === 2) out.tip = 'specials'; if (s === COUNT - 1) out.end = true;
  lines.push(out);
  report.push({ n: s + 1, id: lv.id, moves, casual: passAt(a.sim.casual, moves), newcomer: passAt(a.sim.newcomer, moves), puzzler: passAt(a.sim.puzzler, moves), stars: out.stars, judges: a.avg, games: a.games, kind: a.kind, hand: !!a.l.hand, gaps: a.gaps || a.odd, tested: a.sim.casual.games });
});
for (let c = 1; c < COUNT / PER; c++) for (let s = c * PER + 4; s < c * PER + 9; s++) if (lines[s].goal.frost) { lines[s].scene = 'restock'; break; } // he fetches frosty veg in the middle of each chapter
writeFileSync(new URL('../src/levels.js', import.meta.url), `/* ===== Levels, written by levels/pick.mjs. Change levels/pins.json or the candidates and run it again, rather than editing here. =====
   mask: '.' cell, ' ' gap. frost: layers per cell. Veg numbers are TYPES' order in logic.js. stars: moves left for two and three stars. */
const SOOSH_LEVELS = {
  chapters: ${JSON.stringify(CHAPTERS)},
  list: [
${lines.map(l => '    ' + JSON.stringify(l)).join(',\n')}
  ],
};
if (typeof module !== 'undefined') module.exports = SOOSH_LEVELS;
`);
writeFileSync(new URL('report.json', import.meta.url), JSON.stringify(report.map(r => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(3) : v]))), null, 1));
console.log('cost', tries.map(t => t.top.toFixed(0)).join(' '), 'from', all.length);
report.forEach(r => console.log(String(r.n).padStart(2), r.id.padEnd(28), String(r.moves).padStart(2), 'moves  casual', (r.casual * 100).toFixed(0).padStart(3) + '%  newcomer', (r.newcomer * 100).toFixed(0).padStart(3) + '%  puzzler', (r.puzzler * 100).toFixed(0).padStart(3) + '%  stars', r.stars.join('/').padEnd(6), 'judges', r.judges.toFixed(1), 'games', r.games, r.kind, r.gaps ? 'shaped' : '', r.hand ? 'HAND' : ''));
