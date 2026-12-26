// Tries many seeds of a level with the watch player and lists the liveliest games: node watch/scout.mjs <level index> <taste> [seeds] [shortest secs] [longest secs]
import { createRequire } from 'module';
const require = createRequire(import.meta.url), L = require('../src/logic.js'), P = require('./player.js');
const [ls, taste = 'lively', n = 40, lo = 0, hi = 999] = process.argv.slice(2);
export function game(l, seed, taste) {
  const g = new L.Game(L.LEVELS[l], seed), r = { l, seed, moves: 0, won: false, show: 0, pairs: [], top: 0, secs: 0, flat: 0, freed: 0 }; let dull = 0;
  while (!g.won() && g.movesLeft > 0) {
    const [[, [a, b]]] = P.choose(g, taste, P.seedOf(g)); const A = g.c[a].s, B = g.c[b].s; g.swap(a, b); r.moves++; if (A && B) r.pairs.push([A, B].sort().join('+'));
    let ph, s = 0, k = 0; r.secs += 1.35; while ((ph = g.next()) && k++ < 200) { if (ph.type === 'clear') { const c = ph.cells.filter(c => c.id > 0).length; r.freed += c; s += c + ph.effects.length * 6 + ph.chain * 3 + ph.made.length * 5; r.secs += 0.25 + Math.max(0, ...ph.cells.map(c => c.delay)); } if (ph.type === 'fall') r.secs += 0.55; if (ph.type === 'hand') r.secs += 0.8; if (ph.type === 'shuffle') r.secs += 0.7; }
    if (s < 9) { dull++; r.flat = Math.max(r.flat, dull); } else dull = 0; r.top = Math.max(r.top, s); r.show += s;
  }
  r.won = g.won(); r.left = g.movesLeft; r.rate = +(r.show / r.secs).toFixed(1); r.secs = Math.round(r.secs); return r;
}
if (process.argv[1].endsWith('scout.mjs')) for (const l of ls.split(',').map(Number)) {
  const all = []; for (let s = 1; s <= +n; s++) all.push(game(l, 7000 + s * 37, taste));
  const w = all.filter(r => r.won && r.secs >= +lo && r.secs <= +hi); w.sort((a, b) => b.rate + b.pairs.length * 2 - b.flat * 2 - (a.rate + a.pairs.length * 2 - a.flat * 2));
  console.log(l, L.LEVELS[l].name, `won ${w.length}/${n}`); w.slice(0, 3).forEach(r => console.log('  ', r.seed, `moves ${r.moves} left ${r.left} secs ${r.secs} rate ${r.rate} top ${r.top} flat ${r.flat} freed ${r.freed}`, r.pairs.join(' ')));
}
