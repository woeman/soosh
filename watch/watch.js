/* ===== Watch it play itself: "?watch=1[&style=id][&chapter=n][&tv=1]". The styles, and the director that runs them.
   Every board is a real game: the levels, rules and animations are the game's own, and WatchPlayer chooses each swap while
   you look. Only the deal is fixed (a seed), so a board shown here is one that turned out well. See README.md. ===== */
(() => {
  const K = WatchKit; if (!K.on) return;
  const P = WatchPlayer, Sh = WatchShots, $ = s => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const sleep = s => new Promise(r => setTimeout(r, s * 1000)), frame = () => new Promise(r => requestAnimationFrame(r));
  const rng = Logic.mulberry(20261), rnd = (a, b) => a + rng() * (b - a);
  let S = null, now = null, close = null, side = 'right', turnNo = 0, dark = true, cam = null;
  const wide = () => innerWidth / innerHeight >= 1.15 && innerHeight >= 520;

  // ---------- fades. Every part ends in the dark and the next one lifts it once its first picture is up ----------
  const lift = () => { if (dark) { dark = false; if (first) { first = false; K.ready(style.id, total()); } else K.fade(false); } };
  const drop = async () => { if (!dark) { dark = true; await K.fade(true); } if (close) { const c = close; close = null; await c(); } };
  let first = true, style = null, parts = [];
  const total = () => parts.reduce((n, p) => n + p.secs, 0);

  // ---------- a board ----------
  // o: level, seed, taste, open ('chapter3', 'glide-over', 'restock' or nothing), side, time, shots, calm (slower), slips (moves where it fumbles)
  async function board(o) {
    side = o.side || 'right'; document.body.classList.remove('quiet');
    S.begin(o.level, o.seed); now = { taste: 'lively', time: 'midnight', shots: ['nap', 'low', 'street', 'face'], calm: 1, slips: [], ...o, n: 0 };
    if (o.open) { const p = S.runScene(o.open); await frame(); lift(); await p; }
    cam = Sh.room(now.shots[0]);
    const done = new Promise(r => { now.done = r; });
    S.mode = 'play'; S.goLive(); hand.rest(true); if (dark) { await sleep(0.15); lift(); }
    const me = now, look = async () => { for (let k = 1; now === me; k++) { await sleep(me.calm > 1 ? 13 : 10); if (now === me && !awake) cam.go(me.shots[k % me.shots.length], 6); } }; look();
    await sleep(0.5); turn(); await done; hand.off(); await sleep(0.7); now = null;
  }
  let awake = false;
  // two specials meeting: the picture slows for a second, so everyone can be seen flying
  const T = { speed: 1 };
  async function savour() { await sleep(0.24); T.speed = 0.5; await sleep(1.1); for (let k = 0.5; k < 1; k += 0.05) { T.speed = k; await frame(); await frame(); } T.speed = 1; }
  const hand = (() => { // glides from veg to veg, presses, drags, and waits under the board while they run
    const h = { x0: 0, y0: 0, x1: 0, y1: 0, t0: 0 }; let on = false, press = 0;
    const put = (x, y) => { h.x0 = h.x1 = x; h.y0 = h.y1 = y; h.t0 = S.clock - (press > 0.5 ? 0.02 : 1); S.hand = h; };
    async function to(x, y, secs, p = press) { const x0 = h.x0, y0 = h.y0, t0 = S.clock; press = p; const bow = Math.hypot(x - x0, y - y0) * 0.08; for (let k = 0; k < 1;) { k = clamp((S.clock - t0) / secs, 0, 1); const e = ease(k); put(x0 + (x - x0) * e, y0 + (y - y0) * e - Math.sin(e * Math.PI) * bow); await frame(); if (!on) return; } }
    const spot = () => { const r = S.rect; return [r.x + r.w * 0.62, r.y + r.h + r.cs * 0.55]; };
    return {
      rest(jump) { on = true; press = 0; const [x, y] = spot(); if (jump) put(x, y + S.rect.cs * 1.5); return to(x, y, 0.6); },
      to, off() { on = false; S.hand = null; }, press(p) { press = p; put(h.x0, h.y0); },
    };
  })();
  async function turn() {
    const me = now, g = Off.game, id = ++turnNo; if (!me || !g || Off.busy || S.mode !== 'play') return;
    const ok = () => id === turnNo && now === me && !Off.busy && S.mode === 'play';
    const t0 = S.clock, it = P.think(g, me.taste, P.seedOf(g)); let r = it.next();
    for (let from = performance.now(); !r.done; r = it.next()) if (performance.now() - from > 6) { await frame(); from = performance.now(); } // a few thoughts a frame
    if (!r.value.length || !ok()) return;
    const [a, b] = r.value[0][1], sp = i => g.c[i] && g.c[i].s, pair = sp(a) && sp(b), n = me.n++, at = i => S.cellPx(i % g.W, (i / g.W) | 0), cs = S.rect.cs;
    const slow = me.calm > 1, look = pair ? 0.75 : slow ? rnd(0.5, 1.1) : n % 5 === 4 ? rnd(0.7, 1.0) : rnd(0.05, 0.25);
    if (me.slips.includes(n)) { // reaches for one that doesn't fit, and it hops straight back
      const real = new Set(g.findMoves().map(m => m.join())), near = [[a - 1, a], [a, a + 1], [a, a + g.W], [a - g.W, a]].find(([p, q]) => p >= 0 && q < g.c.length && g.c[p] && g.c[q] && !g.covered(p) && !g.covered(q) && (q - p > 1 || ((p / g.W) | 0) === ((q / g.W) | 0)) && !real.has([p, q].join()));
      if (near) { await grab(near[0], near[1]); if (ok()) S.hand = null; if (ok()) await Off.playMove(near[0], near[1]); return; }
    }
    if ((slow || n % 6 === 3) && !pair && r.value[2]) { const [x, y] = at(r.value[2][1][0]); await hand.to(x, y, 0.55, 0); if (!ok()) return; S.glance = r.value[2][1][0]; await sleep(slow ? 0.7 : 0.35); S.glance = -1; } // nearly goes for another one
    if (!ok()) return;
    async function grab(p, q) { const [x, y] = at(p); await hand.to(x, y, slow ? 0.6 : 0.36, 0); if (!ok()) return; S.glance = p; const s = S.sprites.get(g.c[p].id); if (s) s.shock = 0.5; await sleep(look); hand.press(1); await sleep(0.09); if (!ok()) return; S.glance = -1; const [x1, y1] = at(q); hand.to(x + (x1 - x) * 1.02, y + (y1 - y) * 1.02, 0.2, 1); await sleep(0.05); }
    await grab(a, b); if (!ok()) return;
    if (pair) { me.big = (me.big || 0) + 1; if (!awake) cam.go(cam.name === 'nap' ? 'low' : 'nap', 3); }
    const p = Off.playMove(a, b); if (pair) savour(); sleep(0.26).then(() => now === me && hand.rest()); await p;
  }

  // ---------- the garden ----------
  const beds = (() => { const r = Logic.mulberry(77), l = []; let last = -1; for (let i = 0; i < 60; i++) { let a; do a = (r() * 7) | 0; while (a === last); last = a; let b; do b = (r() * 7) | 0; while (b === a); l.push({ stars: r() < 0.55 ? 3 : r() < 0.75 ? 2 : 1, kinds: [a, b] }); } return l; })();
  // o: n (beds), arrive (somebody new comes first), steps: [[shot, seconds] | 'knock' | 'wake' ...]
  async function garden(o) {
    if (!window.Garden) return;
    await drop(); document.body.classList.add('quiet'); S.mode = 'garden';
    const list = beds.slice(0, o.n).map(b => ({ ...b })); if (o.arrive) list[o.n - 1].stars = 3;
    let shot = null, t0 = 0, cut = false, api = null, up; const opened = new Promise(r => { up = r; });
    const film = (t, g) => { api.t = t; if (!shot) return cut ? (cut = false, { snap: true }) : null; const q = shot(t - t0, g); if (q && cut) { cut = false; q.snap = true; } return q; };
    Object.defineProperty(film, 'fov', { get: () => (shot && shot.fov ? shot.fov * (innerWidth < innerHeight ? 1.38 : 1) : 0) });
    api = { t: 0 };
    const set = (name, secs) => { shot = name === 'own' ? null : Sh.GARDEN[name](secs); t0 = api.t; cut = true; };
    if (!o.arrive) set(o.steps[0][0], o.steps[0][1] + 1.2);
    const over = Garden.tour(list, { film, arrive: o.arrive ? [o.n - 1, 0] : null, plan(t, a) { Object.assign(api, a); if (up) { up(); up = null; } } });
    close = async () => { api.done && api.done(); await over; };
    await Promise.race([opened, sleep(6)]); await sleep(0.3); lift();
    if (o.arrive) { await sleep(1); while (api.busy) await sleep(0.1); await sleep(0.6); }
    let begun = !o.arrive; // the first shot is already running
    for (const [name, secs] of o.steps) {
      if (name === 'knock') { await K.fade(true); set('door'); await sleep(0.12); await K.fade(false); await sleep(2.2); api.knock(); await sleep(1); while (api.busy) await sleep(0.1); continue; } // everybody ducks, and the chef has a look round
      if (name === 'find') { api.find(); await sleep(secs); continue; } // the one who was hiding runs home
      if (!begun) { await K.fade(true); set(name, secs + 1.2); await sleep(0.12); await K.fade(false); } begun = false;
      await sleep(secs);
    }
  }

  // ---------- the kitchen by itself: a story without its board, or a quiet look at the sleeping chef ----------
  async function story(o) {
    await drop(); document.body.classList.add('quiet'); side = 'right'; S.begin(o.level, o.seed || 7); now = null;
    const p = S.runScene(o.name, o.name === 'ending' ? { toTitle: true } : {}); await frame(); lift();
    if (o.secs) { await sleep(o.secs); await drop(); Scenes.end(); } await p; if (o.secs) return; await drop();
  }
  async function kitchen(o) {
    await drop(); document.body.classList.add('quiet'); S.begin(o.level || 9, o.seed || 7); now = null; S.mode = 'wait'; S.showHud(false);
    full = Sh.room(o.shots[0][0]); S.mode = 'garden'; // nothing of the board is drawn
    $('#cv').style.visibility = 'hidden'; Scenes.live({ view: { x: 0, y: 0, w: innerWidth, h: innerHeight }, clip: null, still: false, time: o.time, film: full, onWake: on => { if (on) full.go('up', 1.4); } });
    close = async () => { Scenes.stopLive(); $('#cv').style.visibility = ''; };
    await sleep(0.2); lift();
    for (const [name, secs] of o.shots) { if (name === 'wake') { Scenes.wakeUp(false); await sleep(secs); continue; } full.go(name, 7); await sleep(secs); }
  }
  let full = null;

  // ---------- the styles ----------
  // Seeds come from watch/scout.mjs. secs are measured lengths, also in watch.json.
  const STYLES = [
    { id: 'escape', title: 'The great escape', parts: [
      { title: 'Early morning', secs: 90, go: [() => board({ level: 0, seed: 12069, open: 'chapter1', time: 'dawn', shots: ['nap', 'low', 'face'] }), () => garden({ n: 3, arrive: true, steps: [['along', 8]] })] },
      { title: 'Mid-morning', secs: 90, go: [() => board({ level: 10, seed: 9812, open: 'chapter2', time: 'morning', side: 'left', shots: ['nap', 'street', 'face'] }), () => garden({ n: 9, arrive: true, steps: [['rise', 10]] })] },
      { title: 'Lunch lull', secs: 90, go: [() => board({ level: 20, seed: 8554, open: 'chapter3', time: 'noon', slips: [2], shots: ['nap', 'low', 'street'] }), () => garden({ n: 15, steps: [['along', 8], ['knock', 0]] })] },
      { title: 'Tea time', secs: 90, go: [() => board({ level: 30, seed: 10145, open: 'chapter4', time: 'tea', side: 'left', shots: ['nap', 'face', 'low'] }), () => garden({ n: 27, arrive: true, steps: [['walk', 13]] })] },
      { title: 'Closing up', secs: 90, go: [() => board({ level: 40, seed: 11514, open: 'chapter5', time: 'dusk', shots: ['nap', 'street', 'low'] }), () => garden({ n: 40, steps: [['rise', 12], ['find', 3]] })] },
      { title: 'Midnight', secs: 90, go: [() => board({ level: 50, seed: 9035, open: 'chapter6', side: 'left', slips: [3], shots: ['nap', 'low', 'street', 'face'] }), () => story({ name: 'ending', level: 50, secs: 12.6 }), () => garden({ n: 60, steps: [['walk', 16], ['rise', 13]] })] },
    ] },
    { id: 'combo', title: 'Combo night', parts: [
      { title: 'Warm-up', secs: 60, go: [() => board({ level: 1, seed: 8998, taste: 'showy', open: 'glide-crowd', time: 'tea', shots: ['nap', 'low'] })] },
      { title: 'Double trouble', secs: 60, go: [() => board({ level: 5, seed: 7259, taste: 'showy', open: 'glide-along', time: 'dusk', side: 'left', shots: ['nap', 'street'] })] },
      { title: 'The big one', secs: 60, go: [() => board({ level: 12, seed: 7481, taste: 'showy', open: 'glide-over', shots: ['nap', 'low', 'face'] }), () => garden({ n: 60, steps: [['rise', 9]] })] },
    ] },
    { id: 'chef', title: 'The chef\u2019s night', parts: [
      { title: 'After closing', secs: 60, go: [() => story({ name: 'chapter5', level: 40, secs: 14.6 }), () => kitchen({ shots: [['nap', 4], ['face', 8], ['cat', 8]] })] },
      { title: 'Something moved', secs: 60, go: [() => story({ name: 'chapter6', level: 50, secs: 14.2 }), () => garden({ n: 33, steps: [['along', 7], ['knock', 0]] })] },
      { title: 'A heavy hand', secs: 60, go: [() => story({ name: 'chapter3', level: 20, secs: 14.4 }), () => story({ name: 'chapter4', level: 30, secs: 14.2 }), () => kitchen({ time: 'tea', shots: [['low', 4], ['street', 6], ['wake', 6]] })] },
      { title: 'Where did they go?', secs: 60, go: [() => story({ name: 'ending', level: 50, secs: 12.6 }), () => garden({ n: 52, steps: [['walk', 14], ['rise', 10]] })] },
    ] },
    { id: 'careful', title: 'Careful cook', parts: [
      { title: 'Snow angel', secs: 80, go: [() => board({ level: 27, seed: 7148, taste: 'careful', calm: 1.6, open: 'glide-face', side: 'left', slips: [2], shots: ['face', 'nap', 'low'] })] },
      { title: 'Snow globe', secs: 80, go: [() => board({ level: 40, seed: 7370, taste: 'careful', calm: 1.6, open: 'glide-along', time: 'dusk', shots: ['low', 'face', 'nap'] }), () => garden({ n: 21, arrive: true, steps: [['along', 8]] })] },
    ] },
    { id: 'garden', title: 'The snowy garden', parts: [
      { title: 'First snowdrops', secs: 40, go: [() => garden({ n: 6, arrive: true, steps: [['along', 9]] }), () => garden({ n: 16, steps: [['walk', 11], ['knock', 0]] })] },
      { title: 'The whole hill', secs: 60, go: [() => garden({ n: 34, steps: [['along', 9], ['rise', 11], ['find', 3]] }), () => garden({ n: 60, steps: [['walk', 18], ['rise', 14]] })] },
    ] },
  ];
  window.WatchStage = { STYLES, board, garden, story, kitchen }; // for trying a part out from the console

  // ---------- running a style ----------
  async function show() {
    const want = STYLES.find(s => s.id === K.style);
    style = want || STYLES[Math.floor(Math.random() * STYLES.length)];
    parts = K.chapter != null && style.parts[K.chapter] ? [style.parts[K.chapter]] : style.parts;
    for (const p of parts) { await drop(); K.part(p.title); for (const step of p.go) await step(); }
    K.ended();
  }

  // what the game asks of the showreel (see the TV lines in src/)
  window.SooshWatch = {
    join(api) { S = api; },
    async start() {
      try { await Promise.race([window.Scenes ? Scenes.loading : new Promise(r => { addEventListener('kitchen', () => r(Scenes.loading)); addEventListener('kitchenfailed', r); }), sleep(45)]); if (window.Scenes && Scenes.ready) Sh.addGlides(Scenes); await show(); } catch (e) { console.error(e); K.failed(e && e.message || e); }
    },
    get speed() { return T.speed; }, turn, won() { now && now.done(); }, lost() { now && now.done(); },
    cap: () => 400,
    boardX: (W, bw) => { const m = Math.max(18, W * 0.028); return side === 'left' ? m : W - bw - m; },
    view: (W, H, x, bw) => (side === 'left' ? { x: x + bw, y: 0, w: W - x - bw, h: H } : { x: 0, y: 0, w: x, h: H }),
    live: () => ({ time: now && now.time, ...(wide() && cam ? { film: cam } : {}), onWake(on) { awake = on; S.chefWakes(on); if (cam && now) cam.go(on ? 'up' : now.shots[0], on ? 1.1 : 5); } }),
    // the board sits in its own pool of light, and the kitchen falls off softly behind it
    shade(b, W, H, x, y, w, h, cs) {
      const left = side === 'left', a = left ? x + w + cs * 2.6 : x - cs * 2.6, z = left ? x + w * 0.7 : x + w * 0.3;
      const g = b.createLinearGradient(a, 0, z, 0); g.addColorStop(0, 'rgba(14,8,10,0)'); g.addColorStop(1, 'rgba(14,8,10,0.66)'); b.fillStyle = g; b.fillRect(0, 0, W, H);
      const r = b.createRadialGradient(x + w / 2, y + h / 2, w * 0.35, x + w / 2, y + h / 2, w * 0.95); r.addColorStop(0, 'rgba(255,176,96,0.30)'); r.addColorStop(0.55, 'rgba(255,150,80,0.09)'); r.addColorStop(1, 'rgba(255,150,80,0)'); b.fillStyle = r; b.fillRect(0, 0, W, H);
    },
  };
})();
