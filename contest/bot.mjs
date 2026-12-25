// Plays the contest levels with three kinds of player, and checks that the real levels still behave exactly as before.
// node contest/bot.mjs [runs=40]
import { createRequire } from 'module';
import { readFileSync, writeFileSync, existsSync } from 'fs';
const L = createRequire(import.meta.url)('../src/logic.js');
const runs = +(process.argv[2] || 40);
const R = L.mulberry(99);
const any = a => a[(R() * a.length) | 0];
const PLAYERS = {
  expert: g => g.bestMove(),                                                    // tries every move and looks at the result
  casual: g => { const ms = g.findMoves(); if (!ms.length) return null;          // looks at four moves and takes the best of them
    const pick = [0, 1, 2, 3].map(() => any(ms)); return pick.map(m => [g.rate(m[0], m[1]), m]).sort((a, b) => b[0] - a[0])[0][1]; },
  random: g => { const ms = g.findMoves(); return ms.length ? any(ms) : null; },
};
let bad = 0;
const fail = m => { bad++; if (bad < 20) console.log('PROBLEM', m); };
function check(g, where) {
  if (g.findRuns().length) fail('unresolved run ' + where);
  const ids = new Set();
  g.c.forEach((p, i) => {
    if (p && !g.active[i]) fail('piece in hole ' + where);
    if (p) { if (ids.has(p.id)) fail('same piece twice ' + where); ids.add(p.id); }
    if (!p && g.active[i] && !(g.mayBeEmpty && g.mayBeEmpty(i))) fail('empty cell ' + i + ' ' + where); // define Game.mayBeEmpty(i) if your obstacle fills cells itself
  });
}
function play(lv, seed, who) {
  const g = new L.Game(lv, seed); let guard = 0;
  check(g, 'at start');
  while (!g.won() && g.movesLeft > 0 && guard++ < 200) {
    const m = PLAYERS[who](g);
    if (!m) { fail('no move left, seed ' + seed); break; }
    if (!g.swap(m[0], m[1])) { fail('move refused, seed ' + seed); break; }
    let s = 0; while (g.next()) if (++s > 200) { fail('runaway, seed ' + seed); break; }
    check(g, 'seed ' + seed + ' ' + who);
  }
  return g;
}
(L.TRY_LEVELS || []).forEach((lv, li) => {
  for (const who of Object.keys(PLAYERS)) {
    let wins = 0, used = 0;
    for (let r = 0; r < runs; r++) { const g = play(lv, 7000 + li * 1000 + r, who); if (g.won()) { wins++; used += g.movesUsed; } }
    console.log(`Try ${li + 1} ${who.padEnd(7)} wins ${wins}/${runs}, moves used when won ${(used / Math.max(1, wins)).toFixed(1)}/${lv.moves}`);
  }
});
// the 12 real levels must play out exactly as they did before the obstacle was added
const base = new URL('./baseline.json', import.meta.url);
const now = L.LEVELS.map((lv, li) => [1, 2, 3, 4].map(s => { const g = play(lv, 500 * li + s, 'expert'); return [g.score, g.movesUsed]; }));
if (process.argv.includes('--write-baseline')) writeFileSync(base, JSON.stringify(now));
else if (JSON.stringify(now) !== readFileSync(base, 'utf8')) fail('the 12 real levels no longer play out as before');
console.log(bad ? 'PROBLEMS: ' + bad : 'All checks passed');
process.exit(bad ? 1 : 0);
