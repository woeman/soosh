// Plays every level with the watch-me-play bot and checks the board rules hold.
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const L = require('../src/logic.js');
const runs = +(process.argv[2] || 30);
// levels with the chef's sleepy hand, so its rules are checked too
const HAND = require('./hand-levels.json');
let bad = 0;
const check = (g, msg) => {
  for (let i = 0; i < g.c.length; i++) {
    if (g.active[i] && !g.c[i]) { console.log('EMPTY cell', msg, i); bad++; return; }
    if (!g.active[i] && g.c[i]) { console.log('piece in hole', msg); bad++; return; }
  }
  if (g.findRuns().length) { console.log('unresolved run', msg); bad++; }
};
[...L.LEVELS, ...HAND].forEach((lv, li) => {
  const name = li < L.LEVELS.length ? `L${li + 1}` : `Hand ${li - L.LEVELS.length + 1}`;
  let wins = 0, usedSum = 0, specials = 0, shuffles = 0, maxSteps = 0;
  for (let r = 0; r < runs; r++) {
    const g = new L.Game(lv, 1000 * li + r);
    check(g, 'start');
    while (!g.won() && g.movesLeft > 0) {
      const m = g.bestMove();
      if (!m) { console.log('no move L' + (li + 1)); bad++; break; }
      if (!g.swap(m[0], m[1])) { console.log('bot move refused'); bad++; break; }
      let ph, steps = 0;
      while ((ph = g.next())) { steps++; if (ph.type === 'clear') specials += ph.made.length; if (ph.type === 'shuffle') shuffles++; if (steps > 200) { console.log('runaway'); bad++; break; } }
      maxSteps = Math.max(maxSteps, steps);
      check(g, 'L' + (li + 1));
    }
    if (g.won()) { wins++; usedSum += g.movesUsed; }
  }
  console.log(`${name}: wins ${wins}/${runs}, avg moves used ${(usedSum / Math.max(1, wins)).toFixed(1)}/${lv.moves}, specials/game ${(specials / runs).toFixed(1)}, shuffles ${shuffles}, longest cascade ${maxSteps}`);
});
console.log(bad ? `PROBLEMS: ${bad}` : 'All checks passed');
process.exit(bad ? 1 : 0);
