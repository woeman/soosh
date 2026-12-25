// Three pretend players. Each plays a level until its goal is met, with no move limit, so one run says how
// a level behaves for every possible move count. They only use the public rules in src/logic.js (swap, next,
// goalList), so a new obstacle needs no change here as long as its goal shows up in goalList().
import { createRequire } from 'module';
const L = createRequire(import.meta.url)('../src/logic.js');
export const CAP = 70; // give up after this many moves

const left = g => g.goalList().reduce((a, x) => a + (x.need - x.have) / x.need, 0);

// What a person sees before they swap: the first clear, not the lucky cascade after it.
function look(g, [a, b], goalWeight) {
  const c = g.clone(1), before = left(c);
  if (!c.swap(a, b)) return -1;
  const ph = c.next();
  if (c.tickle) { c.next(); c.next(); } // the game shows where the chef's hand will land, so count that too
  const freed = ph.cells.filter(x => x.id > 0).length;
  const total = g.goalList().reduce((n, x) => n + x.need / (x.kind === 'score' ? 250 : 1), 0);
  return freed + ph.made.length * 4 + (before - left(c)) * total * goalWeight;
}
function pick(g, rnd, share, goalWeight, noise) {
  const all = g.findMoves();
  let seen = all.filter(() => rnd() < share);
  if (!seen.length) seen = [all[(rnd() * all.length) | 0]];
  let best = seen[0], top = -Infinity;
  for (const m of seen) { const s = look(g, m, goalWeight) + rnd() * noise; if (s > top) { top = s; best = m; } }
  return best;
}
export const PLAYERS = {
  newcomer: (g, rnd) => pick(g, rnd, 0.3, 0.4, 5),   // spots a few moves, barely minds the goal
  casual: (g, rnd) => pick(g, rnd, 0.6, 1.5, 2),     // misses some moves, plays towards the goal
  puzzler: g => g.bestMove(),                        // the watch-me-play bot
};

export function play(level, seed, who) {
  const g = new L.Game({ ...level, moves: 9999 }, seed), rnd = L.mulberry(seed ^ 0x5bd1e995), choose = PLAYERS[who];
  const r = { moves: 0, won: false, specials: 0, big: 0, shuffles: 0, choices: 0, tight: 0, dry: 0, lateAt: 0 };
  let dry = 0, was = left(g); const start = was;
  while (!g.won() && r.moves < CAP) {
    const n = g.findMoves().length; r.choices += n; if (n <= 3) r.tight++;
    const m = choose(g, rnd);
    if (!m || !g.swap(m[0], m[1])) throw new Error('refused move in ' + level.id);
    r.moves++;
    let ph, steps = 0, freed = 0;
    while ((ph = g.next())) {
      if (++steps > 400) throw new Error('runaway in ' + level.id);
      if (ph.type === 'clear') { r.specials += ph.made.length; freed += ph.cells.filter(c => c.id > 0).length; }
      if (ph.type === 'shuffle') r.shuffles++;
    }
    if (freed >= 12) r.big++;
    const now = left(g);
    if (now < was - 1e-9) dry = 0; else r.dry = Math.max(r.dry, ++dry);
    was = now;
    if (!r.lateAt && now <= start * 0.12) r.lateAt = r.moves;
  }
  r.won = g.won();
  return r;
}

const at = (sorted, q) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
const mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
export function summarise(runs) {
  const hist = new Array(CAP + 1).fill(0); // hist[m] = games finished in exactly m moves
  runs.forEach(r => { if (r.won) hist[r.moves]++; });
  const m = runs.map(r => (r.won ? r.moves : CAP + 1)).sort((a, b) => a - b);
  const per = k => mean(runs.map(r => r[k] / Math.max(1, r.moves)));
  return {
    games: runs.length, hist, p20: at(m, 0.2), median: at(m, 0.5), p80: at(m, 0.8), stuck: mean(runs.map(r => (r.won ? 0 : 1))),
    specials: per('specials'), big: per('big'), choices: per('choices'), tight: per('tight'), shuffles: mean(runs.map(r => r.shuffles)),
    dry: mean(runs.map(r => r.dry)), tail: mean(runs.map(r => (r.won ? (r.moves - r.lateAt) / Math.max(1, r.moves) : 1))),
  };
}
export const passAt = (s, moves) => s.hist.slice(0, Math.max(0, moves) + 1).reduce((a, b) => a + b, 0) / s.games;
export const movesFor = (s, rate) => { for (let m = 1; m <= CAP; m++) if (passAt(s, m) >= rate) return m; return null; };

// 0 to 100 from the games alone: lively, fair, rewards thinking, no long tail hunting the last piece.
export function gameScore(sim) {
  const c = sim.casual, clamp = v => Math.max(0, Math.min(1, v));
  const parts = {
    lively: clamp((c.big - 0.04) / 0.22) * 0.6 + clamp((c.specials - 0.12) / 0.25) * 0.4,
    fair: clamp(1 - ((c.p80 - c.p20) / c.median - 0.3) / 0.6),
    skill: clamp((sim.newcomer.median / sim.puzzler.median - 1.1) / 0.8),
    flow: clamp(1 - (c.dry - 1.5) / 4) * 0.5 + clamp(1 - (c.tail - 0.12) / 0.35) * 0.5,
    open: clamp(1 - c.tight / 0.12) * 0.6 + clamp(1 - c.shuffles / 0.5) * 0.4,
  };
  const total = 100 * (parts.lively * 0.25 + parts.fair * 0.2 + parts.skill * 0.2 + parts.flow * 0.2 + parts.open * 0.15);
  return { total: Math.round(total), ...Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, +v.toFixed(2)])) };
}
