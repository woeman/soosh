/* ===== "?watch=1", before the game starts: a pretend save kept in memory, silence, a clock that can stop, and hands off
   the controls. watch.js directs; this only prepares the stage. ===== */
(() => {
  if (!WatchKit.on) return;
  // ---------- the player's save is never read or written ----------
  const mem = new Map([['soosh-v1', JSON.stringify({ sfx: false, mus: false, live: true, last: 0, stars: [], beds: [], handTip: true, taught: 9, keys: true })]]);
  Object.assign(Storage.prototype, { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem(k, v) { mem.set(k, String(v)); }, removeItem(k) { mem.delete(k); }, clear() { mem.clear(); }, key: () => null });

  // ---------- pause stops the game's clock, not only the picture ----------
  const now = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), caf = cancelAnimationFrame.bind(window), st = setTimeout.bind(window), ct = clearTimeout.bind(window);
  let lost = 0, since = 0, held = []; const map = new Map(); let id = 1;
  const run = f => { try { f(); } catch (e) { console.error(e.stack || e); } };
  performance.now = () => (since || now()) - lost;
  window.requestAnimationFrame = f => { const me = id++, go = t => { if (since) { held.push([me, () => go(performance.now())]); map.set(me, null); return; } map.delete(me); f(t); }; map.set(me, raf(t => go(t - lost))); return me; };
  window.cancelAnimationFrame = i => { if (!map.has(i)) return; const r = map.get(i); if (r != null) caf(r); map.delete(i); held = held.filter(h => h[0] !== i); };
  const kept = new Map(); let tid = 1;
  window.setTimeout = (f, ms = 0, ...a) => {
    const me = tid++, t = { due: performance.now() + (+ms || 0), h: 0 };
    const go = () => { if (since) return; const more = t.due - performance.now(); if (more > 4) { t.h = st(go, more); return; } kept.delete(me); f(...a); };
    t.go = go; t.h = st(go, ms); kept.set(me, t); return me;
  };
  window.clearTimeout = i => { const t = kept.get(i); if (t) { ct(t.h); kept.delete(i); } };
  WatchKit.onpause = on => {
    if (on === !!since) return;
    if (on) { since = now(); return; }
    lost += now() - since; since = 0; const h = held; held = []; h.forEach(x => run(x[1])); [...kept.values()].forEach(t => { ct(t.h); t.h = st(t.go, Math.max(0, t.due - performance.now())); });
  };

  // ---------- any key, tap or stick gives the game back; inside the channel nothing does ----------
  const back = () => { const u = new URL(location.href); ['watch', 'style', 'chapter', 'tv'].forEach(k => u.searchParams.delete(k)); location.replace(u.href); };
  for (const n of ['pointerdown', 'pointermove', 'pointerup', 'click', 'touchstart', 'wheel', 'keydown', 'keyup', 'contextmenu']) addEventListener(n, e => {
    e.stopImmediatePropagation();
    if (WatchKit.tv || !e.isTrusted) return;
    if (n === 'pointerdown' || (n === 'keydown' && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(F\d+|Shift|Control|Alt|Meta|AudioVolume.*|Media.*)$/.test(e.key))) back();
  }, { capture: true, passive: true });
  if (!WatchKit.tv) setInterval(() => { for (const p of navigator.getGamepads ? navigator.getGamepads() : []) if (p && (p.buttons.some(b => b.pressed) || p.axes.some(a => Math.abs(a) > 0.6))) return back(); }, 200);

  // ---------- only what a viewer needs ----------
  const css = document.createElement('style');
  css.textContent = `body.wk .screen, body.wk #score, body.wk #menuBtn, body.wk #pips, body.wk #watchPill, body.wk #skip, body.wk #coach, body.wk #loading, body.wk #gardenBack { display: none !important; }
body.wk #hud { transition: opacity .6s ease; gap: 1.6vh; }
body.wk.quiet #hud { opacity: 0; }
body.wk.beside:not(.flat) #hud { padding-top: 1.7vh; justify-content: center; }
body.wk.beside:not(.flat) #goals { flex: none; gap: 1.2vh; }
body.wk.beside:not(.flat) .goal { min-height: 6.2vh; border-radius: 3.1vh; padding: .4vh 1.9vh .4vh .7vh; gap: .8vh; background: rgba(255, 246, 230, .94); }
body.wk.beside:not(.flat) .goal canvas { width: 5.4vh; height: 5.4vh; } body.wk.beside:not(.flat) .goal b { font-size: 3vh; }
body.wk.beside:not(.flat) #moves { width: 7vh; height: 7vh; } body.wk.beside:not(.flat) #moves > b { font-size: 3.1vh; line-height: 1; } body.wk.beside:not(.flat) #moves > span { font-size: 1.25vh; }
body.wk #chapter { font-size: clamp(30px, 5.4vh, 64px); top: 6%; }`;
  document.head.append(css);
  WatchKit.leave = back;
})();
