/* ===== Board rules (pure, no drawing). Also loaded by tests/bot.mjs. ===== */
const Logic = (() => {
  // Piece types. Fresh produce only for now.
  const TYPES = [
    { key: 'cucumber', name: 'Cucumber' },
    { key: 'carrot', name: 'Carrot' },
    { key: 'avocado', name: 'Avocado' },
    { key: 'radish', name: 'Radish' },
    { key: 'shiitake', name: 'Shiitake' },
    { key: 'lemon', name: 'Lemon' },
    { key: 'eggplant', name: 'Eggplant' },
  ];
  // Specials: 4 in a line makes a bamboo roller (sweeps its row or column),
  // an L or T makes a wasabi puff (clears around it), 5 in a line makes a soy fish
  // (swap it with a piece and every piece of that kind escapes).
  const SP = { NONE: 0, ROW: 1, COL: 2, PUFF: 3, FISH: 4 };

  const HAND_W = 2; // the sleeping hand is this many columns wide

  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  class Game {
    constructor(level, seed) {
      this.level = level;
      this.W = level.w || 8;
      this.H = level.h || 8;
      this.types = level.types || [0, 1, 2, 3, 4, 5, 6].slice(0, level.n || 5);
      this.n = this.types.length;
      this.seed = (seed == null ? (Math.random() * 1e9) | 0 : seed) >>> 0;
      this.rand = mulberry(this.seed);
      this.nextId = 1;
      const N = this.W * this.H;
      this.active = new Array(N).fill(true);
      this.frost = new Array(N).fill(0);
      if (level.mask) level.mask.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === ' ' || ch === '_') this.active[y * this.W + x] = false; }));
      if (level.frost) level.frost.forEach((row, y) => [...row].forEach((ch, x) => { const d = +ch; if (d > 0 && this.active[y * this.W + x]) this.frost[y * this.W + x] = d; }));
      // the sleeping chef's hand: two columns wide, reaching down from the top edge
      this.hand = level.hand ? { x: level.hand.x, reach: level.hand.reach } : null;
      this.handStart = this.hand ? this.hand.reach : 0;
      this.tickle = null; // where the player's own match touched him
      this.own = false; // is the next clear the player's own match?
      this.movesLeft = level.moves;
      this.movesUsed = 0;
      this.score = 0;
      this.collected = new Array(TYPES.length).fill(0);
      this.frostStart = this.frost.reduce((a, b) => a + (b > 0 ? 1 : 0), 0);
      this.c = new Array(N).fill(null);
      this.chain = 0;
      this.pending = null; // planned clear
      this.needFall = false;
      this.lastSwap = null;
      this.fillFresh();
    }
    idx(x, y) { return y * this.W + x; }
    xy(i) { return [i % this.W, (i / this.W) | 0]; }
    inside(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H && this.active[y * this.W + x]; }
    // Under his hand or sleeve? Those veg are stuck: no swaps, no matches, and specials pass over them.
    covered(i) { const h = this.hand; if (!h) return false; const x = i % this.W; return x >= h.x && x < h.x + HAND_W && ((i / this.W) | 0) < h.reach; }
    newPiece(t, s = 0) { return { id: this.nextId++, t, s }; }
    randType() { return this.types[(this.rand() * this.n) | 0]; }

    fillFresh() {
      for (let tries = 0; tries < 200; tries++) {
        for (let i = 0; i < this.c.length; i++) this.c[i] = null;
        for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
          const i = this.idx(x, y);
          if (!this.active[i]) continue;
          let t, guard = 0;
          do { t = this.randType(); guard++; } while (guard < 30 && this.wouldMatchAt(x, y, t));
          this.c[i] = this.newPiece(t);
        }
        if (!this.findRuns().length && this.findMoves().length >= 3) return;
      }
    }
    wouldMatchAt(x, y, t) {
      const g = (xx, yy) => (this.inside(xx, yy) && this.c[this.idx(xx, yy)] ? this.c[this.idx(xx, yy)].t : -9);
      return (g(x - 1, y) === t && g(x - 2, y) === t) || (g(x, y - 1) === t && g(x, y - 2) === t);
    }

    // Runs of 3+ of one kind, horizontal and vertical.
    findRuns() {
      const runs = [];
      const scan = (len, outer, at) => {
        for (let o = 0; o < outer; o++) {
          let start = 0;
          for (let k = 1; k <= len; k++) {
            const a = at(o, start), b = k < len ? at(o, k) : -1;
            const ta = a >= 0 && this.c[a] ? this.c[a].t : -9;
            const tb = b >= 0 && this.c[b] ? this.c[b].t : -9;
            if (k < len && tb === ta && ta >= 0) continue;
            if (k - start >= 3 && ta >= 0) {
              const cells = []; for (let j = start; j < k; j++) cells.push(at(o, j));
              runs.push({ cells, t: ta });
            }
            start = k;
          }
        }
      };
      const hRuns = [], vRuns = [];
      scan(this.W, this.H, (y, x) => (this.inside(x, y) && !this.covered(this.idx(x, y)) ? this.idx(x, y) : -1));
      runs.forEach(r => { r.dir = 'h'; hRuns.push(r); });
      runs.length = 0;
      scan(this.H, this.W, (x, y) => (this.inside(x, y) && !this.covered(this.idx(x, y)) ? this.idx(x, y) : -1));
      runs.forEach(r => { r.dir = 'v'; vRuns.push(r); });
      return hRuns.concat(vRuns);
    }

    // Group runs that share cells, decide which special each group makes.
    planMatches(prefer) {
      const runs = this.findRuns();
      if (!runs.length) return null;
      const parent = runs.map((_, k) => k);
      const find = k => (parent[k] === k ? k : (parent[k] = find(parent[k])));
      const owner = new Map();
      runs.forEach((r, k) => r.cells.forEach(i => {
        if (owner.has(i)) parent[find(k)] = find(owner.get(i)); else owner.set(i, k);
      }));
      const groups = new Map();
      runs.forEach((r, k) => { const g = find(k); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(r); });
      const seeds = new Map();
      const made = [];
      for (const rs of groups.values()) {
        const cells = [...new Set(rs.flatMap(r => r.cells))];
        const longest = rs.reduce((m, r) => Math.max(m, r.cells.length), 0);
        const hasH = rs.some(r => r.dir === 'h'), hasV = rs.some(r => r.dir === 'v');
        let s = 0;
        if (longest >= 5) s = SP.FISH;
        else if (hasH && hasV) s = SP.PUFF;
        else if (longest === 4) s = rs[0].dir === 'h' ? SP.ROW : SP.COL;
        let at = -1;
        if (s) {
          const p = (prefer || []).find(i => cells.includes(i) && !this.c[i].s);
          if (p != null) at = p;
          else if (s === SP.PUFF) {
            // the crossing cell
            const count = new Map();
            rs.forEach(r => r.cells.forEach(i => count.set(i, (count.get(i) || 0) + 1)));
            at = [...count.entries()].sort((a, b) => b[1] - a[1])[0][0];
          } else {
            const r = rs.reduce((m, r) => (r.cells.length > m.cells.length ? r : m), rs[0]);
            at = r.cells[(r.cells.length / 2) | 0];
          }
          if (this.c[at] && this.c[at].s) { const free = cells.find(i => !this.c[i].s); at = free == null ? -1 : free; }
          if (at >= 0) made.push({ i: at, t: s === SP.FISH ? -1 : this.c[at].t, s, id: this.c[at].id });
        }
        cells.forEach(i => { if (i !== at) seeds.set(i, 0); });
      }
      return { seeds, made, acts: [], converts: [] };
    }

    isSpecial(i) { return this.c[i] && this.c[i].s; }

    // Try a swap of neighbouring cells a and b. Returns true if it's a real move.
    swap(a, b) {
      if (!this.settled()) return false;
      const [ax, ay] = this.xy(a), [bx, by] = this.xy(b);
      if (Math.abs(ax - bx) + Math.abs(ay - by) !== 1) return false;
      if (!this.c[a] || !this.c[b] || this.movesLeft <= 0 || this.covered(a) || this.covered(b)) return false;
      const A = this.c[a], B = this.c[b];
      // special combos
      if (A.s === SP.FISH || B.s === SP.FISH || (A.s && B.s)) {
        this.c[a] = B; this.c[b] = A;
        this.pending = this.planCombo(b, a);
        this.afterMove(a, b);
        return true;
      }
      this.c[a] = B; this.c[b] = A;
      const plan = this.planMatches([b, a]);
      if (!plan) { this.c[a] = A; this.c[b] = B; return false; }
      this.pending = plan;
      this.afterMove(a, b);
      return true;
    }
    afterMove(a, b) { this.own = true; this.movesLeft--; this.movesUsed++; this.chain = 0; this.lastSwap = [a, b]; }

    // After the swap, the piece that was moved by the player sits at `at`, its partner at `other`.
    planCombo(at, other) {
      const P = this.c[at], Q = this.c[other];
      const plan = { seeds: new Map(), made: [], acts: [], converts: [] };
      const [x, y] = this.xy(at);
      const fish = P.s === SP.FISH ? P : Q.s === SP.FISH ? Q : null;
      if (fish) {
        const fi = fish === P ? at : other;
        const mate = fish === P ? Q : P, mi = fish === P ? other : at;
        plan.seeds.set(fi, 0);
        if (mate.s === SP.FISH) {
          plan.acts.push({ kind: 'fishall', i: fi, delay: 0 });
          for (let i = 0; i < this.c.length; i++) if (this.c[i] && !this.covered(i)) plan.seeds.set(i, Math.min(plan.seeds.get(i) ?? 9, 0.15 + this.dist(i, fi) * 0.05));
          // so neither fish activates again
          P.s = 0; Q.s = 0;
          return plan;
        }
        const T = mate.t;
        fish.s = 0; // spent, and it isn't a vegetable, so it doesn't count towards a goal
        plan.acts.push({ kind: 'fish', i: fi, t: T, delay: 0, targets: [] });
        const act = plan.acts[0];
        for (let i = 0; i < this.c.length; i++) {
          const p = this.c[i];
          if (!p || p.t !== T || i === fi || this.covered(i)) continue;
          const d = 0.25 + this.dist(i, fi) * 0.045;
          act.targets.push(i);
          if (mate.s && mate.s !== SP.FISH) {
            const s = mate.s === SP.PUFF ? SP.PUFF : (this.rand() < 0.5 ? SP.ROW : SP.COL);
            if (!p.s) { p.s = s; plan.converts.push({ i, id: p.id, s, delay: d }); }
            plan.seeds.set(i, d + 0.35);
          } else plan.seeds.set(i, d);
        }
        plan.seeds.set(mi, 0.1);
        return plan;
      }
      // two specials
      const kinds = [P.s, Q.s].sort();
      P.s = 0; Q.s = 0;
      plan.seeds.set(at, 0); plan.seeds.set(other, 0);
      if (kinds[0] === SP.PUFF && kinds[1] === SP.PUFF) plan.acts.push({ kind: 'puff', i: at, r: 2, delay: 0 });
      else if (kinds[1] === SP.PUFF) plan.acts.push({ kind: 'bigcross', i: at, delay: 0 });
      else plan.acts.push({ kind: 'cross', i: at, delay: 0 });
      return plan;
    }

    dist(i, j) { const [a, b] = this.xy(i), [c, d] = this.xy(j); return Math.hypot(a - c, b - d); }

    // Work out every cell a plan clears, following specials that get hit.
    expand(plan) {
      const clear = new Map(plan.seeds);
      const effects = [];
      const madeAt = new Set(plan.made.map(m => m.i));
      const queue = [];
      const spent = new Set();
      const add = (i, d) => {
        if (i < 0 || !this.c[i] || madeAt.has(i) || this.covered(i)) return;
        if (clear.has(i) && clear.get(i) <= d) return;
        clear.set(i, d);
        if (this.c[i].s && !spent.has(i)) queue.push({ i, d });
      };
      plan.acts.forEach(a => queue.push({ act: a, d: a.delay }));
      for (const [i, d] of plan.seeds) if (this.c[i] && this.c[i].s && !madeAt.has(i)) queue.push({ i, d });
      let guard = 0;
      while (queue.length && guard++ < 500) {
        const q = queue.shift();
        let act = q.act;
        if (!act) {
          if (spent.has(q.i) || !this.c[q.i]) continue;
          spent.add(q.i);
          const s = this.c[q.i].s;
          if (s === SP.ROW) act = { kind: 'row', i: q.i };
          else if (s === SP.COL) act = { kind: 'col', i: q.i };
          else if (s === SP.PUFF) act = { kind: 'puff', i: q.i, r: 1 };
          else if (s === SP.FISH) {
            // hit by something else: picks the most common kind
            const cnt = new Array(TYPES.length).fill(0);
            this.c.forEach((p, i) => { if (p && p.t >= 0 && !p.s && !this.covered(i)) cnt[p.t]++; });
            const T = cnt.indexOf(Math.max(...cnt));
            act = { kind: 'fish', i: q.i, t: T, targets: [] };
          }
          if (!act) continue;
          act.delay = q.d;
        }
        const [x, y] = this.xy(act.i);
        const d0 = act.delay + 0.05;
        effects.push(act);
        const line = (dx, dy) => { for (let k = 1; k < Math.max(this.W, this.H); k++) { const xx = x + dx * k, yy = y + dy * k; if (xx < 0 || yy < 0 || xx >= this.W || yy >= this.H) break; add(this.idx(xx, yy), d0 + k * 0.045); } };
        const row = yy => { if (yy < 0 || yy >= this.H) return; for (let xx = 0; xx < this.W; xx++) add(this.idx(xx, yy), d0 + Math.abs(xx - x) * 0.045); };
        const col = xx => { if (xx < 0 || xx >= this.W) return; for (let yy = 0; yy < this.H; yy++) add(this.idx(xx, yy), d0 + Math.abs(yy - y) * 0.045); };
        if (act.kind === 'row') { line(1, 0); line(-1, 0); }
        else if (act.kind === 'col') { line(0, 1); line(0, -1); }
        else if (act.kind === 'cross') { row(y); col(x); }
        else if (act.kind === 'bigcross') { row(y - 1); row(y); row(y + 1); col(x - 1); col(x); col(x + 1); }
        else if (act.kind === 'puff') {
          const r = act.r || 1;
          for (let yy = y - r; yy <= y + r; yy++) for (let xx = x - r; xx <= x + r; xx++) if (xx >= 0 && yy >= 0 && xx < this.W && yy < this.H) add(this.idx(xx, yy), d0 + Math.hypot(xx - x, yy - y) * 0.06);
        } else if (act.kind === 'fish' && act.targets && !act.targets.length) {
          this.c.forEach((p, i) => { if (p && p.t === act.t && i !== act.i && !this.covered(i)) { act.targets.push(i); add(i, d0 + 0.2 + this.dist(i, act.i) * 0.04); } });
        }
      }
      return { clear, effects };
    }

    // One step of play after a move. Returns a phase for the screen to animate, or null when settled.
    next() {
      if (this.pending) {
        const ph = this.doClear(this.pending);
        this.pending = null;
        this.needFall = true;
        return ph;
      }
      if (this.needFall) {
        this.needFall = false;
        const ph = this.doFall();
        this.chain++;
        if (!this.tickle) this.pending = this.planMatches(null);
        return ph;
      }
      if (this.tickle) {
        const ph = this.doHand();
        this.pending = this.planMatches(null); // veg he was lying on may line up now
        return ph;
      }
      if (!this.won() && this.movesLeft > 0 && !this.findMoves(1).length) return this.doShuffle();
      return null;
    }

    doClear(plan) {
      const { clear, effects } = this.expand(plan);
      const cells = [];
      const mult = 1 + this.chain * 0.5;
      for (const [i, delay] of clear) {
        const p = this.c[i];
        if (!p) continue;
        const f0 = this.frost[i];
        if (f0 > 0) this.frost[i] = f0 - 1;
        if (p.t >= 0) this.collected[p.t]++;
        cells.push({ i, id: p.id, t: p.t, s: p.s, delay, frostBefore: f0, frostAfter: this.frost[i] });
        this.c[i] = null;
      }
      // the cell where a special is made also melts frost under it
      plan.made.forEach(m => {
        const p = this.c[m.i];
        if (!p) return;
        if (this.frost[m.i] > 0) { cells.push({ i: m.i, id: -1, t: -9, s: 0, delay: 0, frostBefore: this.frost[m.i], frostAfter: this.frost[m.i] - 1 }); this.frost[m.i]--; }
        p.s = m.s; if (m.s === SP.FISH) p.t = -1;
      });
      // only the match the player made moves him; cascades (and the bonus at the end) just make his fingers twitch
      const touch = this.feel(cells.map(c => c.i));
      if (this.own) this.tickle = touch;
      const twitch = !!touch && !this.own;
      this.own = false;
      const gain = Math.round(cells.filter(c => c.id > 0).length * 60 * mult + plan.made.length * 120 + effects.length * 80);
      this.score += gain;
      return { type: 'clear', cells, made: plan.made.map(m => ({ ...m })), effects, converts: plan.converts, gain, chain: this.chain, twitch };
    }

    // Which sides of the hand did a clear touch?
    feel(cells) {
      const h = this.hand; if (!h) return null;
      let left = 0, right = 0, tips = 0;
      new Set(cells).forEach(i => {
        const [x, y] = this.xy(i);
        if (y < h.reach && x === h.x - 1) left++;
        else if (y < h.reach && x === h.x + HAND_W) right++;
        else if (y === h.reach && x >= h.x && x < h.x + HAND_W) tips++;
      });
      return left || right || tips ? { left, right, tips } : null;
    }
    // He always shifts one step away from the tickle: from one side he rolls to the other, at the fingertips
    // (or on both sides at once, or with no room to roll) he pulls back up. His palm is warm, so it melts
    // a layer of frost wherever it lands.
    doHand() {
      const h = this.hand, { left, right, tips } = this.tickle, from = { ...h }, melted = [];
      this.tickle = null;
      const nx = h.x + Math.sign(left - right);
      if (tips < Math.abs(left - right) && nx >= 0 && nx + HAND_W <= this.W) {
        const was = this.c.map((p, i) => this.covered(i));
        h.x = nx;
        this.frost.forEach((f, i) => { if (f > 0 && this.covered(i) && !was[i]) { this.frost[i]--; melted.push({ i, frostAfter: f - 1 }); } });
      } else if (--h.reach <= 0) this.hand = null;
      return { type: 'hand', from, to: { ...h }, gone: !this.hand, melted, left, right, tips };
    }

    // Where would this swap send him? { x, reach } (reach 0: gone), or null if he stays or it is down to luck.
    landing(a, b) {
      if (!this.hand || !this.c[a] || !this.c[b]) return null;
      const ss = [this.c[a].s, this.c[b].s];
      if (ss.includes(SP.FISH) && (ss.includes(SP.ROW) || ss.includes(SP.COL))) return null; // which way each roller turns is chance
      const g = this.clone(1);
      if (!g.swap(a, b)) return null;
      g.next();
      return g.tickle ? g.doHand().to : null;
    }

    doFall() {
      const moves = [], spawns = [];
      for (let x = 0; x < this.W; x++) {
        const slots = [];
        for (let y = 0; y < this.H; y++) if (this.active[this.idx(x, y)]) slots.push(y);
        const pieces = slots.map(y => this.c[this.idx(x, y)]).filter(Boolean);
        const fromY = new Map(slots.filter(y => this.c[this.idx(x, y)]).map(y => [this.c[this.idx(x, y)].id, y]));
        const need = slots.length - pieces.length;
        const fresh = [];
        for (let k = 0; k < need; k++) fresh.push(this.newPiece(this.randType()));
        const all = fresh.concat(pieces);
        slots.forEach((y, k) => {
          const p = all[k];
          this.c[this.idx(x, y)] = p;
          if (k < need) spawns.push({ id: p.id, t: p.t, s: p.s, x, ty: y, fy: -(need - k) - 0.3 });
          else if (fromY.get(p.id) !== y) moves.push({ id: p.id, x, fy: fromY.get(p.id), ty: y });
        });
      }
      return { type: 'fall', moves, spawns };
    }

    doShuffle() {
      const cells = [];
      for (let i = 0; i < this.c.length; i++) if (this.c[i] && !this.covered(i)) cells.push(i);
      for (let tries = 0; tries < 100; tries++) {
        const ps = cells.map(i => this.c[i]);
        for (let k = ps.length - 1; k > 0; k--) { const j = (this.rand() * (k + 1)) | 0; [ps[k], ps[j]] = [ps[j], ps[k]]; }
        cells.forEach((i, k) => (this.c[i] = ps[k]));
        if (!this.findRuns().length && this.findMoves(1).length) break;
        if (tries > 60) cells.forEach(i => { if (!this.c[i].s) this.c[i].t = this.randType(); });
      }
      return { type: 'shuffle', moves: cells.map(i => ({ id: this.c[i].id, t: this.c[i].t, x: i % this.W, ty: (i / this.W) | 0 })) };
    }

    // Every real move on the board (optionally stop after `limit`).
    findMoves(limit = 1e9) {
      const out = [];
      for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
        const a = this.idx(x, y);
        if (!this.c[a] || this.covered(a)) continue;
        for (const [dx, dy] of [[1, 0], [0, 1]]) {
          if (!this.inside(x + dx, y + dy)) continue;
          const b = this.idx(x + dx, y + dy);
          if (!this.c[b] || this.covered(b)) continue;
          const A = this.c[a], B = this.c[b];
          let ok = A.s === SP.FISH || B.s === SP.FISH || (A.s && B.s);
          if (!ok) {
            this.c[a] = B; this.c[b] = A;
            ok = this.lineAt(a) || this.lineAt(b);
            this.c[a] = A; this.c[b] = B;
          }
          if (ok) { out.push([a, b]); if (out.length >= limit) return out; }
        }
      }
      return out;
    }
    lineAt(i) {
      const p = this.c[i]; if (!p || p.t < 0) return false;
      const [x, y] = this.xy(i);
      const t = p.t;
      const g = (xx, yy) => (this.inside(xx, yy) && this.c[this.idx(xx, yy)] && !this.covered(this.idx(xx, yy)) ? this.c[this.idx(xx, yy)].t : -9);
      let h = 1; for (let k = 1; g(x - k, y) === t; k++) h++; for (let k = 1; g(x + k, y) === t; k++) h++;
      if (h >= 3) return true;
      let v = 1; for (let k = 1; g(x, y - k) === t; k++) v++; for (let k = 1; g(x, y + k) === t; k++) v++;
      return v >= 3;
    }

    // Goals
    goalList() {
      const g = this.level.goal, out = [];
      if (g.collect) for (const k in g.collect) out.push({ kind: 'collect', t: +k, need: g.collect[k], have: Math.min(this.collected[+k], g.collect[k]) });
      if (g.frost) { const left = this.frost.reduce((a, b) => a + (b > 0 ? 1 : 0), 0); out.push({ kind: 'frost', need: this.frostStart, have: this.frostStart - left }); }
      if (g.hand) out.push({ kind: 'hand', need: this.handStart, have: this.handStart - (this.hand ? this.hand.reach : 0) });
      if (g.score) out.push({ kind: 'score', need: g.score, have: Math.min(this.score, g.score) });
      return out;
    }
    won() { return this.goalList().every(g => g.have >= g.need); }
    settled() { return !this.pending && !this.needFall && !this.tickle; }

    // A hint that helps: the move whose own match does most for the goal (it doesn't look ahead, so it won't play the game for you).
    hintMove() {
      const need = new Set(this.goalList().filter(gl => gl.kind === 'collect' && gl.have < gl.need).map(gl => gl.t));
      const iceTop = [...Array(this.W)].map((_, x) => { for (let y = 0; y < this.H; y++) if (this.frost[this.idx(x, y)] > 0) return y; return 99; });
      let best = null, bs = -1;
      for (const [a, b] of this.findMoves()) {
        const g = this.clone(1);
        if (!g.swap(a, b) || !g.pending) continue;
        const cells = [...g.expand(g.pending).clear.keys()], hand = g.feel(cells); // his hand: fingertips push it back, sides roll it
        const s = cells.reduce((n, i) => n + (g.frost[i] > 0 ? 10 : 0) + (g.c[i] && need.has(g.c[i].t) ? 10 : 0) + (((i / g.W) | 0) > iceTop[i % g.W] ? 2 : 0) + 1, hand ? hand.tips * 14 + (hand.left + hand.right) * 4 : 0); // under the ice also helps: it brings new ones down onto it
        if (s > bs) { bs = s; best = [a, b]; }
      }
      return best || this.findMoves(1)[0] || null;
    }
    // Stars are for moves left over. How many are needed for two and for three?
    static starMarks(level) { return level.stars || [Math.ceil(level.moves * 0.15), Math.ceil(level.moves * 0.35)]; }
    stars() { const [two, three] = Game.starMarks(this.level); return this.movesLeft >= three ? 3 : this.movesLeft >= two ? 2 : 1; }

    // A calm board as plain data, and back again, to carry on after closing the game.
    pack() { const { level, rand, pending, needFall, ...rest } = this; return JSON.parse(JSON.stringify(rest)); }
    static unpack(level, data) { const g = new Game(level); Object.assign(g, data, { pending: null, needFall: false }); g.rand = mulberry((Math.random() * 1e9) | 0); return g; }

    // Finale after a win: the moves left wake that many pieces as rollers, and every special on the board goes off with them.
    finale(max) {
      const plain = [], woken = [];
      this.c.forEach((p, i) => { if (p && !p.s && !this.covered(i)) plain.push(i); });
      while (woken.length < max && this.movesLeft > 0 && plain.length) {
        const i = plain.splice((this.rand() * plain.length) | 0, 1)[0];
        this.movesLeft--; this.c[i].s = this.rand() < 0.5 ? SP.ROW : SP.COL; woken.push(i);
      }
      const all = []; this.c.forEach((p, i) => { if (p && p.s && !this.covered(i)) all.push(i); });
      if (!all.length) return null;
      this.pending = { seeds: new Map(all.map((i, k) => [i, k * 0.12])), made: [], acts: [], converts: [] }; this.chain = 0;
      return woken;
    }

    clone(seed) {
      const g = Object.create(Game.prototype);
      Object.assign(g, this);
      g.c = this.c.map(p => (p ? { ...p } : null));
      g.frost = this.frost.slice();
      g.collected = this.collected.slice();
      g.rand = mulberry(seed == null ? (this.rand() * 1e9) | 0 : seed);
      g.hand = this.hand && { ...this.hand };
      g.pending = null; g.needFall = false; g.tickle = null; g.own = false;
      return g;
    }
    // Runs a move to the end on a copy, for hints and the watch-me-play bot.
    rate(a, b) {
      const g = this.clone(12345);
      const before = g.goalList();
      const made0 = 0;
      if (!g.swap(a, b)) return -1;
      let cleared = 0, specials = 0, steps = 0, ph;
      while ((ph = g.next()) && steps++ < 40) {
        if (ph.type === 'clear') { cleared += ph.cells.filter(c => c.id > 0).length; specials += ph.made.length; }
      }
      const after = g.goalList();
      let goal = 0;
      after.forEach((gl, k) => { const b0 = before[k]; const left0 = b0.need - b0.have, left1 = gl.need - gl.have; goal += (left0 - left1) * (gl.kind === 'score' ? 0.02 : gl.kind === 'frost' ? 3 : 2); });
      const A = this.c[a], B = this.c[b];
      const usesSpecial = (A.s ? 1 : 0) + (B.s ? 1 : 0);
      return goal * 3 + cleared + specials * 6 + (g.won() ? 500 : 0) - usesSpecial * (g.won() ? 0 : 2) + made0;
    }
    bestMove() {
      const ms = this.findMoves();
      let best = null, bs = -1;
      for (const [a, b] of ms) {
        const s = this.rate(a, b) + this.rand() * 0.5;
        if (s > bs) { bs = s; best = [a, b]; }
      }
      return best;
    }
  }

  // Levels. mask: '.' cell, ' ' no cell. frost: digits per cell. hand: { x: left column, reach: rows it covers from the top }. Type ids are TYPES' order.
  const LEVELS = [
    { n: 5, moves: 18, goal: { collect: { 1: 20 } }, scene: 'intro' },
    { n: 5, moves: 18, goal: { collect: { 0: 28, 3: 28 } } },
    { n: 5, moves: 20, goal: { score: 12000 }, tip: 'specials' },
    { n: 5, moves: 20, goal: { frost: true }, scene: 'restock',
      frost: ['........', '........', '..1111..', '.111111.', '.111111.', '..1111..', '........', '........'] },
    { n: 6, moves: 24, goal: { collect: { 2: 18, 5: 18 } },
      mask: ['........', '........', '........', '...  ...', '...  ...', '........', '........', '........'] },
    { n: 6, moves: 25, goal: { collect: { 4: 20, 1: 20, 0: 20 } }, scene: 'sleep' },
    { n: 5, moves: 26, goal: { frost: true },
      frost: ['11....11', '12....21', '........', '...22...', '...22...', '........', '12....21', '11....11'] },
    { types: [0, 2, 3, 4, 5, 6], moves: 26, goal: { collect: { 6: 20, 3: 20 } }, scene: 'restock',
      mask: [' ...... ', '........', '........', '........', '........', '........', '........', ' ...... '] },
    { n: 6, moves: 22, goal: { score: 13000, collect: { 5: 16 } } },
    { n: 6, moves: 30, goal: { frost: true }, scene: 'sleep',
      mask: ['  ....  ', ' ...... ', '........', '........', '........', '........', ' ...... ', '  ....  '],
      frost: ['  ....  ', ' .1..1. ', '..1111..', '.112211.', '.112211.', '..1111..', ' .1..1. ', '  ....  '] },
    { n: 6, moves: 30, goal: { collect: { 0: 18, 4: 18 }, frost: true },
      frost: ['........', '........', '........', '11222211', '11222211', '........', '........', '........'] },
    { types: [1, 2, 3, 4, 5, 6], moves: 30, goal: { collect: { 1: 22, 3: 22, 6: 22 } }, scene: 'restock', end: true,
      mask: ['.. .. ..', '........', '........', ' ...... ', ' ...... ', '........', '........', '.. .. ..'] },
  ];

  return { TYPES, SP, Game, LEVELS, HAND_W, mulberry };
})();
if (typeof module !== 'undefined') module.exports = Logic;
