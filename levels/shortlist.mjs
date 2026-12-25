// node levels/shortlist.mjs out-folder [how-many]: drops levels that play badly, keeps a varied set, draws them for the judges.
import { writeFileSync, mkdirSync } from 'fs';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { candidates, loadResults } from './run.mjs';
import { alike, goalKind } from './check.mjs';
import { gameScore, movesFor, passAt } from './players.mjs';
const out = process.argv[2], want = +(process.argv[3] || 150);
mkdirSync(out, { recursive: true });
const res = loadResults(), dropped = {};
const drop = why => { dropped[why] = (dropped[why] || 0) + 1; return false; };
const pool = candidates().filter(l => res[l.id]).map(l => {
  const { sim } = res[l.id], m = movesFor(sim.casual, 0.75);
  return { l, sim, m, score: gameScore(sim).total, maker: l.id.split('-')[0] };
}).filter(({ sim, m }) => {
  if (!m || m > 36) return drop('too long');
  if (m < 9) return drop('too short');
  if (passAt(sim.puzzler, m) < 0.88) return drop('luck beats thinking');
  if (sim.casual.shuffles > 0.5) return drop('runs out of swaps');
  if (sim.casual.tail > 0.5) return drop('long hunt at the end');
  return true;
});
const chosen = [], count = {};
while (chosen.length < want && pool.length) {
  let best = 0, top = -1e9;
  pool.forEach((c, k) => {
    const same = chosen.reduce((m, d) => Math.max(m, alike(c.l, d.l) * (goalKind(c.l) === goalKind(d.l) ? 1 : 0.9)), 0);
    const s = c.score - Math.max(0, same - 0.72) * 130 - (count[c.maker] || 0) * 1.2;
    if (s > top) { top = s; best = k; }
  });
  const [c] = pool.splice(best, 1); chosen.push(c); count[c.maker] = (count[c.maker] || 0) + 1;
}
chosen.sort((a, b) => a.l.id < b.l.id ? -1 : 1);
writeFileSync(out + '/ids.json', JSON.stringify(chosen.map(c => c.l.id)));
writeFileSync(out + '/levels.json', JSON.stringify(chosen.map(c => ({ level: c.l, note: `${c.m} moves · games ${c.score}` }))));
writeFileSync(out + '/list.txt', chosen.map((c, k) => { const g = gameScore(c.sim); return `sheet ${String(Math.floor(k / 12) + 1).padStart(2, '0')} | ${c.l.id} | ${c.l.name} | ${c.l.idea} | medium ${c.m} moves | games ${g.total}: lively ${g.lively} fair ${g.fair} skill ${g.skill} flow ${g.flow} open ${g.open}`; }).join('\n') + '\n');
console.log(chosen.length + ' chosen', count, 'dropped', dropped);
execFileSync('node', [fileURLToPath(new URL('./sheet.mjs', import.meta.url)), out + '/levels.json', out], { stdio: 'inherit' });
