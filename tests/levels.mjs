// Checks the finished levels: well formed, winnable, in a sensible curve. node tests/levels.mjs [games]
import { createRequire } from 'module';
import { check } from '../levels/check.mjs';
import { simulate } from '../levels/pool.mjs';
import { passAt } from '../levels/players.mjs';
const { LEVELS, CHAPTERS } = createRequire(import.meta.url)('../src/logic.js');
let bad = 0; const fail = (l, why) => { bad++; console.log('✗', l, why); };
const extra = ['moves', 'stars', 'scene', 'tip', 'end'];
if (new Set(LEVELS.map(l => l.id)).size !== LEVELS.length) fail('all', 'two levels share an id');
if (new Set(LEVELS.map(l => l.name)).size !== LEVELS.length) fail('all', 'two levels share a name');
if (LEVELS.length % CHAPTERS.length) fail('all', 'chapters are uneven');
LEVELS.forEach((l, i) => {
  check(Object.fromEntries(Object.entries({ idea: '-', ...l }).filter(([k]) => !extra.includes(k)))).errors.forEach(e => fail(i + 1, e));
  if (!(l.moves >= 8 && l.moves <= 35)) fail(i + 1, 'moves ' + l.moves);
  if (!(l.stars[0] >= 1 && l.stars[1] > l.stars[0] && l.stars[1] < l.moves)) fail(i + 1, 'star marks ' + l.stars);
  if (l.scene && !['intro', 'restock', 'sleep'].includes(l.scene)) fail(i + 1, 'scene ' + l.scene);
  if (!!l.end !== (i === LEVELS.length - 1)) fail(i + 1, 'end mark');
});
const games = +(process.argv[2] || 60), sim = await simulate(LEVELS.map(l => ({ ...l })), { casual: games, puzzler: games });
LEVELS.forEach((l, i) => {
  const c = passAt(sim[l.id].casual, l.moves), p = passAt(sim[l.id].puzzler, l.moves), three = passAt(sim[l.id].puzzler, l.moves - l.stars[1]);
  console.log(`${String(i + 1).padStart(2)} ${l.name.padEnd(24)} casual ${Math.round(c * 100)}%  puzzler ${Math.round(p * 100)}%  three stars ${Math.round(three * 100)}%`);
  if (p < 0.75) fail(i + 1, 'good players lose too often'); if (c < 0.35) fail(i + 1, 'too hard'); if (three < 0.2) fail(i + 1, 'three stars out of reach');
});
console.log(bad ? 'PROBLEMS: ' + bad : 'All levels passed');
process.exit(bad ? 1 : 0);
