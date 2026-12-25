// For designers: node levels/try.mjs levels/candidates/mine.json [only-this-id]
// Checks each level, plays it a little, and says how it feels and which move counts suit it.
import { readFileSync } from 'fs';
import { check } from './check.mjs';
import { simulate } from './pool.mjs';
import { gameScore, movesFor, passAt } from './players.mjs';
const levels = JSON.parse(readFileSync(process.argv[2])).filter(l => !process.argv[3] || l.id === process.argv[3]);
const ok = levels.filter(l => { const c = check(l); if (c.errors.length) console.log(`✗ ${l.id}: ${c.errors.slice(0, 4).join('; ')}`); return !c.errors.length; });
const sim = await simulate(ok, { newcomer: 50, casual: 100, puzzler: 50 }, { cores: 2 });
for (const l of ok) {
  const s = sim[l.id], g = gameScore(s), c = check(l), m = movesFor(s.casual, 0.75);
  const notes = [...c.warnings];
  if (!m) notes.push('casual players mostly never finish: much too hard'); else if (m > 34) notes.push('too long: over 34 moves'); else if (m < 9) notes.push('over too fast: raise the goal');
  if (s.casual.shuffles > 0.3) notes.push('runs out of moves often'); if (s.casual.tail > 0.35) notes.push('long hunt for the last bit');
  console.log(`${notes.length ? '!' : '✓'} ${l.id}: score ${g.total} (lively ${g.lively} fair ${g.fair} skill ${g.skill} flow ${g.flow} open ${g.open}) · moves for easy/medium/hard ${[0.92, 0.75, 0.5].map(q => movesFor(s.casual, q) ?? '-').join('/')}` + (m ? ` · at ${m} moves newcomer wins ${Math.round(passAt(s.newcomer, m) * 100)}%, puzzler ${Math.round(passAt(s.puzzler, m) * 100)}%` : '') + (notes.length ? '\n    ' + notes.join('; ') : ''));
}
