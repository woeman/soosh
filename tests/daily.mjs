// Checks today's board: one for every date, the same for everyone, and the same again after closing the game half way.
// For how fair each day is, see node levels/daily.mjs check.
import { createRequire } from 'module';
import { check } from '../levels/check.mjs';
const require = createRequire(import.meta.url), L = require('../src/logic.js'), Daily = require('../src/daily.js');
let bad = 0; const ok = (is, why) => { if (!is) { bad++; console.log('✗', why); } };
const look = g => JSON.stringify([g.c.map(p => p && [p.t, p.s]), g.frost, g.hand, g.collected, g.movesLeft]);
const move = (g, k) => { const ms = g.findMoves(), m = ms[k % ms.length]; g.swap(m[0], m[1]); while (g.next()); };
const seen = new Map(); let days = 0;
for (let d = new Date(2026, 0, 1, 12); d.getFullYear() < 2033; d.setDate(d.getDate() + 1)) {
  const lv = Daily.on(d); days++;
  const { moves, seed, day, ...rest } = lv; ok(check({ idea: '-', ...rest }).errors.length === 0, day + ' ' + check({ idea: '-', ...rest }).errors[0]);
  ok(moves >= 10 && moves <= 26, day + ' moves ' + moves); ok(Number.isInteger(seed), day + ' seed');
  const s = JSON.stringify({ ...lv, id: 0, day: 0 }); ok(!seen.has(s) || days - seen.get(s) > 360, day + ' is the same board as another day'); seen.set(s, days);
  if (d.getFullYear() > 2028) continue;
  const a = Daily.deal(lv), b = Daily.deal(Daily.on(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59))); let c = Daily.deal(lv);
  ok(look(a) === look(b), day + ' two people get different boards');
  for (let k = 0; k < 6 && !a.won(); k++) {
    move(a, k * 5); move(b, k * 5); move(c, k * 5);
    b.clone(k).bestMove(); b.hintMove(); // hints and watching leave the queue alone
    c = Daily.deal(lv, JSON.parse(JSON.stringify(c.pack()))); // closed and opened again
    ok(look(a) === look(b), day + ' a hint changed the board'); ok(look(a) === look(c), day + ' closing the game changed the board');
  }
}
// a later year is the same board with the veg swapped round
const shape = lv => JSON.stringify([lv.mask, lv.frost, lv.hand, lv.moves, lv.seed]);
ok(shape(Daily.on(new Date(2026, 4, 5))) === shape(Daily.on(new Date(2029, 4, 5))), 'years differ in more than the veg');
console.log(bad ? 'PROBLEMS: ' + bad : `All ${days} days passed`);
process.exit(bad ? 1 : 0);
