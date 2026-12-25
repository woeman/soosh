// Checks every candidate and plays it: a first pass for all, then thousands of games for the ones listed in a shortlist.
// node levels/run.mjs                    first pass, only for levels that are new or changed
// node levels/run.mjs deep list.json     1,000 games per player for the ids in a list (levels/report.json works)
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'fs';
import { createHash } from 'crypto';
import { createRequire } from 'module';
import { check } from './check.mjs';
import { simulate } from './pool.mjs';
const here = f => new URL(f, import.meta.url);
export function candidates() {
  const out = [], seen = new Set();
  for (const f of readdirSync(here('candidates')).filter(f => f.endsWith('.json')).sort()) for (const l of JSON.parse(readFileSync(here('candidates/' + f)))) {
    if (seen.has(l.id)) throw new Error('two levels called ' + l.id); seen.add(l.id); out.push(l);
  }
  return out;
}
// the rules are part of the fingerprint, so changing the Game class in src/logic.js plays everything again
const rules = createRequire(import.meta.url)('../src/logic.js').Game.toString() + readFileSync(here('players.mjs'), 'utf8');
export const stamp = l => { const { name, idea, ...play } = l; return createHash('sha1').update(rules + JSON.stringify(play)).digest('hex').slice(0, 12); };
export const loadResults = () => (existsSync(here('results.json')) ? JSON.parse(readFileSync(here('results.json'))) : {});

if (process.argv[1] && process.argv[1].endsWith('run.mjs')) {
  const deep = process.argv[2] === 'deep', ids = deep ? new Set(JSON.parse(readFileSync(process.argv[3])).map(x => x.id || x)) : null;
  const games = deep ? { newcomer: 1000, casual: 1000, puzzler: 1000 } : { newcomer: 150, casual: 150, puzzler: 100 };
  const all = candidates(), good = all.filter(l => { const c = check(l); if (c.errors.length) console.log('✗', l.id, c.errors[0]); return !c.errors.length; });
  const results = loadResults(), keep = {};
  good.forEach(l => { const r = results[l.id]; if (r && r.stamp === stamp(l)) keep[l.id] = r; });
  const todo = good.filter(l => (!ids || ids.has(l.id)) && !(keep[l.id] && keep[l.id].sim.casual.games >= games.casual));
  const save = () => writeFileSync(here('results.json'), '{\n' + Object.keys(keep).sort().map(k => JSON.stringify(k) + ':' + JSON.stringify(keep[k], (_, v) => (typeof v === 'number' ? +v.toFixed(4) : v))).join(',\n') + '\n}\n');
  console.log(`${all.length} candidates, ${good.length} well formed, playing ${todo.length}`);
  for (let k = 0; k < todo.length; k += 24) { // saved as it goes
    const part = todo.slice(k, k + 24), sim = await simulate(part, games);
    part.forEach(l => (keep[l.id] = { stamp: stamp(l), sim: sim[l.id] })); save();
    console.log(`${Math.min(todo.length, k + 24)}/${todo.length}`);
  }
  save();
}
