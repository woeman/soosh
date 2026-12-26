/* ===== The player behind "watch it play itself". It only knows what somebody at the board can see: who drops in next is a
   guess (every try-out is played on copies with other newcomers), and it plays by the public rules in src/logic.js.
   It looks two moves ahead, likes to leave specials where they can meet, and fires them together. No drawing here. ===== */
const WatchPlayer = (() => {
  const L = typeof Logic !== 'undefined' ? Logic : require('../src/logic.js');
  const { SP } = L;
  // make: a special made, pair: two set off together, fire: what each one set off is worth, goal: how much the level's own goal counts,
  // hoard: how much it minds spending a lone special, stay: how much it would rather not finish yet
  const TASTE = {
    showy: { make: 9, pair: 42, fire: 7, goal: 0.8, hoard: 15, stay: 60, chain: 5, near: 7, tries: 2 },
    lively: { make: 8, pair: 34, fire: 6, goal: 1.8, hoard: 10, stay: 12, chain: 5, near: 5, tries: 2 },
    careful: { make: 5, pair: 16, fire: 3, goal: 3.4, hoard: 3, stay: 0, chain: 2, near: 2, tries: 2 },
  };
  const left = g => g.goalList().reduce((a, x) => a + (x.need - x.have) / x.need, 0);
  const lone = p => p && p.s;
  // specials standing where they can soon meet
  function setUp(g) {
    let v = 0; const at = [];
    g.c.forEach((p, i) => { if (lone(p) && !g.covered(i)) at.push([i % g.W, (i / g.W) | 0, p.s]); });
    for (let a = 0; a < at.length; a++) { v += at[a][2] === SP.FISH ? 1.6 : 0.8; for (let b = a + 1; b < at.length; b++) { const d = Math.abs(at[a][0] - at[b][0]) + Math.abs(at[a][1] - at[b][1]); if (d === 1) v += 4 + (at[a][2] === SP.FISH || at[b][2] === SP.FISH ? 3 : 0); else if (d <= 3) v += 1.6 / d; } }
    return v;
  }
  function run(g, w) { // play a swap already made to its end, and say how good it looked
    let v = 0, ph, k = 0, burst = 0;
    while ((ph = g.next()) && k++ < 60) if (ph.type === 'clear') {
      const n = ph.cells.filter(c => c.id > 0).length, sure = ph.chain ? 0.55 : 1; burst += n;
      v += (n + ph.made.length * w.make + Math.min(6, ph.effects.length) * w.fire + (ph.chain > 0 ? w.chain : 0)) * sure;
    }
    return v + (burst > 24 ? (burst - 24) * 0.5 : 0);
  }
  function judge(g, [a, b], w, seed) {
    const c = g.clone(seed), A = c.c[a], B = c.c[b], pair = !!(A.s && B.s), solo = !pair && (A.s || B.s), was = left(g);
    if (!c.swap(a, b)) return null;
    let v = run(c, w) + (pair ? w.pair * (A.s === SP.FISH || B.s === SP.FISH ? 1.5 : 1) : 0);
    v += (was - left(c)) * 40 * w.goal + setUp(c) * w.near;
    if (solo === SP.FISH) v -= w.hoard;
    const lost = g.c.filter(lone).length - c.c.filter(lone).length; if (!pair && lost > 0) v -= lost * w.hoard * 0.7;
    if (c.won()) v += g.movesLeft <= 3 ? 400 : 30 - w.stay * Math.min(1, (g.movesLeft - 3) / 5);
    return { v, c };
  }
  // Thinks in small steps (it yields between them), so the picture never waits for it. Returns [[score, [a, b]], …], best first.
  function* think(g, taste, seed) {
    const w = { ...TASTE[taste] || TASTE.lively }, hurry = g.movesLeft / g.level.moves, behind = left(g) / g.goalList().length;
    if (behind > hurry * 1.05) { w.goal *= 2.2; w.stay = 0; } if (g.movesLeft <= 4) { w.goal *= 3; w.stay = 0; w.hoard = 0; w.near = 0; } // running out: mind the goal
    const list = [];
    for (const m of g.findMoves()) {
      let v = 0; for (let k = 0; k < w.tries; k++) { const r = judge(g, m, w, seed + 7919 * k + 11); if (!r) { v = -1e9; break; } v += r.v / w.tries; if (!k) list.push([0, m, r.c]); }
      if (v > -1e8) list[list.length - 1][0] = v; yield;
    }
    list.sort((a, b) => b[0] - a[0]);
    for (const e of list.slice(0, 6)) { // and what would that leave for next time?
      if (e[2].won() || e[2].movesLeft < 1) continue;
      let best = 0, n = 0; for (const m of e[2].findMoves()) { const r = judge(e[2], m, w, seed + 5); if (r) best = Math.max(best, r.v); if (++n % 5 === 0) yield; }
      e[0] += best * 0.62; yield;
    }
    list.sort((a, b) => b[0] - a[0]);
    return list.map(e => [e[0], e[1]]);
  }
  const choose = (g, taste, seed) => { const it = think(g, taste, seed); let r; do r = it.next(); while (!r.done); return r.value; };
  const seedOf = g => (g.seed + g.movesUsed * 101) >>> 0;
  return { think, choose, seedOf };
})();
if (typeof module !== 'undefined') module.exports = WatchPlayer;
