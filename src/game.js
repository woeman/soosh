/* ===== The game: screens, play, animation, sound, music slots, watch-me-play ===== */
(() => {
  const { Game, LEVELS, CHAPTERS, TYPES, SP } = Logic;
  const { HAND_W } = Logic;
  const $ = s => document.querySelector(s);
  const cv = $('#cv'), ctx = cv.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeIO = t => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  // Today's board sits outside the list of levels: it has no number, no stars and no bed in the garden.
  const DAY = -1; let today = Daily.on(new Date());
  const levelAt = i => (i === DAY ? today : LEVELS[i]);

  // ---------- save ----------
  const SAVE_KEY = 'soosh-v1';
  let save = { stars: [], beds: [], sfx: true, mus: true, live: true, last: 0 };
  const readSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } };
  const goodStars = a => (Array.isArray(a) ? Array.from(a, v => clamp(Math.floor(+v) || 0, 0, 3)) : []);
  const idsOf = s => (Array.isArray(s.ids) ? s.ids : [...Array(12)].map((_, i) => 'original-' + (i + 1))); // saves from before ids existed belong to the first 12 levels
  Object.assign(save, readSave()); save.stars = goodStars(save.stars);
  // Stars follow each level's id, so they survive when levels are added or put in a new order.
  (() => {
    const ids = LEVELS.map(l => l.id), had = idsOf(save), kept = save.kept && typeof save.kept === 'object' ? save.kept : {}; // kept: stars from levels that are not in the game just now
    if (had.join() !== ids.join()) {
      had.forEach((id, i) => { if (save.stars[i]) kept[id] = Math.max(kept[id] || 0, save.stars[i]); });
      save.last = ids.indexOf(had[save.last]); save.stars = goodStars(ids.map(id => kept[id])); save.kept = kept;
    }
    save.ids = ids; save.last = clamp(Math.floor(+save.last) || 0, 0, LEVELS.length - 1);
  })();
  Beds.mend(save, LEVELS, TYPES.length);
  // stars won in another tab are kept, as long as that tab has the same levels
  const persist = () => { const now = readSave(); if (idsOf(now).join() === save.ids.join()) goodStars(now.stars).forEach((n, i) => { save.stars[i] = Math.max(save.stars[i] || 0, n); }); try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

  // Levels you're in the middle of, newest first, so leaving never costs you a board.
  const NOW_KEY = 'soosh-now-v1', levelKey = lv => JSON.stringify(lv);
  const boards = () => { try { const a = JSON.parse(localStorage.getItem(NOW_KEY)); return Array.isArray(a) ? a.filter(o => o && o.g && o.g.movesLeft >= 0 && Array.isArray(o.g.c) && o.g.c.length === o.g.W * o.g.H) : []; } catch (e) { return []; } };
  const oldDay = o => /"day":"/.test(o.key) && !o.key.includes(`"day":"${Daily.key(new Date())}"`); // yesterday's board makes room
  const dropBoard = (add = []) => { const key = levelKey(game.level); try { localStorage.setItem(NOW_KEY, JSON.stringify([...add, ...boards().filter(o => o.key !== key && !oldDay(o))].slice(0, 6))); } catch (e) {} };
  const keepBoard = () => dropBoard([{ key: levelKey(game.level), g: game.pack() }]);
  const boardOf = i => { const o = boards().find(b => b.key === levelKey(levelAt(i))); return o && o.g; };
  function keptBoard() {
    for (const o of boards()) { const i = LEVELS.findIndex(lv => levelKey(lv) === o.key); if (i >= 0) return { i, g: o.g }; }
    return null;
  }

  // ---------- sound (made in code) ----------
  const Sfx = (() => {
    let ac = null, master = null;
    const ok = () => save.sfx && ac;
    function wake() {
      if (ac) { if (ac.state !== 'running') ac.resume(); return; }
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.55; const soft = ac.createDynamicsCompressor(); soft.threshold.value = -16; soft.ratio.value = 5; master.connect(soft); soft.connect(ac.destination); } catch (e) { ac = null; }
    }
    function tone(f0, f1, dur, type = 'sine', vol = 0.3, delay = 0) {
      if (!ok()) return;
      const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
    }
    function noise(dur, f0, f1, vol = 0.25, delay = 0, q = 1) {
      if (!ok()) return;
      const t = ac.currentTime + delay, n = Math.ceil(ac.sampleRate * dur);
      const b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(); s.buffer = b;
      const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur);
    }
    const PENT = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
    return {
      wake, tone, noise,
      select: () => { tone(700, 1100, 0.09, 'sine', 0.2); },
      swap: () => { tone(380, 520, 0.12, 'triangle', 0.18); },
      nope: () => { tone(300, 240, 0.11, 'square', 0.07); tone(280, 200, 0.13, 'square', 0.07, 0.12); },
      // each piece let go is a wooden tock plus a little bell note that climbs with the cascade
      pop: (chain, k) => { const f = PENT[clamp(chain * 2 + (k % 4), 0, PENT.length - 1)]; tone(f * 0.5, f * 0.32, 0.07, 'triangle', 0.2); tone(f, f * 1.01, 0.3, 'sine', 0.12, 0.012); tone(f * 2, f * 2.01, 0.16, 'sine', 0.035, 0.012); noise(0.03, 2600, 1200, 0.09, 0, 1); },
      yay: () => { const f = 820 + Math.random() * 520; tone(f, f * 1.7, 0.09, 'triangle', 0.07, 0.05); tone(f * 1.5, f * 2.1, 0.1, 'triangle', 0.05, 0.15); },
      roll: () => { noise(0.45, 400, 2400, 0.18, 0, 0.8); tone(220, 440, 0.4, 'triangle', 0.08); },
      puff: () => { noise(0.35, 1800, 300, 0.25, 0, 0.6); tone(160, 70, 0.3, 'sine', 0.3); },
      fish: () => { [0, 1, 2, 3, 4].forEach(k => tone(660 * Math.pow(1.19, k), 900 * Math.pow(1.19, k), 0.12, 'sine', 0.12, k * 0.06)); },
      make: () => { tone(880, 1760, 0.18, 'triangle', 0.14); tone(1320, 2000, 0.2, 'sine', 0.08, 0.05); },
      crack: () => { noise(0.12, 3000, 1500, 0.15, 0, 2); },
      land: () => { tone(200, 140, 0.05, 'sine', 0.05); },
      win: () => { [0, 2, 4, 5, 7, 9].forEach((k, i) => tone(PENT[k], PENT[k] * 1.01, 0.25, 'triangle', 0.16, i * 0.09)); },
      lose: () => { [5, 3, 1].forEach((k, i) => tone(PENT[k], PENT[k] * 0.97, 0.3, 'triangle', 0.14, i * 0.16)); },
      step: () => { noise(0.06, 500, 300, 0.08, 0, 2); },
      door: () => { tone(120, 90, 0.6, 'sawtooth', 0.04); noise(0.8, 900, 300, 0.12, 0.1, 0.5); },
      cold: () => { noise(1.2, 3000, 800, 0.12, 0, 0.4); },
      tok: () => { tone(620, 380, 0.06, 'triangle', 0.16); noise(0.04, 1500, 900, 0.12, 0, 2); },
      ding: () => { tone(1568, 1560, 0.9, 'sine', 0.22); tone(3136, 3130, 0.5, 'sine', 0.06); },
      shing: () => { noise(0.25, 6000, 9000, 0.12, 0, 3); },
      // a soft snore: a rumble going in, then a whistle going out
      snore: (k = 1) => { for (let j = 0; j < 9; j++) noise(0.09, 190 + j * 9, 130, (0.1 + j * 0.012) * k, j * 0.1, 2.2); noise(1.1, 700, 1500, 0.045 * k, 1.35, 3); tone(1150, 820, 0.9, 'sine', 0.012 * k, 1.45); },
      mumble: () => { [0, 0.16, 0.3, 0.52].forEach((d, j) => { tone(150 - j * 9, 120 - j * 6, 0.13, 'sawtooth', 0.035, d); noise(0.1, 420, 260, 0.06, d, 2.5); }); },
      // the sleepy hand: a ticklish giggle, a sleeve sliding along the board, a big soft flop
      tickle: (k = 1) => { [0, 0.09, 0.19, 0.28, 0.4].slice(0, 2 + k).forEach((d, j) => { tone(250 + (j % 2) * 55, 205, 0.08, 'triangle', 0.13, d); noise(0.06, 900, 500, 0.035, d, 2); }); },
      slide: () => { noise(0.34, 600, 1500, 0.09, 0, 0.7); },
      flop: () => { tone(120, 58, 0.26, 'sine', 0.3); noise(0.16, 420, 150, 0.2, 0, 0.7); },
      melt: () => { noise(0.5, 2400, 5200, 0.06, 0, 0.7); [0, 0.07, 0.15].forEach((d, j) => tone(620 + j * 190, 900 + j * 220, 0.09, 'sine', 0.07, d)); },
      hush: () => { noise(0.5, 5200, 3400, 0.05, 0, 0.8); },
      splash: () => { noise(0.25, 900, 2600, 0.1, 0, 1.2); },
      thump: (k = 1) => { tone(130, 46, 0.22, 'sine', 0.3 * k); noise(0.08, 700, 200, 0.14 * k, 0, 0.8); },
      patter: () => { [0, 0.07, 0.14].forEach((d, j) => tone(950 + j * 130, 700, 0.04, 'triangle', 0.05, d)); },
      snort: () => { noise(0.25, 300, 120, 0.3, 0, 2); tone(140, 90, 0.2, 'sawtooth', 0.08); },
      eep: () => { tone(1300, 1900, 0.08, 'sine', 0.08); },
    };
  })();
  window.Sfx = Sfx;
  // each veg has its own voice; the shared one covers the soy fish
  const say = (t, what) => { if (!Cast.say(t, what, Sfx, clock)) Sfx[what](); };

  // ---------- music slots ----------
  // Drop Cadence's tracks in here (an MP3 path next to this page, or pick files in Sound & music).
  const MUSIC_FILES = { menu: 'music/menu.mp3', board: 'music/board.mp3', chef: 'music/chef.mp3', sleep: 'music/sleep.mp3' };
  const STINGERS = { win: 'music/win.mp3', lose: 'music/lose.mp3', combo: 'music/combo.mp3' };
  const MUSIC_NAMES = { menu: 'Menu', board: 'Board', chef: 'Chef scene', sleep: 'Sleeping chef' };
  const Music = (() => {
    const src = { ...MUSIC_FILES }, picked = {};
    const els = {}; let cur = null, want = null, touched = false, kitchenIn = false;
    function el(scene) {
      if (els[scene]) return els[scene];
      const a = new Audio(); a.loop = true; a.preload = 'none'; a.volume = 0; a.src = src[scene];
      a.addEventListener('error', () => { a.dataset.bad = '1'; });
      return (els[scene] = a);
    }
    function fade(a, to, ms) {
      const from = a.volume, t0 = performance.now(), id = (a.fadeId = (a.fadeId || 0) + 1); // a newer fade takes over from this one
      const step = () => { if (a.fadeId !== id) return; const k = clamp((performance.now() - t0) / ms, 0, 1); a.volume = from + (to - from) * k; if (k < 1) requestAnimationFrame(step); else if (to === 0) a.pause(); };
      step();
    }
    function play(scene) {
      want = scene;
      if (!touched && !kitchenIn) return; // until the first tap it can't be heard anyway, so let the kitchen download first
      if (!save.mus) { if (cur) fade(els[cur], 0, 300); cur = null; return; }
      if (cur === scene) return;
      if (cur && els[cur]) fade(els[cur], 0, 800);
      cur = scene;
      const a = el(scene);
      if (a.dataset.bad && !picked[scene]) return;
      a.currentTime = 0;
      const p = a.play(); if (p && p.catch) p.catch(() => {});
      fade(a, 0.55, 900);
    }
    function setFile(scene, file) {
      const url = URL.createObjectURL(file); picked[scene] = file.name; src[scene] = url;
      if (els[scene]) { els[scene].pause(); delete els[scene]; }
      if (cur === scene) { cur = null; play(scene); }
    }
    // one-off stingers: level cleared, out of moves, big combo
    const stingEls = {}; let lastSting = 0;
    function sting(name) {
      if (!save.mus || !touched || performance.now() - lastSting < 1500) return;
      lastSting = performance.now();
      let a = stingEls[name];
      if (!a) { a = stingEls[name] = new Audio(STINGERS[name]); a.preload = 'auto'; a.addEventListener('error', () => { a.dataset.bad = '1'; }); }
      if (a.dataset.bad) return;
      a.currentTime = 0; a.volume = 0.8;
      if (cur && els[cur]) { const m = els[cur]; m.fadeId = (m.fadeId || 0) + 1; m.volume = 0.2; setTimeout(() => { if (els[cur] === m) fade(m, 0.55, 900); }, 1600); }
      const p = a.play(); if (p && p.catch) p.catch(() => {});
    }
    const start = () => { if (cur) return; kitchenIn = true; if (want) play(want); };
    addEventListener('kitchen', () => window.Scenes.loading.then(start)); addEventListener('kitchenfailed', start);
    return { play, setFile, picked, sting, touch: () => { touched = true; }, again: () => { const w = want; if (save.mus) cur = null; if (w) play(w); }, hush: on => { const a = cur && els[cur]; if (!a) return; if (on) a.pause(); else { const p = a.play(); if (p && p.catch) p.catch(() => {}); } } };
  })();

  // browsers only start music after the first tap or key, so try again then
  const firstTouch = () => { removeEventListener('pointerdown', firstTouch, true); removeEventListener('keydown', firstTouch, true); Sfx.wake(); Music.touch(); Music.again(); };
  addEventListener('pointerdown', firstTouch, true); addEventListener('keydown', firstTouch, true);

  // ---------- layout ----------
  let W = 0, H = 0, dpr = 1, cs = 40, pad = 16, bx0 = 0, by0 = 0, bx = 0, by = 0, bw = 0, bh = 0;
  let pawRoom = 0; // clear space above the board, where the chef's sleeve fades out
  let bgCanvas = null, surf = null;
  // Is the 3D kitchen up and running? Then the sleeping chef shows above the board (phone) or beside it (wide screen).
  const kitchen = () => !!(window.Scenes && window.Scenes.ready);
  const wide = () => W / H >= 1.15;
  const flat = () => wide() && H < 520; // a phone on its side: the board takes the full height and the counters move beside it
  const walnut = new Image(); walnut.crossOrigin = 'anonymous'; /* the same request as the kitchen's, so it's fetched once */ walnut.onload = () => layout(); walnut.src = 'models/walnut.webp';
  let bgLive = null, cover = 0, titleLive = false, pillRoom = 0; // pillRoom: space under the board for the Watching label
  function paintCounter(b, x, y, w, h) {
    if (!(walnut.complete && walnut.naturalWidth)) { b.save(); b.beginPath(); b.rect(x, y, w, h); b.clip(); Art.counter(b, W, H, cs); b.restore(); return; }
    const S = Math.max(420, Math.min(W, 620));
    for (let yy = 0; yy < H; yy += S) for (let xx = 0; xx < W; xx += S) { // mirrored so the grain runs on
      b.save(); b.beginPath(); b.rect(x, y, w, h); b.clip();
      const fx = (xx / S) % 2 ? -1 : 1, fy = (yy / S) % 2 ? -1 : 1; b.translate(xx + (fx < 0 ? S : 0), yy + (fy < 0 ? S : 0)); b.scale(fx, fy); b.drawImage(walnut, 0, 0, S + 1, S + 1); b.restore();
    }
    const lg = b.createRadialGradient(W * 0.5, by0, 20, W * 0.5, by0 + bh * 0.4, Math.max(W, H) * 0.75);
    lg.addColorStop(0, 'rgba(255,190,110,0.16)'); lg.addColorStop(0.45, 'rgba(40,16,8,0.22)'); lg.addColorStop(1, 'rgba(16,7,8,0.72)'); b.fillStyle = lg; b.fillRect(x, y, w, h);
  }
  function layout(again) {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const gw = game ? game.W : 8, gh = game ? game.H : 8;
    const hud = $('#hud'), titleMode = hud.hidden, live = kitchen() && !titleMode;
    document.body.classList.toggle('beside', live && wide()); document.body.classList.toggle('flat', !titleMode && flat());
    const hudEnd = titleMode ? 0 : hud.getBoundingClientRect().bottom, homeBar = parseFloat(getComputedStyle(document.body).getPropertyValue('--home-bar')) || 0;
    const top = titleMode ? Math.min(150, H * 0.15) : flat() ? 18 : hudEnd + 30;
    const bottom = titleMode ? Math.min(230, H * 0.25) : flat() ? 12 : Math.max(24, homeBar + 10) + pillRoom;
    const spare = H - top - bottom - ((W - 16) / (gw + 0.84)) * (gh + 0.84); // on a very short phone the board comes before the chef
    const chefRoom = live && !wide() ? Math.min(150, H * 0.17, Math.max(64, spare)) : 0;
    const across = !titleMode && flat() ? W - Math.max(20, W * 0.055) - 268 : W - 16; // sideways, the counters need a column of their own
    const was = [bx, by, cs].join();
    cs = Math.floor(Math.min(across / (gw + 0.84), (H - top - bottom - chefRoom) / (gh + 0.84), 78));
    pad = Math.round(cs * 0.42);
    bw = gw * cs + pad * 2; bh = gh * cs + pad * 2;
    bx0 = Math.round((W - bw) / 2);
    by0 = Math.round(top + Math.max(0, (H - top - bottom - bh) / 2));
    if (live && wide()) { bx0 = Math.round(Math.max((W - bw) / 2, W - bw - Math.max(20, W * 0.055))); hud.style.left = $('#score').style.left = ''; document.body.style.setProperty('--bx', bx0 + bw / 2 + 'px'); document.body.style.setProperty('--bw', Math.max(bw, 380) + 'px'); }
    else if (live) by0 = Math.round(H - bottom - bh);
    if (!titleMode && flat()) { bx0 = Math.round(W - bw - Math.max(20, W * 0.055)); document.body.style.setProperty('--bx', bx0 / 2 + 'px'); document.body.style.setProperty('--bw', Math.min(bx0 - 28, 420) + 'px'); }
    bx = bx0 + pad; by = by0 + pad;
    if (!titleMode) { // the column may just have changed width, which can wrap the goals differently
      const end = hud.getBoundingClientRect().bottom; $('#score').style.top = Math.max(end - 8, $('#goals').getBoundingClientRect().bottom + 4) + 'px';
      if (!again && !flat() && Math.abs(end - hudEnd) > 1) return layout(true);
    }
    if (was !== [bx, by, cs].join()) settleLoose();
    if (!titleMode && !$('#coach').hidden) placeCoach();
    pawRoom = flat() ? by0 : by0 - top + 30;
    const sheet = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const b = c.getContext('2d'); b.scale(dpr, dpr); return [c, b]; };
    surf = game ? Art.board(game.W, game.H, cs, game.active, dpr) : Art.board(8, 8, cs, new Array(64).fill(true), dpr);
    const putBoard = b => {
      b.save(); b.shadowColor = 'rgba(12,5,4,0.7)'; b.shadowBlur = cs * 0.6; b.shadowOffsetY = cs * 0.2;
      b.fillStyle = '#a8743c'; Art.rr(b, bx0, by0 + cs * 0.12, bw, bh, cs * 0.45); b.fill(); b.restore();
      b.drawImage(surf.canvas, bx0, by0, bw, bh);
      const g = b.createLinearGradient(bx0, by0, bx0 + bw * 0.3, by0 + bh); g.addColorStop(0, 'rgba(255,214,150,0.12)'); g.addColorStop(1, 'rgba(90,40,20,0.14)'); b.save(); Art.rr(b, bx0, by0, bw, bh, cs * 0.45); b.fillStyle = g; b.fill(); b.restore();
    };
    let b; [bgCanvas, b] = sheet(); paintCounter(b, 0, 0, W, H); putBoard(b);
    bgLive = null;
    if (live) {
      [bgLive, b] = sheet();
      if (wide()) { const g = b.createLinearGradient(bx0 - cs * 3, 0, bx0 + bw * 0.4, 0); g.addColorStop(0, 'rgba(14,8,10,0)'); g.addColorStop(1, 'rgba(14,8,10,0.62)'); b.fillStyle = g; b.fillRect(0, 0, W, H); }
      else {
        const y0 = by0 - cs * 0.95; paintCounter(b, 0, y0, W, H - y0);
        b.globalCompositeOperation = 'destination-out'; const g = b.createLinearGradient(0, y0, 0, by0 - cs * 0.1); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.fillRect(0, y0 - 1, W, by0 - cs * 0.1 - y0 + 1); b.globalCompositeOperation = 'source-over';
      }
      putBoard(b);
    }
    const kl = cs * 3.3; knifeImg = document.createElement('canvas'); knifeImg.width = Math.ceil(kl * 1.3 * dpr); knifeImg.height = Math.ceil(kl * 0.4 * dpr);
    const kx = knifeImg.getContext('2d'); kx.scale(dpr, dpr); kx.translate(kl * 0.85, kl * 0.2); Art.knife(kx, kl, 0);
    if (kitchen() && window.Scenes.isLive) window.Scenes.relive(liveView());
  }
  // the board has moved on screen: anything still flying was aimed at the old place, so it arrives now
  function settleLoose() {
    escapers.forEach(e => { if (e.target && !e.done) { goalShown[e.t] = (goalShown[e.t] || 0) + 1; pendingGoal[e.t]--; } });
    escapers = []; effects = []; popups = []; particles = []; if (goalEls.length) updateHud();
  }
  // lay out again, also in the middle of a story scene, whose camera has to land on the board's new place
  function refit() {
    if (!(window.Scenes && window.Scenes.active)) return layout();
    showHud(true); layout(); showHud(false); window.Scenes.reframe({ x: bx0, y: by0, w: bw, h: bh });
  }
  // which part of the screen the kitchen shows through
  function liveView() {
    if (titleLive) return wide() ? { view: { x: W * 0.34, y: 0, w: W * 0.66, h: H }, clip: null } : { view: { x: 0, y: H * 0.13, w: W, h: H * 0.5 }, clip: null };
    if (wide()) return { view: { x: 0, y: H * 0.1, w: Math.max(200, bx0), h: H * 0.85 }, clip: null };
    const top = $('#hud').getBoundingClientRect().bottom + 6;
    return { view: { x: 0, y: top, w: W, h: Math.max(60, by0 - top) }, clip: { x: 0, y: 0, w: W, h: Math.min(H, by0) } };
  }
  function goLive() {
    if (!kitchen()) return;
    titleLive = false; hush = false; layout();
    if (window.Scenes.live({ ...liveView(), still: !save.live, armAway: !!paw, onWake: chefWakes })) cover = 1;
    draw(0); // laying out wiped the picture
  }
  // he sits up: everyone holds their breath until he drops off again
  let hush = false;
  function chefWakes(on) {
    hush = on;
    if (on) { Sfx.hush(); sprites.forEach(s => { s.shock = 0.3; }); }
    else sprites.forEach(s => { later(Math.random() * 0.5, () => { s.shock = 0; s.sqv = -2.2; s.relief = 0.9; }); });
  }
  let knifeImg = null;
  const cellPx = (x, y) => [bx + (x + 0.5) * cs, by + (y + 0.5) * cs];

  // ---------- state ----------
  let game = null, levelIdx = 0, mode = 'title'; // title | play | scene | card | pause
  let sprites = new Map(); // id -> sprite
  let escapers = [], particles = [], effects = [], popups = [], timers = [];
  let visFrost = [];
  let ending = false; // a win or lose card is on its way
  let queued = null, hurry = false, fast = 1, met = []; // a swap waiting its turn; finale at speed; specials just made
  let busy = false, sel = -1, hintCells = null, lastAct = 0, knifeGlint = -1, knifeT = 0;
  let cursor = { x: 3, y: 4, on: false };
  let watching = false, demo = false, lent = false, demoBoard = false, /* lent: a board the game plays for itself, demoBoard: the title's own */ botHand = null, shake = 0;
  let clock = 0, goalEls = [], moveN = 0; // moveN counts swaps

  let paw = null; // the chef's sleepy hand as it looks right now: left column and reach, both gliding

  function makeSprite(p, x, y) {
    const s = { id: p.id, t: p.t, s: p.s, x, y, ty: y, vy: 0, falling: false, sq: 0, sqv: 0, seed: Math.random() * 100, shock: 0, lx: 0, ly: 0, llx: 0, lly: 0, pop: 0, hop: 0, flash: 0, alpha: 1, sw: null, ox: 0, oy: 0, vox: 0, voy: 0, relief: 0, tilt: 0, held: 0 };
    sprites.set(p.id, s); return s;
  }
  function buildSprites() {
    sprites.clear(); escapers = []; particles = []; effects = []; popups = []; timers = [];
    game.c.forEach((p, i) => { if (p) makeSprite(p, i % game.W, (i / game.W) | 0); });
    visFrost = game.frost.slice();
    placePaw();
  }
  function placePaw() {
    paw = game.hand ? { x: game.hand.x, reach: game.hand.reach, lift: 0, sq: 0, sqv: 0, curl: 0, wig: 0, ph: 0, seen: 0, z: 2, mv: null } : null;
  }
  const later = (sec, fn) => timers.push({ at: clock + sec, fn });
  const wait = sec => new Promise(r => later(sec, r));

  // ---------- particles ----------
  function burst(x, y, kind, n, col = null) {
    if (reduced) n = Math.ceil(n / 3); if (particles.length > 240) n = Math.ceil(n / 4);
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, sp = (0.6 + Math.random()) * cs * (kind === 'ice' ? 3 : 2.4);
      particles.push({ kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - cs * 1.2, life: 0, max: 0.5 + Math.random() * 0.45, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, size: cs * (0.06 + Math.random() * 0.07), col });
    }
  }
  const TYPE_COL = ['#7cc95a', '#ff9a3c', '#d8eb7c', '#f2476c', '#a06a42', '#ffe04a', '#8a4fbf'];

  // ---------- HUD ----------
  const iconCache = {};
  function icon(t, mood = 'scared', px = 80) {
    const key = t + mood + px;
    if (!iconCache[key]) iconCache[key] = Art.pieceCanvas(t, 0, mood, px);
    const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(iconCache[key], 0, 0); return c;
  }
  function frostIcon(px = 80, layers = 1) {
    const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d');
    Art.frost(x, px * 0.1, px * 0.1, px * 0.8, layers, 0.4); return c;
  }
  function handIcon(px = 80) {
    const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), u = px * 0.4;
    [['hand', { curl: 0, wig: 0, ph: 0 }], ['sleeve', { len: 1 }]].forEach(([k, q]) => { const im = Art.handImage(u, 1, k, q); x.drawImage(im.c, px * 0.52 - im.w / 2, px * 0.97 - im.up); }); return c;
  }
  function starIcon(px = 80) {
    const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d');
    x.fillStyle = '#f2b400'; Art.star(x, px / 2, px / 2, px * 0.42, px * 0.18); return c;
  }
  const goalIcon = (gl, mood, px) => (gl.kind === 'collect' ? icon(gl.t, mood, px) : gl.kind === 'frost' ? frostIcon(px, thick() ? 2 : 1) : gl.kind === 'hand' ? handIcon(px) : starIcon(px));
  const thick = () => !!(game.level.frost || []).some(r => /[2-9]/.test(r));
  function buildHud() {
    const g = $('#goals'); g.innerHTML = ''; goalEls = [];
    game.goalList().forEach(gl => {
      const d = document.createElement('div'); d.className = 'goal';
      d.append(goalIcon(gl));
      const b = document.createElement('b'); d.append(b); g.append(d); goalEls.push({ el: d, b, gl });
    });
    updateHud();
  }
  function updateHud() {
    if (!game) return;
    const list = game.goalList();
    list.forEach((gl, k) => {
      const e = goalEls[k]; if (!e) return;
      const left = Math.max(0, gl.need - visHave(gl, k));
      e.b.textContent = !left ? '✓' : gl.kind === 'score' ? `${gl.have.toLocaleString()} / ${shortNum(gl.need)}` : left; // points count up
      e.el.classList.toggle('points', gl.kind === 'score' && !!left);
      e.el.classList.toggle('done', !left);
    });
    $('#score').classList.toggle('double', list.some(gl => gl.kind === 'score' && gl.have < gl.need));
    $('#movesN').textContent = game.movesLeft; $('#moves > span').textContent = game.movesLeft === 1 ? 'move' : 'moves';
    $('#moves').classList.toggle('low', game.movesLeft <= 3 && !game.won());
    if (!ending) $('#pips').className = 'n' + starsNow(game.won() ? 0 : 1); // the winning swap costs a move too
    $('#scoreN').textContent = shownScore.toLocaleString();
  }
  // goals count down as pieces actually reach them
  let goalShown = [];
  function visHave(gl, k) { return gl.kind === 'collect' ? Math.min(gl.need, goalShown[gl.t] || 0) : gl.have; }
  const shortNum = n => (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : n);
  let shownScore = 0;
  function goalTarget(t) {
    const e = goalEls.find(e => e.gl.kind === 'collect' && e.gl.t === t);
    if (!e) return null;
    if (goalShown[t] + (pendingGoal[t] || 0) >= e.gl.need) return null;
    const r = e.el.querySelector('canvas').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, el: e.el };
  }
  let pendingGoal = [];

  // ---------- level flow ----------
  function startLevel(i, opts = {}) {
    levelIdx = i === DAY ? DAY : clamp(i, 0, LEVELS.length - 1);
    $('#pips').hidden = levelIdx === DAY;
    if (!demo && levelIdx !== DAY) { save.last = levelIdx; persist(); } // the title's own demo doesn't move your place
    demoBoard = demo; lent = watching && !opts.board; fast = 1; finaleT = 0;
    game = levelIdx === DAY ? Daily.deal(today, opts.board) : opts.board ? Game.unpack(LEVELS[levelIdx], opts.board) : new Game(LEVELS[levelIdx]);
    pillRoom = watching && !demo ? 50 : 0; queued = null; hurry = false; met = []; coach(); showPill();
    goalShown = game.collected.slice(); pendingGoal = new Array(TYPES.length).fill(0);
    shownScore = game.score; scoreTween = null; sel = -1; hintCells = null; busy = ending = false; down = null;
    const mid = (x, y) => Math.abs(x - 3) + Math.abs(y - 4); // the key cursor starts on a real square
    for (let y = 0, best = 99; y < game.H; y++) for (let x = 0; x < game.W; x++) if (game.inside(x, y) && !game.covered(y * game.W + x) && mid(x, y) < best) { best = mid(x, y); cursor.x = x; cursor.y = y; }
    showHud(true);
    buildSprites(); buildHud(); // before the layout, which measures the goals
    layout();
    lastAct = clock;
    return game;
  }
  let levelRun = 0;
  // the kitchen is a few megabytes, so the first scene may have to wait for it a moment
  const kitchenDone = new Promise(r => { addEventListener('kitchen', () => r(window.Scenes.loading)); addEventListener('kitchenfailed', () => r(false)); });
  let waited = false; // only ever wait once
  async function kitchenLoaded(ms) {
    if (kitchen() || waited || (window.Scenes && window.Scenes.failed)) return;
    const box = $('#loading'), from = performance.now(); box.hidden = false;
    await Promise.race([kitchenDone, new Promise(r => { setTimeout(r, ms); box.onclick = () => { if (performance.now() - from > 2000) r(); }; })]);
    box.hidden = true; waited = true;
  }
  addEventListener('kitchen', () => window.Scenes.loading.then(ok => {
    if (!ok) return;
    if (demo) { startLevel((Math.random() * 6) | 0); showHud(false); mode = 'title'; titleKitchen(); } else if (game && (mode === 'play' || mode === 'pause' || mode === 'card')) goLive();
  }));
  addEventListener('kitchenlost', () => { hush = false; const t = titleLive; titleLive = false; if (t) toTitle(); else if (game) layout(); });
  // stars still in reach; after "+5 moves" a win is worth one, so running out never pays better than playing well
  const starsNow = spend => { if (game.helped) return 1; const left = game.movesLeft; game.movesLeft -= spend; const n = game.stars(); game.movesLeft = left; return n; };
  // walking away while the last swap is still settling, or before its card came up: it counts
  function leaveBoard() {
    if (!game || ending || demoBoard || watching || !game.movesUsed) return;
    while (game.next());
    if (game.won()) { if (levelIdx === DAY) save.today = game.level.day; else { save.stars[levelIdx] = Math.max(save.stars[levelIdx] || 0, starsNow(0)); Beds.free(save, levelIdx, LEVELS[levelIdx], game.collected); } persist(); dropBoard(); } else keepBoard();
  }
  async function enterLevel(i, board) {
    leaveBoard(); hideScreens();
    const lv = levelAt(i);
    startLevel(i, { board });
    if (!board && !watching) dropBoard();
    titleLive = false; if (window.Scenes) window.Scenes.stopLive && window.Scenes.stopLive();
    const run = ++levelRun;
    if (lv.scene && !board) { mode = 'wait'; await kitchenLoaded(12000); if (run !== levelRun) return; }
    if (lv.scene && !board && kitchen()) await runScene(lv.scene);
    if (run !== levelRun) return;
    mode = 'play'; goLive();
    Music.play('board');
    if (!board && game.hand && !save.handTip && !watching) { await handTip(); save.handTip = true; persist(); } // the first time they meet his hand
    if (run !== levelRun) return;
    if (!board) await goalCard();
    if (run !== levelRun) return;
    lastAct = clock; coach();
    if (watching) botTurn(); else if (board && game.movesLeft <= 0) afterSettle(); // they had just run out
  }
  async function runScene(name, extra = {}) {
    if (!kitchen()) return;
    mode = 'scene';
    showHud(true); layout(); showHud(false);
    $('#skip').hidden = watching;
    Music.play(name === 'sleep' ? 'sleep' : 'chef');
    const pieces = game ? [...sprites.values()].map(s => ({ x: s.x, y: s.y, t: s.t, s: s.s })) : [];
    try {
      await window.Scenes.play(name, {
        W: game.W, H: game.H, cs, pad, rect: { x: bx0, y: by0, w: bw, h: bh }, board: surf.canvas, frost: game.frost.slice(), active: game.active.slice(),
        pieces, pieceTex: (t, s, mood) => Art.pieceCanvas(t, s, mood, 256), auto: watching, ...extra,
      });
    } catch (e) { console.warn('scene failed', e); }
    $('#skip').hidden = true;
    if (!extra.toTitle) { showHud(true); layout(); draw(0); }
    window.Scenes.fadeOut();
    await new Promise(r => setTimeout(r, 560)); // let the picture fade into the 2D board before the live view takes over
  }
  function showHud(on) {
    $('#hud').hidden = !on; $('#score').hidden = !on;
    $('#hud').classList.remove('hide'); $('#score').classList.remove('hide');
  }
  function hideScreens() { document.querySelectorAll('.screen').forEach(s => (s.hidden = true)); }
  function showScreen(id) { hideScreens(); $('#' + id).hidden = false; const b = $('#' + id).querySelector('button'); if (b && !matchMedia('(pointer:coarse)').matches) b.focus({ preventScroll: true }); }

  function card(html, buttons, opts = {}) {
    return new Promise(res => {
      const from = performance.now(), was = document.activeElement, body = $('#cardBody'); body.innerHTML = '';
      if (typeof html === 'string') body.innerHTML = html; else body.append(html);
      const row = document.createElement('div'); row.className = 'cardButtons';
      buttons.forEach((b, k) => {
        const el = document.createElement('button'); el.className = b.cls || (k ? 'small' : 'big primary'); el.innerHTML = b.label;
        el.onclick = () => { if (performance.now() - from < (opts.hold || 0)) return; Sfx.wake(); close(b.v); }; row.append(el);
      });
      body.append(row);
      const prev = mode; mode = 'card';
      $('#card').hidden = false;
      const first = row.querySelector('button'); if (first && !matchMedia('(pointer:coarse)').matches) first.focus({ preventScroll: true });
      let auto = null;
      if (opts.auto) auto = setTimeout(() => close(buttons[0].v), opts.auto);
      const tapAway = e => { if (opts.tapClose && e.target.id === 'card' && performance.now() - from >= (opts.hold || 0)) close(buttons[0].v); };
      $('#card').addEventListener('pointerdown', tapAway);
      function close(v) { clearTimeout(auto); $('#card').removeEventListener('pointerdown', tapAway); $('#card').hidden = true; mode = prev === 'card' ? 'play' : prev; if (was && was.getClientRects().length && !matchMedia('(pointer:coarse)').matches) was.focus({ preventScroll: true }); res(v); }
    });
  }
  // what the level wants, in a few plain words
  function goalWords() {
    const kinds = game.goalList().map(gl => gl.kind), ice = kinds.includes('frost'), veg = kinds.includes('collect');
    if (kinds.includes('hand')) return 'Match at his fingertips to push his hand off the board' + (ice && veg ? ', melt the ice and free the veg.' : ice ? ', and melt the ice.' : veg ? ', and free the veg.' : '.');
    if (ice && game.hand) return 'His warm hand melts ice. Match beside it to roll it over.';
    if (ice) return (veg ? 'Free the veg, and match on the ice to melt it.' : 'Match on the ice to melt it.') + (game.frost.some(f => f > 1) ? ' Thick ice takes two.' : '');
    if (veg) return 'Line up three to set them free.';
    return kinds.includes('score') ? 'Free anyone you like. Bigger matches score more.' : '';
  }
  function goalCard() {
    const wrap = document.createElement('div'); wrap.style.display = 'grid'; wrap.style.gap = '12px';
    const t = document.createElement('p'); t.className = 'cardTitle'; t.textContent = levelIdx === DAY ? 'Today\u2019s board' : 'Level ' + (levelIdx + 1); wrap.append(t);
    const g = document.createElement('div'); g.className = 'cardGoals';
    game.goalList().forEach(gl => {
      const d = document.createElement('div');
      d.append(goalIcon(gl, 'hope', 128));
      const s = document.createElement('span'); s.textContent = gl.kind === 'score' ? shortNum(gl.need) + ' points' : gl.need; d.append(s); g.append(d);
    });
    wrap.append(g);
    if (!watching) { const w = goalWords(); if (w) { const p = document.createElement('p'); p.className = 'say'; p.textContent = w; wrap.insertBefore(p, g); } }
    if (!watching && thick()) { // thick ice, then thin, then gone
      const r = document.createElement('div'); r.className = 'tipRow'; const to = () => { const b = document.createElement('b'); b.textContent = '→'; return b; };
      const free = document.createElement('b'); free.textContent = '✓'; free.style.cssText = 'font-size:30px;color:#2f9a55';
      r.append(frostIcon(112, 2), to(), frostIcon(112, 1), to(), free); wrap.append(r);
    }
    const m = document.createElement('p'); m.className = 'note'; m.textContent = game.level.name + ' · ' + game.movesLeft + ' moves'; wrap.append(m);
    if (!watching && levelIdx !== DAY) {
      const st = document.createElement('p'); st.className = 'marks';
      st.innerHTML = `Moves left over: ${Game.starMarks(game.level)[0]} for <i>★★</i>, ${Game.starMarks(game.level)[1]} for <i>★★★</i>`; wrap.append(st);
    }
    return card(wrap, [{ label: 'Go', v: 1 }], { auto: watching ? 1400 : 0, tapClose: true });
  }
  // How the specials are made and what they do: all three from the pause menu, or the one just made for the first time.
  const SPECIALS = [
    { s: SP.ROW, n: 4, shape: 'line', name: 'Bamboo roller', does: 'Line it up again and it frees the whole row or column its arrows point along.' },
    { s: SP.PUFF, n: 5, shape: 'L', name: 'Wasabi puff', does: 'Line it up again and it frees everyone around it.' },
    { s: SP.FISH, n: 5, shape: 'line', name: 'Soy fish', does: 'Swap it with anyone to free all of their kind.' },
  ];
  function specialsCard(just) {
    const wrap = document.createElement('div'); wrap.style.display = 'grid'; wrap.style.gap = '12px';
    const list = just ? SPECIALS.filter(k => k.s === (just[0].s === SP.COL ? SP.ROW : just[0].s)) : SPECIALS;
    const t = document.createElement('p'); t.className = 'cardTitle'; t.textContent = just ? list[0].name + '!' : 'How to play'; wrap.append(t);
    if (!just) { const p = document.createElement('p'); p.className = 'say'; p.textContent = 'Swap neighbours to line up three of a kind. Longer lines leave a helper behind:'; wrap.append(p); }
    list.forEach(({ s, n, shape, name, does }) => {
      const kind = just && just[0].t >= 0 ? just[0].t : 1;
      const r = document.createElement('div'); r.className = 'tipRow';
      const c = document.createElement('canvas'), rows = shape === 'L' ? 3 : 1, px = 28; c.width = (shape === 'L' ? 3 : n) * px * 2; c.height = rows * px * 2;
      const x = c.getContext('2d'); x.scale(2, 2);
      const cells = shape === 'L' ? [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]] : [...Array(n)].map((_, k) => [k, 0]);
      cells.forEach(([cx, cy]) => { x.save(); x.translate(cx * px + px / 2, cy * px + px / 2); Art.piece(x, kind, 0, px * 0.4, { mood: 'scared', t: 0 }); x.restore(); });
      c.style.height = rows * (just ? 34 : 15) + 'px';
      const arrow = document.createElement('b'); arrow.textContent = '→'; arrow.style.fontSize = '24px';
      const out = document.createElement('canvas'); out.width = out.height = 160; const ox = out.getContext('2d'); ox.translate(80, 82);
      Art.piece(ox, kind, just ? just[0].s : s, 52, { mood: 'scared', t: 0.5 }); out.style.height = out.style.width = (just ? 84 : 54) + 'px';
      const w = document.createElement('p'); w.className = 'say'; w.innerHTML = just ? does : `<b>${name}</b><br>${does}`;
      if (just) { r.append(c, arrow, out); wrap.append(r, w); } else { const pic = document.createElement('div'); pic.append(out, c); r.className = 'helper'; r.append(pic, w); wrap.append(r); }
    });
    if (!just) {
      const p = document.createElement('p'); p.className = 'say'; p.textContent = 'Swap two helpers together for something bigger. Moves left over at the end earn stars.'; wrap.append(p);
      if (matchMedia('(pointer:fine)').matches) { const q = document.createElement('p'); q.className = 'note'; q.textContent = 'Keys: arrows move, Space picks, H hint, W watch, Esc pause'; wrap.append(q); }
    }
    return card(wrap, [{ label: 'Got it', v: 1 }], { tapClose: true, hold: just ? 500 : 0 }); // a stray tap can't close it unseen
  }
  // The very first level shows the move: a hand slides one veg into line, over and over, until they do it themselves.
  let coachMove = null, coachT = 0;
  function coach(moved) {
    const el = $('#coach'), on = !moved && game && !demo && !watching && !ending && mode === 'play' && (save.taught || 0) < 2 && (levelIdx === 0 || levelIdx === DAY);
    coachMove = on ? game.hintMove() : null; coachT = clock; el.hidden = !on;
    if (on) { el.textContent = save.taught ? 'They got away! Now free the rest.' : 'Swap two to line up three of a kind'; placeCoach(); }
  }
  function placeCoach() { const el = $('#coach'); el.style.left = (flat() ? bx0 / 2 : bx0 + bw / 2) + 'px'; el.style.top = (flat() ? H * 0.8 : wide() ? by0 + bh + 6 : by0 - 26) + 'px'; }
  // the first time someone plays with keys, name them once
  function keyTip() {
    if (save.keys || coachMove) return; save.keys = true; persist();
    const el = $('#coach'); el.textContent = 'Arrows move · Space picks · H hint · W watch · Esc pause'; el.hidden = false; placeCoach(); later(7, () => { if (!coachMove) el.hidden = true; });
  }
  function drawCoach() {
    if (busy || mode !== 'play') return;
    const at = showSwap(coachMove, coachT); if (!at) return;
    at.forEach(([x, y], k) => { Art.rr(ctx, x - cs / 2 + 2, y - cs / 2 + 2, cs - 4, cs - 4, cs * 0.22); ctx.fillStyle = k ? 'rgba(255,255,235,0.45)' : 'rgba(255,255,235,0.8)'; ctx.fill(); ctx.lineWidth = cs * 0.07; ctx.strokeStyle = '#ff7a52'; ctx.stroke(); });
  }
  // a hand slides one of the two over to the other, again and again
  function showSwap([a, b], since) {
    const A = game.c[a], B = game.c[b]; if (!A || !B) return null;
    // the hand carries the one that ends up in line
    const c = game.c; [c[a], c[b]] = [B, A]; const swap = !game.lineAt(b) && game.lineAt(a); [c[a], c[b]] = [A, B];
    const [i, j] = swap ? [b, a] : [a, b], p = cellPx(i % game.W, (i / game.W) | 0), q = cellPx(j % game.W, (j / game.W) | 0);
    coachHand = { x0: p[0], y0: p[1], x1: q[0], y1: q[1], t0: clock - Math.min(0.5, ((clock - since) % 1.5) * 0.55) };
    return [p, q];
  }
  let coachHand = null;
  // tickle his fingertips and he pulls back, tickle his side and he rolls away, melting frost
  function handTip() {
    const wrap = document.createElement('div'); wrap.style.display = 'grid'; wrap.style.gap = '10px';
    const t = document.createElement('p'); t.className = 'cardTitle'; t.textContent = 'Tickle, tickle'; wrap.append(t);
    const row = document.createElement('div'); row.className = 'tipRow'; row.style.gap = '16px'; wrap.append(row);
    const u = 26, w = 5 * u, h = 5.4 * u;
    [['up', [[1.5, 3], [2.5, 3], [3.5, 3]]], ['side', [[0, 0], [0, 1], [0, 2]]]].forEach(([dir, veg]) => {
      const c = document.createElement('canvas'); c.width = w * 2; c.height = h * 2; c.style.width = w + 'px'; c.style.height = h + 'px'; row.append(c);
      const x = c.getContext('2d'); x.scale(2, 2); Art.rr(x, 0, 0, w, h, u * 0.5); x.fillStyle = '#ecca94'; x.fill(); x.save(); x.clip();
      const side = dir === 'side', y0 = 0.5 * u;
      if (side) [0, 1, 2].forEach(k => Art.frost(x, 3.6 * u, y0 + k * u, u, 1, k));
      const cx = (side ? 2.1 : 2.5) * u, tips = y0 + (side ? 3 : 2.6) * u;
      const put = (dx, dy, a) => { x.globalAlpha = a; [['hand', { curl: 0, wig: side || a < 1 ? 0 : 1, ph: 0.3 }], ['sleeve', { len: 3 }]].forEach(([k, q]) => { const im = Art.handImage(u, 2, k, q); x.drawImage(im.c, cx + dx - im.w / 2, tips + dy - im.up, im.w, im.h); }); x.globalAlpha = 1; };
      put(0, 0, 1);
      veg.forEach(([vx, vy]) => { x.save(); x.translate((vx + (side ? 0.6 : 0)) * u, y0 + (vy + 0.5) * u + (side ? 0 : u * 0.15)); Art.piece(x, side ? 3 : 1, 0, u * 0.48, { mood: 'happy', t: 0 }); x.restore(); });
      x.translate(side ? 3.3 * u : 4.25 * u, side ? 4.35 * u : 1.7 * u); if (!side) x.rotate(-Math.PI / 2);
      x.beginPath(); x.moveTo(-u * 0.55, 0); x.lineTo(u * 0.4, 0); x.moveTo(u * 0.05, -u * 0.35); x.lineTo(u * 0.45, 0); x.lineTo(u * 0.05, u * 0.35);
      x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#3b2418'; x.lineWidth = u * 0.34; x.stroke(); x.strokeStyle = '#fff6e6'; x.lineWidth = u * 0.16; x.stroke();
      x.restore();
    });
    return card(wrap, [{ label: 'Got it', v: 1 }], { tapClose: true });
  }
  function chefFace() { const i = new Image(); i.src = 'models/chef-portrait.webp'; i.alt = ''; i.className = 'cardChef'; return i; }

  // ---------- moves ----------
  async function playMove(a, b) {
    if (busy || mode !== 'play' || !game) return;
    busy = true; down = null; sel = -1; hintCells = null; lastAct = clock; moveN++;
    const A = sprites.get(game.c[a].id), B = sprites.get(game.c[b].id);
    if (game.covered(a) || game.covered(b)) giggle(0.5);
    const ok = game.swap(a, b);
    const [ax, ay] = [a % game.W, (a / game.W) | 0], [bxx, byy] = [b % game.W, (b / game.W) | 0];
    if (!ok) {
      Sfx.nope();
      A.sw = { fx: ax, fy: ay, tx: bxx, ty: byy, t0: clock, d: 0.14, back: true }; B.sw = { fx: bxx, fy: byy, tx: ax, ty: ay, t0: clock, d: 0.14, back: true };
      A.shock = B.shock = 0.6;
      if (cursor.on) { cursor.x = ax; cursor.y = ay; } // the key cursor goes back with the piece
      if ((save.slips = (save.slips || 0) + 1) <= 4) { persist(); const [px, py] = cellPx((ax + bxx) / 2, (ay + byy) / 2); popups.push({ x: clamp(px, bx0 + cs * 2.2, bx0 + bw - cs * 2.2), y: py - cs * 0.5, text: 'needs 3 in a row', life: 0, slow: true }); }
      await wait(0.32);
      busy = false; if (watching) botTurn(); return;
    }
    Sfx.swap();
    if (!watching && !demo && (save.taught || 0) < 2) { save.taught = (save.taught || 0) + 1; persist(); coach(true); }
    A.sw = { fx: ax, fy: ay, tx: bxx, ty: byy, t0: clock, d: 0.17 }; B.sw = { fx: bxx, fy: byy, tx: ax, ty: ay, t0: clock, d: 0.17 };
    await wait(0.18);
    A.x = bxx; A.y = A.ty = byy; B.x = ax; B.y = B.ty = ay; A.sw = B.sw = null;
    updateHud();
    await resolve();
    busy = false;
    afterSettle();
  }
  async function resolve() {
    let ph, guard = 0;
    while ((ph = game.next()) && guard++ < 200) {
      if (hurry) { while (game.next()); placeAll(); updateHud(); return; } // straight to how it ends
      if (ph.type === 'clear') await animClear(ph);
      else if (ph.type === 'fall') await animFall(ph);
      else if (ph.type === 'shuffle') await animShuffle(ph);
      else if (ph.type === 'hand') await animHand(ph);
      updateHud();
    }
  }
  function placeAll() { sprites.clear(); effects = []; game.c.forEach((p, i) => { if (p) makeSprite(p, i % game.W, (i / game.W) | 0); }); visFrost = game.frost.slice(); const had = !!paw; placePaw(); if (had && !paw && kitchen()) window.Scenes.relive({ armAway: false }); }
  function animClear(ph) {
    let maxD = 0, k = 0;
    // the special being made glows first
    ph.made.forEach(m => {
      const sp = sprites.get(m.id); if (!sp) return;
      later(0.1, () => { sp.s = m.s; if (m.s === SP.FISH) sp.t = -1; sp.pop = 1; sp.flash = 1; Sfx.make(); met.push(m); if (m.s === SP.FISH || ph.chain >= 2) Music.sting('combo'); const [x, y] = cellPx(sp.x, sp.y); burst(x, y, 'spark', 14); });
    });
    ph.converts.forEach(c => { later(c.delay, () => { const sp = sprites.get(c.id); if (sp) { sp.s = c.s; sp.flash = 1; sp.pop = 0.6; } }); });
    ph.effects.forEach(e => {
      later(e.delay, () => startEffect(e));
    });
    const sorted = ph.cells.slice().sort((a, b) => a.delay - b.delay);
    sorted.forEach(c => {
      maxD = Math.max(maxD, c.delay);
      const kk = k++;
      later(c.delay, () => {
        const x = c.i % game.W, y = (c.i / game.W) | 0;
        if (c.frostBefore > c.frostAfter) {
          visFrost[c.i] = c.frostAfter; const [px, py] = cellPx(x, y); burst(px, py, 'ice', 10); Sfx.crack();
          if (c.frostAfter > 0) crackIt(px, py, ph.chain >= 2); // the count waits for the second crack, so say that the first one worked
        }
        if (c.id < 0) return;
        const sp = sprites.get(c.id); if (!sp) return;
        sprites.delete(c.id);
        escape(sp, ph.chain, kk);
      });
    });
    const gain = ph.gain, freed = ph.cells.filter(c => c.id > 0);
    // how loud was that? The chef hears it.
    if (kitchen()) window.Scenes.noise(freed.length * 0.018 + ph.effects.length * 0.26 + ph.chain * 0.1 + ph.made.length * 0.07);
    buzz(ph.effects.length ? 28 : 10);
    later(0, () => {
      if (!freed.length) return;
      let sx = 0, sy = 0; freed.forEach(c => { sx += c.i % game.W; sy += (c.i / game.W) | 0; }); sx /= freed.length; sy /= freed.length;
      const [px, py] = cellPx(sx, sy);
      effects.push({ kind: 'ring', px, py, r: 1.2 + freed.length * 0.16 + ph.chain * 0.3, t0: clock });
      Sfx.thump(Math.min(1, 0.3 + freed.length * 0.06 + ph.chain * 0.12));
      if (!reduced) shake = Math.max(shake, Math.min(0.5, 0.05 * ph.chain + 0.012 * freed.length));
      // everyone nearby is bumped outwards
      sprites.forEach(q => { const dx = q.x - sx, dy = q.y - sy, d = Math.hypot(dx, dy) || 1; if (d < 3.4) { const k = (3.4 - d) * (1.1 + ph.chain * 0.35); q.vox += (dx / d) * k; q.voy += (dy / d) * k; } });
      if (ph.chain >= 2) popups = popups.filter(p => !p.cheer);
      if (ph.chain >= 2) popups.push({ x: bx0 + bw / 2, y: by0 + bh * 0.3, text: CHEERS[Math.min(CHEERS.length - 1, ph.chain - 2)], life: 0, cheer: true, big: true }); // one cheer at a time
    });
    later(0.05, () => {
      const cells = ph.cells.filter(c => c.id > 0);
      if (!cells.length) return;
      let sx = 0, sy = 0; cells.forEach(c => { sx += c.i % game.W; sy += (c.i / game.W) | 0; });
      const [px, py] = cellPx(sx / cells.length, sy / cells.length);
      const y = ph.chain >= 2 ? Math.max(py, by0 + bh * 0.3 + cs * 1.5) : py; // clear of the cheer
      popups = popups.filter(p => p.cheer || p.banner || p.slow || Math.hypot(p.x - px, p.y - y) > cs * 1.6);
      popups.push({ x: px, y, text: '+' + gain, life: 0, big: ph.chain > 0 || gain > 500 });
      const from = shownScore, to = game.score, t0 = clock;
      scoreTween = { from, to, t0 };
    });
    if (ph.twitch) later(0.05, () => giggle(0.6)); // a cascade only makes his fingers twitch
    // neighbours flinch
    later(0.02, () => sprites.forEach(s => { if (Math.random() < 0.5) s.shock = Math.max(s.shock, 0.35 + Math.random() * 0.2); }));
    return wait(maxD + 0.2);
  }
  let crackT = -9;
  function crackIt(px, py, quiet) { // quiet: a cheer is up
    const e = goalEls.find(e => e.gl.kind === 'frost'); if (e) { e.el.classList.add('bump'); setTimeout(() => e.el.classList.remove('bump'), 240); }
    if (quiet || clock - crackT < 0.6) return; crackT = clock; popups.push({ x: px, y: py, text: 'Cracked!', life: 0, slow: true });
  }
  let scoreTween = null;
  const CHEERS = ['Nice!', 'Lovely!', 'Go, go, go!', 'Great escape!'];
  const buzz = ms => { try { if (save.sfx && !demo && navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
  function escape(sp, chain, k) {
    const [px, py] = cellPx(sp.x, sp.y);
    const target = sp.t >= 0 ? goalTarget(sp.t) : null;
    if (target) pendingGoal[sp.t]++;
    const side = sp.x < game.W / 2 ? -1 : 1;
    Produce.flare(px, py, cs * 1.3);
    escapers.push({ t: sp.t, s: sp.s, x: px, y: py, x0: px, y0: py, life: 0, seed: sp.seed, target, side, own: reduced ? null : Cast.escape(sp.t), move: moveN, done: false, trail: 0, pace: 0.9 + Math.random() * 0.2 });
    burst(px, py, 'spark', 5); burst(px, py, 'drop', 5, TYPE_COL[sp.t] || '#8a5a34');
    if (Math.random() < 0.35) particles.push({ kind: 'heart', x: px, y: py - cs * 0.3, vx: (Math.random() - 0.5) * cs, vy: -cs * 1.6, life: 0, max: 0.9, rot: 0, vr: 0, size: cs * 0.16 });
    Sfx.pop(chain, k); if (k % 4 === 0) say(sp.t, 'yay');
  }
  function startEffect(e) {
    const [x, y] = [e.i % game.W, (e.i / game.W) | 0];
    const [px, py] = cellPx(x, y);
    if (e.kind === 'row' || e.kind === 'col') { effects.push({ kind: e.kind, x, y, t0: clock }); Sfx.roll(); if (!reduced) shake = Math.max(shake, 0.25); }
    else if (e.kind === 'cross') { effects.push({ kind: 'row', x, y, t0: clock }, { kind: 'col', x, y, t0: clock }); Sfx.roll(); if (!reduced) shake = 0.4; }
    else if (e.kind === 'bigcross') { [-1, 0, 1].forEach(d => effects.push({ kind: 'row', x, y: y + d, t0: clock }, { kind: 'col', x: x + d, y, t0: clock })); Sfx.roll(); Sfx.puff(); if (!reduced) shake = 0.6; }
    else if (e.kind === 'puff') { effects.push({ kind: 'puff', px, py, r: e.r || 1, t0: clock }); burst(px, py, 'wasabi', 22 * (e.r || 1)); Sfx.puff(); if (!reduced) shake = Math.max(shake, 0.35 * (e.r || 1)); }
    else if (e.kind === 'fish' || e.kind === 'fishall') {
      const tg = (e.targets || []).map(i => cellPx(i % game.W, (i / game.W) | 0));
      if (e.kind === 'fishall') { for (let i = 0; i < game.c.length; i++) if (game.active[i]) tg.push(cellPx(i % game.W, (i / game.W) | 0)); }
      effects.push({ kind: 'fish', px, py, tg, t0: clock }); Sfx.fish(); burst(px, py, 'spark', 20);
    }
  }
  function animFall(ph) {
    ph.moves.forEach(m => { const sp = sprites.get(m.id); if (sp) { sp.ty = m.ty; sp.falling = true; sp.vy = 0; sp.delay = 0; } });
    const colCount = {};
    ph.spawns.forEach(s => {
      const sp = makeSprite({ id: s.id, t: s.t, s: s.s }, s.x, s.fy);
      sp.ty = s.ty; sp.falling = true; sp.vy = 0;
      colCount[s.x] = (colCount[s.x] || 0) + 1;
    });
    return new Promise(res => {
      const t0 = clock;
      const check = () => { let moving = false; sprites.forEach(s => { if (s.falling) moving = true; }); if (!moving || clock - t0 > 3) res(); else later(0.03, check); };
      later(0.05, check);
    }).then(() => wait(0.04));
  }
  // He has been tickled: a giggle, then the hand lifts and flops one step away from the match.
  const giggle = (k = 1) => { if (!paw) return; paw.wig = Math.max(paw.wig, k); };
  async function animHand(ph) {
    if (!paw) return;
    const side = ph.to.x - ph.from.x, under = () => [...sprites.values()].filter(s => onHand(s));
    giggle(1.4); Sfx.tickle(ph.gone ? 3 : 1);
    if (kitchen()) window.Scenes.noise(0.03);
    if (ph.gone || ph.left + ph.right + ph.tips > 2) { const [px, py] = cellPx(paw.x + (HAND_W - 1) / 2, paw.reach - 0.3); popups.push({ x: px, y: py, text: ph.gone ? 'hee hee!' : 'hee hee', life: 0 }); }
    await wait(0.26);
    const before = under();
    Sfx.slide();
    paw.mv = { fx: paw.x, fr: paw.reach, tx: ph.to.x, tr: ph.gone ? -1.4 : ph.to.reach, t0: clock, d: ph.gone ? 0.62 : 0.34, side };
    if (side) sprites.forEach(s => { if (!onHand(s) && s.y < ph.to.reach && s.x >= ph.to.x && s.x < ph.to.x + HAND_W) s.shock = 0.5; }); // here it comes
    await wait(paw.mv.d);
    if (ph.gone) { paw = null; if (kitchen()) window.Scenes.relive({ armAway: false }); }
    else {
      Object.assign(paw, { x: ph.to.x, reach: ph.to.reach, mv: null, lift: 0, sqv: side ? -3.4 : -1.6 });
      if (side) { Sfx.flop(); buzz(16); if (!reduced) shake = Math.max(shake, 0.16); sprites.forEach(q => { const dx = q.x - paw.x - 0.5, dy = Math.max(0, q.y - paw.reach + 1), d = Math.hypot(dx, dy); if (d < 2.6 && !onHand(q)) { q.vox += Math.sign(dx) * (2.6 - d) * 1.5; q.voy -= (2.6 - d) * 1.6; } }); }
    }
    // everyone he let go of can breathe again
    before.forEach(s => { if (!onHand(s)) later(Math.random() * 0.18, () => { s.relief = 1.1; s.sqv = -2.4; const [px, py] = cellPx(s.x, s.y); if (Math.random() < (ph.gone ? 0.8 : 0.4)) particles.push({ kind: 'heart', x: px, y: py - cs * 0.3, vx: (Math.random() - 0.5) * cs, vy: -cs * 1.4, life: 0, max: 0.9, rot: 0, vr: 0, size: cs * 0.14 }); }); });
    if (ph.melted.length) { Sfx.melt(); const [px, py] = cellPx(ph.to.x + (HAND_W - 1) / 2, ph.to.reach - 0.3); popups.push({ x: px, y: py, text: 'Melted!', life: 0, slow: true }); }
    ph.melted.forEach(m => { visFrost[m.i] = m.frostAfter; const [px, py] = cellPx(m.i % game.W, (m.i / game.W) | 0); burst(px, py, 'ice', 4); for (let k = 0; k < (reduced ? 1 : 3); k++) particles.push({ kind: 'steam', x: px + (Math.random() - 0.5) * cs * 0.8, y: py, vx: (Math.random() - 0.5) * cs * 0.4, vy: -cs * (0.6 + Math.random() * 0.7), life: -Math.random() * 0.2, max: 1, rot: 0, vr: 0, size: cs * (0.14 + Math.random() * 0.1) }); });
    return wait(ph.gone ? 0.3 : ph.melted.length ? 0.24 : 0.14);
  }
  const onHand = s => !!paw && s.y > -0.5 && s.y < paw.reach - 0.5 && s.x > paw.x - 0.5 && s.x < paw.x + HAND_W - 0.5;
  function animShuffle(ph) {
    sprites.forEach(s => { s.shock = 0.9; });
    popups.push({ x: bx0 + bw / 2, y: by0 + bh * 0.4, text: 'All change!', life: 0, cheer: true });
    ph.moves.forEach(m => { const sp = sprites.get(m.id); if (sp) { sp.sw = { fx: sp.x, fy: sp.y, tx: m.x, ty: m.ty, t0: clock, d: 0.6, arc: true }; } });
    return wait(0.62).then(() => { ph.moves.forEach(m => { const sp = sprites.get(m.id); if (sp) { sp.x = m.x; sp.y = sp.ty = m.ty; sp.sw = null; sp.t = m.t; } }); });
  }

  async function afterSettle() {
    if (!game || demo || mode !== 'play') return;
    if (game.won()) return winFlow();
    if (game.movesLeft <= 0) return loseFlow();
    lastAct = clock; // time to look starts when the board is still
    if (watching) { met = []; return botTurn(); }
    if (game.movesUsed) { lent = false; keepBoard(); }
    // the first time they make one of the specials, say what it does
    const now = game, fresh = met.find(m => game.c.some(p => p && p.id === m.id && p.s === m.s) && !(save.met || {})[m.s === SP.COL ? SP.ROW : m.s]); met = [];
    if (fresh) { queued = null; save.met = { ...save.met, [fresh.s === SP.COL ? SP.ROW : fresh.s]: 1 }; persist(); await specialsCard([fresh]); lastAct = clock; if (game !== now) return; }
    coach();
    if (queued) { // a swap they made while the last one was still settling
      const [p, q] = queued, at = id => game.c.findIndex(x => x && x.id === id), a = at(p), b = at(q); queued = null;
      if (a >= 0 && b >= 0 && game.findMoves().some(m => (m[0] === a && m[1] === b) || (m[0] === b && m[1] === a))) playMove(a, b);
    }
  }
  async function winFlow() {
    busy = ending = true;
    const leftAtWin = game.movesLeft, stars = starsNow(0);
    if (!lent) dropBoard(); coach();
    const day = levelIdx === DAY, had = day ? 3 : save.stars[levelIdx] || 0; let bed = -1;
    if (day) { if (!watching) save.today = game.level.day; }
    else { save.stars[levelIdx] = Math.max(had, stars); bed = Beds.free(save, levelIdx, LEVELS[levelIdx], game.collected); }
    persist();
    for (let k = 0; k < 12 && escapers.some(e => e.target && !e.done); k++) await wait(0.1); // the last one reaches the counter first
    Sfx.win(); Music.sting('win');
    if (!watching) $('#skip').hidden = false; // hurries the finale along
    popups.push({ x: bx0 + bw / 2, y: by0 + bh / 2, text: 'All free!', life: 0, big: true, banner: true });
    await wait(1.0);
    // bonus: moves left wake rollers, and any specials nobody used go off too
    finaleT = performance.now(); const woken = game.finale(5);
    if (woken) {
      if (woken.length) popups.push({ x: bx0 + bw / 2, y: by0 + bh * 0.3, text: `${leftAtWin} move${leftAtWin === 1 ? '' : 's'} left!`, life: 0, cheer: true });
      woken.forEach((i, k) => later(k * 0.1, () => { const p = game.c[i], sp = p && sprites.get(p.id); if (sp) { sp.s = p.s; sp.flash = 1; sp.pop = 1; Sfx.make(); } }));
      updateHud();
      await wait(0.6);
      await resolve();
      if (game.finale(0)) await resolve(); // the ones made on the way
    }
    if (game.movesLeft > 0) { const extra = game.movesLeft * 300; game.score += extra; popups.push({ x: bx0 + bw / 2, y: by0 + bh / 2, text: '+' + extra, life: 0, big: true }); scoreTween = { from: shownScore, to: game.score, t0: clock }; }
    fast = 1; finaleT = 0; game.movesLeft = 0; updateHud();
    await wait(0.4);
    hurry = false; $('#skip').hidden = true;
    const lv = game.level;
    if (day) return dayDone();
    if (stars > had || watching) setTimeout(() => window.Garden && Garden.prepare(Beds.list(save, LEVELS)), 700);
    const wrap = document.createElement('div'); wrap.style.display = 'grid'; wrap.style.gap = '10px';
    const next = !game.helped && Game.starMarks(lv).find(n => n > leftAtWin), best = save.stars[levelIdx] > stars ? ` · your best is ${'★'.repeat(save.stars[levelIdx])}` : '';
    const why = `${game.helped ? 'With a little help' : `${leftAtWin} move${leftAtWin === 1 ? '' : 's'} left over`}${next ? `, ${next} earns ${'★'.repeat(stars + 1)}` : ''}${best}`;
    wrap.innerHTML = `<p class="cardTitle">Escaped!</p><div class="stars">${[1, 2, 3].map(k => `<i class="${k <= stars ? 'on' : ''}"></i>`).join('')}</div>${watching ? '' : `<p class="say">${why}</p>`}<p class="note">${game.score.toLocaleString()} points</p>`;
    const last = levelIdx === LEVELS.length - 1;
    const v = await card(wrap, [{ label: last ? 'Finish' : 'Next', v: 'next' }, { label: 'Replay', v: 'again', cls: 'small' }, { label: 'Menu', v: 'menu', cls: 'small' }], { auto: watching ? 2400 : 0 });
    await toGarden(g => (stars > had ? g.arrive(Beds.list(save, LEVELS), bed, had, watching) : watching && levelIdx % 2 ? g.show(Beds.list(save, LEVELS)) : null));
    busy = false;
    if (v === 'again') return enterLevel(levelIdx);
    if (v === 'menu') return toTitle();
    if (lv.end && kitchen()) await runScene('ending', { toTitle: true });
    if ((lv.end || last) && watching) return enterLevel(0); // round again
    if (lv.end || last) return toTitle(true);
    return enterLevel(levelIdx + 1);
  }
  // today's board is clear: a goodbye from everyone who got away, and that's all there is to it
  async function dayDone() {
    const wrap = document.createElement('div'); wrap.style.display = 'grid'; wrap.style.gap = '10px';
    wrap.innerHTML = `<p class="cardTitle">Escaped!</p><div class="cardGoals bye"></div>${watching ? '' : '<p class="say">That\u2019s today\u2019s board clear. There\u2019s a new one tomorrow.</p>'}`;
    game.types.forEach(t => wrap.querySelector('.bye').append(icon(t, 'happy', 128)));
    const v = await card(wrap, [{ label: 'Done', v: 'menu' }, { label: 'Play it again', v: 'again', cls: 'small' }], { auto: watching ? 2400 : 0 });
    busy = false;
    return v === 'again' ? enterLevel(DAY) : toTitle();
  }
  // go() opens the garden and is done when it closes
  async function toGarden(go) {
    if (!window.Garden) return;
    const shown = go(window.Garden); if (!shown) return;
    mode = 'garden'; showPill(); $('#hud').classList.add('hide'); $('#score').classList.add('hide'); $('#skip').hidden = watching; await shown; $('#skip').hidden = true;
  }
  async function visitGarden() {
    if (!window.Garden || mode !== 'title') return;
    await kitchenLoaded(12000);
    if (mode !== 'title') return;
    titleLive = false; mode = 'garden'; Music.play('sleep'); setTimeout(hideScreens, 340);
    await Garden.visit(Beds.list(save, LEVELS)); toTitle();
  }
  async function loseFlow() {
    busy = ending = true;
    Sfx.lose(); Music.sting('lose'); if (kitchen()) window.Scenes.wakeUp(true);
    sprites.forEach(s => (s.shock = 1.2));
    await wait(1.3);
    const wrap = document.createElement('div'); wrap.style.display = 'grid'; wrap.style.gap = '8px';
    wrap.append(chefFace());
    const t = document.createElement('p'); t.className = 'cardTitle'; t.textContent = 'Chef\u2019s back!'; wrap.append(t);
    if (!watching) keepBoard(); else if (!lent) dropBoard();
    if (!watching) { // how close was that?
      const p = document.createElement('p'); p.className = 'say'; p.textContent = 'Out of moves. Still to go:'; wrap.append(p);
      const g = document.createElement('div'); g.className = 'cardGoals left';
      game.goalList().filter(gl => gl.have < gl.need).forEach(gl => { const d = document.createElement('div'), s = document.createElement('span'), n = gl.need - gl.have; d.append(goalIcon(gl, 'scared', 96)); s.textContent = gl.kind === 'score' ? shortNum(n) + ' points' : n; d.append(s); g.append(d); });
      wrap.append(g);
    }
    const v = await card(wrap, [{ label: 'Keep going <small>+5 moves</small>', v: 'more' }, { label: 'Start again', v: 'again', cls: 'small' }, { label: 'Menu', v: 'menu', cls: 'small' }], { auto: watching ? 1600 : 0 });
    busy = ending = false; if (kitchen()) window.Scenes.settle();
    if (v === 'more') {
      game.movesLeft += 5; game.helped = true; updateHud(); if (!watching) keepBoard(); mode = 'play';
      busy = true; await resolve(); busy = false; // shuffles if the last move left nothing to line up
      lastAct = clock; afterSettle(); return;
    }
    if (v === 'again') return enterLevel(levelIdx);
    return toTitle();
  }

  // ---------- watch me play ----------
  let botTurns = 0;
  async function botTurn() {
    if (!watching || busy || mode !== 'play' || !game) return;
    const turn = ++botTurns;
    await wait(0.6);
    if (turn !== botTurns || !watching || busy || mode !== 'play' || !game.settled()) return;
    if (game.won() || game.movesLeft <= 0) return;
    const m = game.clone(moveN).bestMove(); if (!m) return; // thinking on a copy leaves the queue of newcomers as it was
    const [ax, ay] = cellPx(m[0] % game.W, (m[0] / game.W) | 0), [bx2, by2] = cellPx(m[1] % game.W, (m[1] / game.W) | 0);
    botHand = { x0: ax, y0: ay, x1: bx2, y1: by2, t0: clock };
    const sa = sprites.get(game.c[m[0]].id); if (sa) sa.shock = 0.5;
    await wait(0.55);
    botHand = null;
    if (turn !== botTurns || !watching || mode !== 'play') return;
    await playMove(m[0], m[1]);
  }
  // While watching, and after taking over in the same level, the label under the board is the switch.
  function showPill() { $('#watchPill').hidden = demo || !(watching || (pillRoom && mode === 'play')); $('#watchPill span').textContent = watching ? 'Watching · tap to play' : 'Watch again'; }
  function setWatching(on) {
    watching = on;
    showPill();
    if ((window.Scenes && window.Scenes.active) || mode === 'garden' || (ending && mode === 'play' && game.won())) $('#skip').hidden = on;
    if (on) { pillRoom = 50; coach(); if (game && !demo) refit(); botTurn(); } // turning it off leaves the board where it is, under their finger
  }
  $('#skip').addEventListener('click', () => { $('#skip').hidden = true; if (mode === 'garden') Garden.skip(); else if (window.Scenes && window.Scenes.active) window.Scenes.skip(); else if (ending) hurry = true; });
  $('#watchPill').addEventListener('click', e => { Sfx.wake(); e.currentTarget.blur(); /* or Space would press it again */ setWatching(!watching); });
  $('#three').addEventListener('pointerdown', () => { if (watching && (mode === 'scene' || mode === 'garden')) setWatching(false); });

  // ---------- input ----------
  let down = null; // the finger (or mouse) holding a piece
  function cellAt(px, py) {
    const x = Math.floor((px - bx) / cs), y = Math.floor((py - by) / cs);
    if (!game || !game.inside(x, y)) return -1;
    return y * game.W + x;
  }
  // veg under the hand can't be picked up: he mumbles, and they beg you to be quiet
  function stuck(i) {
    if (!game.covered(i)) return false;
    sel = -1; down = null; giggle(0.5); Sfx.mumble(); const s = sprites.get(game.c[i].id); if (s) { s.shock = 0.6; s.sqv = -1.5; } return true;
  }
  cv.addEventListener('pointerdown', e => {
    Sfx.wake();
    if (mode !== 'play' || e.button > 0) return;
    if (ending) { hurry = game.won(); return; }
    if (down && down.id !== e.pointerId) return; // a second finger leaves the first one's piece alone
    down = null;
    if (watching) { setWatching(false); return; }
    cursor.on = false;
    const i = cellAt(e.clientX, e.clientY);
    lastAct = clock;
    if (i < 0) { sel = -1; poke(e.clientX, e.clientY); return; }
    if (busy) { // still settling: remember who they grabbed, by name, since everyone is moving
      const s = spriteAt(e.clientX, e.clientY); sel = -1; if (s) down = { who: s, x: e.clientX, y: e.clientY, id: e.pointerId }; return;
    }
    down = { i, x: e.clientX, y: e.clientY, id: e.pointerId };
    if (stuck(i)) return;
    if (sel >= 0 && sel !== i && isNeighbour(sel, i)) { const a = sel; sel = -1; down = null; playMove(a, i); return; }
    if (sel === i) { down.off = true; return; } // a second tap lets go, but a slide still swaps
    sel = i; Sfx.select();
    const sp = sprites.get(game.c[i].id); if (sp) { sp.shock = 0.5; sp.pop = 0.3; say(sp.t, 'eep'); }
  });
  cv.addEventListener('pointermove', e => {
    if (!down || e.pointerId !== down.id || mode !== 'play') return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.hypot(dx, dy) < cs * 0.35) return;
    if (down.who) {
      const s = down.who, side = Math.abs(dx) > Math.abs(dy); down = null;
      const q = [...sprites.values()].find(o => Math.round(o.ty) === Math.round(s.ty) + (side ? 0 : Math.sign(dy)) && Math.round(o.x) === Math.round(s.x) + (side ? Math.sign(dx) : 0));
      if (!q || ending) return;
      queued = [s.id, q.id]; s.pop = q.pop = 0.5; Sfx.select(); if (!busy) afterSettle(); return;
    }
    if (busy) return;
    const x = down.i % game.W, y = (down.i / game.W) | 0;
    const [nx, ny] = Math.abs(dx) > Math.abs(dy) ? [x + Math.sign(dx), y] : [x, y + Math.sign(dy)];
    const a = down.i; down = null;
    if (game.inside(nx, ny)) { sel = -1; playMove(a, ny * game.W + nx); }
  });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (!down || down.id !== e.pointerId) return; if (down.off) sel = -1; down = null; }));
  function spriteAt(px, py) { let best = null, bd = 0.75; sprites.forEach(s => { const [x, y] = cellPx(s.x, s.y), d = Math.hypot(px - x, py - y) / cs; if (d < bd) { bd = d; best = s; } }); return best; }
  // the chef grumbles when he's poked, and the knife glints
  function poke(x, y) {
    if (Math.abs(x - (bx0 + bw - pad - cs * 2)) < cs * 2 && Math.abs(y - by0) < cs * 0.5) { knifeT = 0; return; }
    if (!kitchen() || !window.Scenes.isLive) return;
    const v = liveView().view; if (x > v.x + v.w * 0.12 && x < v.x + v.w * 0.92 && y > v.y + v.h * 0.4 && y < v.y + v.h) window.Scenes.poke();
  }
  const isNeighbour = (a, b) => Math.abs((a % game.W) - (b % game.W)) + Math.abs(((a / game.W) | 0) - ((b / game.W) | 0)) === 1;

  addEventListener('keydown', e => {
    Sfx.wake();
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave the browser its shortcuts
    const k = e.key.toLowerCase();
    if (k === 'escape' && !$('#card').hidden) { const b = document.querySelectorAll('#card button'); if (b.length === 1 && !e.repeat) b[0].click(); return; } // a card in front: Esc only answers a plain one
    if (k === 'escape' && !e.repeat) { // Esc also steps back out of a menu
      const back = document.querySelector('.screen:not([hidden]) [data-back], #pause:not([hidden]) #resumeBtn');
      if (back) { back.click(); return; }
    }
    const open = [...document.querySelectorAll('.screen:not([hidden])')].pop(); // the front menu or card: arrows walk between its buttons
    const way = { arrowup: [0, -1], arrowdown: [0, 1], arrowleft: [-1, 0], arrowright: [1, 0], i: [0, -1], k: [0, 1], j: [-1, 0], l: [1, 0] }[k];
    if (open && way) { e.preventDefault(); walk(open, way); return; }
    if ((k === ' ' || k === 'enter') && e.target.closest && e.target.closest('button, a, input')) return;
    if (mode === 'scene') {
      if (k === ' ' || k === 'enter' || k === 'escape') { e.preventDefault(); $('#skip').hidden = true; if (window.Scenes) window.Scenes.skip(); }
      return; // I J K L turn the camera inside the scene
    }
    if (mode !== 'play' || !game || demo) return;
    if (k === 'escape' || k === 'p') { openPause(); return; }
    if (k === 'w') { setWatching(!watching); return; }
    const dir = { arrowup: [0, -1], i: [0, -1], arrowdown: [0, 1], k: [0, 1], arrowleft: [-1, 0], j: [-1, 0], arrowright: [1, 0], l: [1, 0] }[k];
    if (watching && (dir || k === ' ' || k === 'enter')) { e.preventDefault(); setWatching(false); cursor.on = true; return; }
    lastAct = clock; if (dir) keyTip();
    if (dir) {
      e.preventDefault();
      if (!cursor.on) { cursor.on = true; if (sel >= 0) { cursor.x = sel % game.W; cursor.y = (sel / game.W) | 0; } return; }
      if (sel >= 0) {
        const x = sel % game.W, y = (sel / game.W) | 0, nx = x + dir[0], ny = y + dir[1];
        if (game.inside(nx, ny)) { const a = sel; sel = -1; cursor.x = nx; cursor.y = ny; playMove(a, ny * game.W + nx); }
        return;
      }
      let nx = cursor.x, ny = cursor.y;
      for (let s = 0; s < 8; s++) { nx += dir[0]; ny += dir[1]; if (nx < 0 || ny < 0 || nx >= game.W || ny >= game.H) { nx = cursor.x; ny = cursor.y; break; } if (game.inside(nx, ny)) break; }
      cursor.x = nx; cursor.y = ny;
    } else if (k === ' ' || k === 'enter') {
      e.preventDefault();
      if (!cursor.on) { cursor.on = true; return; }
      const i = cursor.y * game.W + cursor.x;
      if (!game.inside(cursor.x, cursor.y) || busy || stuck(i)) return;
      if (sel === i) sel = -1; else { sel = i; Sfx.select(); const sp = sprites.get(game.c[i].id); if (sp) { sp.shock = 0.5; sp.pop = 0.3; say(sp.t, 'eep'); } }
    } else if (k === 'h') { showHint(); }
  });
  function walk(box, [dx, dy]) {
    const all = [...box.querySelectorAll('button, a[href], input, summary')].filter(b => b.getClientRects().length);
    const here = all.includes(document.activeElement) ? document.activeElement : null; let best = here ? null : all[0], bd = 1e9;
    if (here) { 
      const p = here.getBoundingClientRect(), gap = (a0, a1, b0, b1) => Math.max(0, b0 - a1, a0 - b1);
      all.forEach(b => {
        const q = b.getBoundingClientRect(), along = (q.left + q.width / 2 - p.left - p.width / 2) * dx + (q.top + q.height / 2 - p.top - p.height / 2) * dy;
        const d = along + 20 * (dx ? gap(p.top, p.bottom, q.top, q.bottom) : gap(p.left, p.right, q.left, q.right)); // straight ahead beats nearby
        if (b !== here && along > 4 && d < bd) { bd = d; best = b; }
      });
     }
    if (best) best.focus({ focusVisible: true });
  }
  function showHint() { if (busy || !game.settled()) return; const m = game.hintMove(); if (m) { hintCells = m; hintT = clock; } }
  let hintT = 0;

  // ---------- menus ----------
  function openPause() { if (mode !== 'play' || demo || ending) return; down = null; mode = 'pause'; $('#pWatchName').textContent = watching ? 'Stop watching' : 'Watch it play'; $('#restartBtn').textContent = 'Restart level'; showScreen('pause'); }
  $('#menuBtn').onclick = () => { Sfx.wake(); openPause(); };
  $('#pWatchBtn').onclick = () => { setWatching(!watching); $('#resumeBtn').click(); };
  $('#pSetBtn').onclick = () => openSettings();
  $('#helpBtn').onclick = () => specialsCard();
  $('#resumeBtn').onclick = () => { hideScreens(); mode = 'play'; lastAct = clock; if (!busy) afterSettle(); }; // the last move may have finished meanwhile
  $('#restartBtn').onclick = e => { // one stray tap shouldn't lose a board
    if (game.movesUsed && e.target.textContent === 'Restart level') { e.target.textContent = 'Tap again to restart'; return; }
    hideScreens(); enterLevel(levelIdx);
  };
  $('#pLevelsBtn').onclick = () => { openLevels(); };
  $('#pTitleBtn').onclick = () => toTitle();
  $('#playBtn').onclick = () => { Sfx.wake(); demo = false; setWatching(false); const kept = keptBoard(); if (kept) enterLevel(kept.i, kept.g); else enterLevel(firstUnfinished()); };
  $('#watchBtn').onclick = () => { Sfx.wake(); demo = false; watching = true; $('#watchPill').hidden = false; enterLevel(save.last || 0); };
  $('#todayBtn').onclick = () => { Sfx.wake(); demo = false; setWatching(false); today = Daily.on(new Date()); enterLevel(DAY, boardOf(DAY)); };
  function nameToday() { // the date, and a tick once it's clear
    const now = new Date(), done = save.today === Daily.key(now), date = now.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
    $('#todayBtn small').textContent = done ? date + ' \u2713' : date; $('#todayBtn').setAttribute('aria-label', `Today\u2019s board, ${date}${done ? ', cleared' : ''}`);
  }
  $('#levelsBtn').onclick = () => { Sfx.wake(); openLevels(); };
  $('#gardenBtn').onclick = () => { Sfx.wake(); visitGarden(); };
  $('#setBtn').onclick = () => { Sfx.wake(); openSettings(); };
  document.querySelectorAll('[data-back]').forEach(b => (b.onclick = () => (game && mode === 'pause' ? showScreen('pause') : toTitle())));
  function firstUnfinished() { for (let i = 0; i < LEVELS.length; i++) if (!save.stars[i]) return i; return Math.max(0, save.stars.findIndex(n => n < 3)); } // all done: back to the first without three stars
  function openLevels() {
    const g = $('#levelGrid'); g.innerHTML = '';
    $('#starTotal').textContent = `★ ${save.stars.reduce((a, b) => a + (b || 0), 0)} of ${LEVELS.length * 3}`;
    const per = Math.ceil(LEVELS.length / CHAPTERS.length), next = firstUnfinished();
    LEVELS.forEach((lv, i) => {
      if (i % per === 0) { const h = document.createElement('h3'); const got = LEVELS.slice(i, i + per).reduce((n, _, k) => n + (save.stars[i + k] || 0), 0); h.innerHTML = `${CHAPTERS[i / per]} <small>★ ${got} of ${per * 3}</small>`; g.append(h); }
      const b = document.createElement('button'); b.className = 'lvl' + (i === next ? ' next' : '');
      const st = save.stars[i] || 0;
      b.innerHTML = `${i + 1}<small><b>${'★'.repeat(st)}</b>${'★'.repeat(3 - st)}</small>`;
      const goals = document.createElement('span'); goals.className = 'goals'; // a small picture for each goal
      Object.keys(lv.goal.collect || {}).forEach(t => goals.append(icon(+t, 'scared', 52)));
      if (lv.goal.frost) { const c = frostIcon(52); c.className = 'ice'; goals.append(c); }
      if (lv.goal.hand) goals.append(handIcon(52));
      if (lv.goal.score) goals.append(starIcon(52));
      b.append(goals);
      const kept = boardOf(i); if (kept) { b.classList.add('going'); b.title = 'Half way'; }
      b.setAttribute('aria-label', `Level ${i + 1}, ${lv.name}, ${st} of 3 stars${kept ? ', half way' : ''}`);
      b.onclick = () => { leaveBoard(); demo = false; setWatching(false); enterLevel(i, boardOf(i)); };
      g.append(b);
    });
    mode = mode === 'pause' ? 'pause' : 'title';
    showScreen('levels');
    g.querySelector('.next').scrollIntoView({ block: 'center' });
  }
  function openSettings() {
    $('#liveOn').checked = save.live; $('#sfxOn').checked = save.sfx; $('#musOn').checked = save.mus;
    const box = $('#musicSlots'); box.innerHTML = '';
    Object.keys(MUSIC_NAMES).forEach(k => {
      const row = document.createElement('div'); row.className = 'slot';
      const name = document.createElement('span'), file = document.createElement('em'); file.textContent = Music.picked[k] || MUSIC_FILES[k]; name.append(MUSIC_NAMES[k] + ' ', file);
      const lab = document.createElement('label'); lab.textContent = 'Choose';
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'audio/*';
      inp.onchange = () => { if (inp.files[0]) { Music.setFile(k, inp.files[0]); file.textContent = inp.files[0].name; } };
      lab.append(inp); row.append(name, lab); box.append(row);
    });
    showScreen('settings');
  }
  $('#sfxOn').onchange = e => { save.sfx = e.target.checked; persist(); };
  $('#liveOn').onchange = e => { save.live = e.target.checked; persist(); if (window.Scenes && !titleLive) window.Scenes.relive({ still: !save.live }); };
  $('#musOn').onchange = e => { save.mus = e.target.checked; persist(); Music.again(); };

  function toTitle(fromEnding) {
    leaveBoard(); levelRun++; hush = false; titleLive = false; if (window.Scenes) window.Scenes.stopLive();
    hideScreens(); setWatching(false);
    demo = true; watching = true;
    startLevel((Math.random() * 6) | 0);
    showHud(false); layout();
    mode = 'play';
    $('#gardenBtn').hidden = !save.beds.length; nameToday();
    showScreen('title');
    mode = 'title';
    Music.play('menu');
    const kept = keptBoard(); $('#playBtn').innerHTML = kept ? `Continue <small>Level ${kept.i + 1}</small>` : 'Play';
    const tv = $('#titleVeg'); tv.innerHTML = '';
    [1, 3, 0, 5, 2].forEach(t => tv.append(icon(t, 'scared', 124)));
    titleKitchen();
    if (fromEnding) for (let k = 0; k < 40; k++) particles.push({ kind: 'heart', x: Math.random() * W, y: H + 20, vx: (Math.random() - 0.5) * 60, vy: -200 - Math.random() * 300, life: 0, max: 2.5, rot: 0, vr: 0, size: 10 + Math.random() * 8 });
  }
  // on the title, the camera drifts round the sleeping chef while the veg shiver on the board
  function titleKitchen() {
    if (!kitchen() || !game) return;
    titleLive = true; layout();
    const pieces = [...sprites.values()].map(s => ({ x: s.x, y: s.ty, t: Math.max(0, s.t), s: 0 }));
    window.Scenes.live({ ...liveView(), title: true, still: false, board: { W: game.W, H: game.H, cs, pad, rect: { x: bx0, y: by0, w: bw, h: bh }, board: surf.canvas, frost: [], active: game.active.slice(), pieces, pieceTex: (t, s, mood) => Art.pieceCanvas(t, s, mood, 256) } });
  }
  // until the kitchen has loaded, the title screen plays a slow demo behind itself
  function demoTick() {
    if (!demo || mode !== 'title' || busy || !game || $('#title').hidden) return;
    if (game.won() || game.movesLeft <= 0) { const i = (Math.random() * 8) | 0; startLevel(i); showHud(false); layout(); return; }
    if (!game.settled()) return;
    if (clock - lastAct < 1.6) return;
    lastAct = clock;
    const m = game.bestMove(); if (!m) return;
    mode = 'play'; playMove(m[0], m[1]); mode = 'title'; // it finishes on its own
  }

  // ---------- drawing ----------
  let last = performance.now(), finaleT = 0; // finaleT: when the bonus after a win began
  function frame(now) {
    const real = (now - last) / 1000; last = now;
    // the bonus after a win picks up speed as it goes, and a very long one ends by itself
    if (finaleT) { const s = (now - finaleT) / 1000; fast = clamp(1 + (s - 1.5) * 0.6, 1, 3); if (s > 7) hurry = true; }
    const dt = Math.min(0.05, real * fast); clock += dt;
    // timers
    for (const t of timers.slice()) { if (hurry || clock >= t.at) { timers.splice(timers.indexOf(t), 1); try { t.fn(); } catch (e) { console.error(e); } } }
    if (demo && !titleLive) demoTick();
    if (mode === 'play' && !busy && !watching && game && game.settled() && clock - lastAct > 8 && !hintCells) showHint();
    if (scoreTween) { const k = clamp((clock - scoreTween.t0) / 0.5, 0, 1); shownScore = Math.round(scoreTween.from + (scoreTween.to - scoreTween.from) * ease(k)); $('#scoreN').textContent = shownScore.toLocaleString(); if (k >= 1) scoreTween = null; }
    if ((window.Scenes && window.Scenes.active) || mode === 'garden') { requestAnimationFrame(frame); return; }
    if (titleLive) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawParticles(dt); requestAnimationFrame(frame); return; }
    draw(dt);
    requestAnimationFrame(frame);
  }
  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!game) { ctx.drawImage(bgCanvas, 0, 0, W, H); return; }
    shake = Math.max(0, shake - dt * 1.6);
    const sx = shake ? (Math.random() - 0.5) * shake * cs * 0.25 : 0, sy = shake ? (Math.random() - 0.5) * shake * cs * 0.25 : 0;
    const seeThrough = bgLive && window.Scenes.isLive;
    if (seeThrough) {
      ctx.clearRect(0, 0, W, H); ctx.drawImage(bgLive, sx, sy, W, H);
      cover = Math.max(0, cover - dt * 1.3); if (cover > 0) { ctx.globalAlpha = cover; ctx.drawImage(bgCanvas, sx, sy, W, H); ctx.globalAlpha = 1; }
    } else { ctx.fillStyle = '#3a2018'; if (sx || sy) ctx.fillRect(0, 0, W, H); ctx.drawImage(bgCanvas, sx, sy, W, H); }
    ctx.save(); ctx.translate(sx, sy);
    // frost
    for (let i = 0; i < visFrost.length; i++) if (visFrost[i] > 0) { const x = i % game.W, y = (i / game.W) | 0; Art.frost(ctx, bx + x * cs, by + y * cs, cs, visFrost[i], clock); }
    // hint glow
    if (hintCells) { // two squares ringed together, with an arrow for the swap
      const [p, q] = hintCells.map(i => cellPx(i % game.W, (i / game.W) | 0)), w = 0.5 + 0.5 * Math.sin((clock - hintT) * 5), g = cs * (0.03 - w * 0.05);
      const x = Math.min(p[0], q[0]) - cs / 2 + g, y = Math.min(p[1], q[1]) - cs / 2 + g, ww = Math.abs(p[0] - q[0]) + cs - g * 2, hh = Math.abs(p[1] - q[1]) + cs - g * 2;
      Art.rr(ctx, x, y, ww, hh, cs * 0.24); ctx.fillStyle = `rgba(255,255,235,${0.2 + w * 0.2})`; ctx.fill();
      ctx.lineWidth = cs * 0.17; ctx.strokeStyle = '#3b2418'; ctx.stroke(); ctx.lineWidth = cs * 0.08; ctx.strokeStyle = '#fff'; ctx.stroke();
      showSwap(hintCells, hintT);
    }
    if (coachMove) drawCoach();
    // selection
    if (sel >= 0) { const [px, py] = cellPx(sel % game.W, (sel / game.W) | 0); Art.rr(ctx, px - cs / 2 + 3, py - cs / 2 + 3, cs - 6, cs - 6, cs * 0.22); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill(); ctx.strokeStyle = '#3b2418'; ctx.lineWidth = 5; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -clock * 20; Art.rr(ctx, px - cs / 2 + 3, py - cs / 2 + 3, cs - 6, cs - 6, cs * 0.22); ctx.stroke(); ctx.setLineDash([]); }
    // knife
    knifeT -= dt;
    if (knifeT < 0) { knifeT = 5 + Math.random() * 6; knifeGlint = 0; if (!reduced && !hush && mode !== 'title') Cast.glint(sprites, () => clock, later, s => Math.hypot(game.W - 1.5 - s.x, s.y)); }
    if (knifeGlint >= 0) { knifeGlint += dt * 1.4; if (knifeGlint > 1) knifeGlint = -1; }
    const kx = bx0 + bw - pad - cs * 1.25, ky = by0 + pad * 0.36;
    ctx.save(); ctx.translate(kx, ky); ctx.rotate(-0.02);
    if (knifeGlint >= 0) Art.knife(ctx, cs * 3.3, knifeGlint); else { const kl = cs * 3.3; ctx.drawImage(knifeImg, -kl * 0.85, -kl * 0.2, knifeImg.width / dpr, knifeImg.height / dpr); }
    ctx.restore();
    // pieces
    Cast.nerves(sprites, clock, reduced || hush);
    ctx.save(); ctx.beginPath(); ctx.rect(bx0, by0 + pad * 0.6, bw, bh); ctx.clip();
    const lookAtKnife = knifeGlint >= 0;
    const order = [...sprites.values()].sort((a, b) => a.y - b.y);
    order.forEach(s => drawSprite(s, dt, lookAtKnife, kx - cs * 1.2, ky));
    ctx.restore();
    if (paw) { drawPaw(dt); drawLanding(); }
    // effects under escapers
    drawEffects(dt);
    // escapers
    for (let k = 0; k < escapers.length; k++) { const e = escapers[k]; if (drawEscaper(e, dt)) escapers.splice(k--, 1); }
    // cursor (keys)
    if (cursor.on && mode === 'play') { const [px, py] = cellPx(cursor.x, cursor.y); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 4; Art.rr(ctx, px - cs / 2 + 2, py - cs / 2 + 2, cs - 4, cs - 4, cs * 0.24); ctx.stroke(); }
    // bot hand, or the one that shows the first move
    if (botHand) drawHand(botHand); else if (coachHand) drawHand(coachHand);
    coachHand = null;
    ctx.restore();
    drawParticles(dt);
    Produce.shine(ctx, dt);
    drawPopups(dt);
  }
  // The sleeping hand: breathing slowly, sleeve running up past the edge of the board towards the chef.
  function drawPaw(dt) {
    const p = paw; let x = p.x, reach = p.reach;
    if (p.mv) {
      const k = clamp((clock - p.mv.t0) / p.mv.d, 0, 1), e = easeIO(k);
      x = p.mv.fx + (p.mv.tx - p.mv.fx) * e; reach = p.mv.fr + (p.mv.tr - p.mv.fr) * e;
      p.lift = Math.sin(k * Math.PI) * (p.mv.side ? 1 : 0.35); p.curl = Math.sin(k * Math.PI) * (p.mv.side ? 0.45 : 1);
    } else p.curl = 0;
    p.sqv += (-p.sq * 240 - p.sqv * 13) * dt; p.sq += p.sqv * dt;
    p.wig = Math.max(0, p.wig - dt * 1.9); p.ph = (p.ph + dt * 2.6) % 1;
    // now and then a finger twitches in his sleep, and a little z floats off
    p.z -= dt;
    if (p.z < 0 && mode === 'play' && !p.mv) { p.z = 5 + Math.random() * 4; if (!reduced) { p.wig = Math.max(p.wig, 0.34); [0, 0.5].forEach((d, j) => later(d, () => paw && particles.push({ kind: 'zed', x: bx + (paw.x + 1.7) * cs, y: by + Math.max(0.4, paw.reach - 1.9) * cs, vx: cs * 0.25, vy: -cs * 0.45, life: 0, max: 1.9, rot: 0, vr: 0, size: cs * (0.32 + j * 0.12) }))); } }
    const breath = reduced ? 0 : Math.sin(clock * 1.5) * 0.012, wig = reduced ? 0 : Math.min(1, p.wig);
    const s = 1 + p.lift * 0.07 + breath, px = bx + (x + HAND_W / 2) * cs, py = by + (reach - 0.06) * cs - p.lift * cs * 0.1;
    // pulled back to the last row, his palm slips up inside the cuff, so the cuff still rests on the board
    const in1 = clamp(2 - reach, 0, 1), tuck = in1 * (pawRoom < cs ? 0.92 : 0.76);
    const paint = (c, pic) => {
      const im = Art.handImage(cs, dpr, 'hand', { tuck: in1, curl: p.curl, wig, ph: p.ph }), sl = Art.handImage(cs, dpr, 'sleeve', { len: game.H + 1 });
      c.save(); c.translate(px, py); c.rotate(p.mv && p.mv.side ? -p.mv.side * p.lift * 0.05 : 0); c.scale(s * (1 - p.sq * 0.5), s * (1 + p.sq * 0.35));
      c.drawImage(im[pic], -im.w / 2, -im.up, im.w, im.h); const k = 1 + tuck * 0.08; c.drawImage(sl[pic], (-sl.w / 2) * k, -sl.up + tuck * cs, sl.w * k, sl.h); c.restore();
    };
    overBoard(px, p.mv && p.mv.tr < 0 ? 1 - clamp(((clock - p.mv.t0) / p.mv.d - 0.6) / 0.4, 0, 1) : 1, c => {
      c.save(); c.globalAlpha = 0.26; c.translate(cs * (0.07 + p.lift * 0.16), cs * (0.09 + p.lift * 0.26)); paint(c, 'shadow'); c.restore();
      paint(c, 'c');
    });
  }
  // Draws something of his on its own small sheet, so that it can melt softly away above the board.
  let pawSheet = null;
  function overBoard(px, alpha, fn) {
    const c = pawSheet || (pawSheet = document.createElement('canvas')), rise = Math.min(cs * 1.5, pawRoom), top = by0 - rise, x0 = Math.round(px - cs * 1.9);
    const w = Math.ceil(cs * 3.8), h = Math.ceil(by + (game.H + 0.5) * cs - top), pw = Math.ceil(w * dpr), ph = Math.ceil(h * dpr), x = c.getContext('2d');
    if (c.width !== pw || c.height !== ph) { c.width = pw; c.height = ph; }
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, pw, ph); x.setTransform(dpr, 0, 0, dpr, -x0 * dpr, -top * dpr);
    x.save(); fn(x); x.restore();
    const g = x.createLinearGradient(0, top, 0, by0 - Math.min(cs * 0.2, rise * 0.4)); [0, 0.1, 0.35, 0.7, 0.93, 1].forEach((a, k) => g.addColorStop(k / 5, `rgba(0,0,0,${a})`));
    x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(x0 - 1, top - 1, w + 2, h + 2); x.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.globalAlpha = alpha; ctx.drawImage(c, x0, top, pw / dpr, ph / dpr); ctx.restore();
  }
  // Would the swap being thought about (the picked-up veg, or the hint) move him? Then a faint outline shows where he will land.
  let plans = { key: '', list: [] };
  function drawLanding() {
    if (busy || mode !== 'play' || paw.mv || (sel < 0 && !hintCells)) return;
    const key = [levelRun, game.movesUsed, sel, sel < 0 ? hintCells : ''].join();
    if (plans.key !== key) {
      const list = [], W = game.W, near = sel < 0 ? [] : [sel - W, sel + W, sel - 1, sel + 1].filter(i => i >= 0 && i < game.c.length && isNeighbour(sel, i));
      (sel < 0 ? [hintCells] : near.map(i => [sel, i])).forEach(([a, b]) => { const to = game.landing(a, b); if (to) list.push({ to, b }); });
      plans = { key, list, t0: clock };
    }
    if (!plans.list.length) return;
    // one at a time, with a thin ring round the veg it would swap with
    const t = clock - plans.t0, { to, b } = plans.list[Math.floor(t / 1.4) % plans.list.length], a = plans.list.length > 1 ? Math.min(1, Math.sin(((t / 1.4) % 1) * Math.PI) * 3) : Math.min(1, t * 5);
    const im = Art.handImage(cs, dpr, 'ghost', {}), px = bx + (to.x + HAND_W / 2) * cs, py = by + (to.reach - 0.06) * cs;
    overBoard(px, a * 0.85, c => {
      if (to.x === paw.x) { c.beginPath(); c.rect(px - im.w, py - cs * 0.9, im.w * 2, cs * 2); c.clip(); } // only pulling back: his fingertips are enough
      c.drawImage(im.c, px - im.w / 2, py - im.up, im.w, im.h);
    });
    if (sel >= 0) { const [qx, qy] = cellPx(b % game.W, (b / game.W) | 0); ctx.save(); ctx.globalAlpha = a * 0.9; ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 2; Art.rr(ctx, qx - cs / 2 + 3, qy - cs / 2 + 3, cs - 6, cs - 6, cs * 0.22); ctx.stroke(); ctx.restore(); }
  }
  function drawSprite(s, dt, lookKnife, kx, ky) {
    // movement
    if (s.sw) {
      const k = clamp((clock - s.sw.t0) / s.sw.d, 0, 1);
      let e = s.sw.back ? Math.sin(k * Math.PI) * 0.45 : easeIO(k);
      s.x = s.sw.fx + (s.sw.tx - s.sw.fx) * e; s.y = s.sw.fy + (s.sw.ty - s.sw.fy) * e;
      if (s.sw.arc) s.y -= Math.sin(k * Math.PI) * 0.6;
      if (k >= 1 && s.sw.back) { s.x = s.sw.fx; s.y = s.sw.fy; s.sw = null; }
    } else if (s.falling) {
      s.vy += 34 * dt; s.y += s.vy * dt;
      if (s.y >= s.ty) {
        s.y = s.ty; s.falling = false;
        if (s.vy > 3) { s.sqv = -Math.min(5, s.vy * 0.5); s.shock = Math.max(s.shock, 0.25); }
        s.vy = 0;
      }
    }
    // squash spring
    s.sqv += (-s.sq * 260 - s.sqv * 14) * dt; s.sq += s.sqv * dt;
    s.pop = Math.max(0, s.pop - dt * 3); s.flash = Math.max(0, s.flash - dt * 2.5); s.shock = Math.max(0, s.shock - dt);
    // bumped by a match next door
    s.vox += (-s.ox * 190 - s.vox * 15) * dt; s.voy += (-s.oy * 190 - s.voy * 15) * dt; s.ox += s.vox * dt; s.oy += s.voy * dt;
    s.relief = Math.max(0, s.relief - dt);
    // under the hand they peep out: between the fingers, or from behind his sleeve
    const held = onHand(s) && !(paw.mv && paw.lift > 0.5), row = held ? paw.reach - 1 - Math.round(s.y) : 0, dir = held ? (s.x > paw.x + 0.5 ? 1 : -1) : Math.sign(s.held);
    s.held += ((held && !s.falling && !s.sw ? dir * (row < 1 ? -0.09 : row < 2 ? 0.27 : 0.3) : 0) - s.held) * Math.min(1, dt * 9);
    const [px, py] = cellPx(s.x + clamp(s.ox, -0.3, 0.3) + s.held, s.y + clamp(s.oy, -0.3, 0.3));
    // where to look
    let tx = Math.sin(clock * 0.6 + s.seed) * 0.6, ty = Math.cos(clock * 0.45 + s.seed * 1.3) * 0.4;
    if (lookKnife) { const dx = kx - px, dy = ky - py, d = Math.hypot(dx, dy) || 1; tx = dx / d; ty = dy / d; }
    else if (sel >= 0) { const [sx2, sy2] = cellPx(sel % game.W, (sel / game.W) | 0); const dx = sx2 - px, dy = sy2 - py, d = Math.hypot(dx, dy); if (d > 1 && d < cs * 2.5) { tx = dx / d; ty = dy / d; } }
    s.lx += (tx - s.lx) * Math.min(1, dt * 6); s.ly += (ty - s.ly) * Math.min(1, dt * 6);
    // shivers come in little bursts
    const shiver = reduced || hush || held ? 0 : (Math.sin(clock * 0.9 + s.seed * 7) > 0.82 ? 1 : 0.25) + (s.shock > 0 ? 1 : 0);
    const jx = Math.sin(clock * 61 + s.seed) * shiver * cs * 0.012, jy = Math.cos(clock * 57 + s.seed) * shiver * cs * 0.008;
    const blinkPh = (clock * 0.35 + s.seed) % 1, blink = blinkPh > 0.97 ? Math.sin(((blinkPh - 0.97) / 0.03) * Math.PI) : 0;
    const isHint = hintCells && hintCells.some(i => game.c[i] && game.c[i].id === s.id);
    let mood = 'scared';
    if (s.falling) mood = 'squeeze';
    else if (held) mood = s.shock > 0.05 ? 'shock' : Math.sin(clock * 0.5 + s.seed * 5) > 0.8 ? 'hide' : 'freeze'; // holding their breath
    else if (hush) mood = 'freeze';
    else if (s.relief > 0) mood = 'phew';
    else if (s.shock > 0.05 || (sel >= 0 && game.c[sel] && game.c[sel].id === s.id)) mood = 'shock';
    else if (isHint) mood = 'hope';
    else if (!s.act && s.t >= 0 && Math.sin(clock * 0.31 + s.seed * 5) > 0.86) mood = Cast.WHO[s.t].fear || 'scared'; // everyone is scared in their own way
    // lean away from the knife when it glints, and towards each other the rest of the time
    const lean = reduced ? 0 : held ? (row ? dir * 0.2 : 0) : lookKnife ? clamp((px - kx) / (cs * 6), -1, 1) * 0.12 : mood === 'hide' ? Math.sin(s.seed) * 0.16 : Math.sin(clock * 0.7 + s.seed * 3) * 0.035;
    s.tilt += (lean - s.tilt) * Math.min(1, dt * 7);
    const hintHop = isHint ? Math.abs(Math.sin((clock - hintT) * 6)) * cs * 0.08 : 0;
    const scale = 1 + s.pop * 0.25;
    const r = cs * 0.4;
    // shadow
    ctx.fillStyle = 'rgba(80,45,15,0.2)'; ctx.beginPath(); ctx.ellipse(px, py + r * 0.92, r * 0.62, r * 0.17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(px + jx, py + jy - hintHop + r * 0.9);
    ctx.rotate(s.tilt); const br = reduced ? 0 : Math.sin(clock * 3.1 + s.seed) * 0.014;
    ctx.scale(scale * (1 - s.sq * 0.6 - br), scale * (1 + s.sq + br));
    ctx.translate(0, -r * 0.9);
    const f = { mood, lx: s.lx, ly: s.ly, blink, t: clock + s.seed, seed: s.seed, wob: shiver, tear: (s.seed | 0) % 5 === 0, sweat: (s.seed | 0) % 4 === 1, still: reduced };
    Cast.direct(s, mood, clock, f, { picked: sel >= 0 && game.c[sel] && game.c[sel].id === s.id });
    Art.pieceFast(ctx, s.t, s.s, r, f, dpr * scale);
    if (s.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = s.flash * 0.7; ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  // Everyone jumps for joy, then leaves in their own way (src/cast/): to the goal counter if they're wanted there, otherwise off the board.
  function drawEscaper(e, dt) {
    e.life += dt;
    const r = cs * 0.4, joy = 0.26, brisk = e.target ? 1 : 1.3, tt = (e.life - joy) * brisk, own = e.own, face = e.side;
    const f = { mood: 'happy', t: clock + e.seed, seed: e.seed, tt: Math.max(0, tt), fly: !!e.target, q: 0, a: Math.max(0, tt), w: 1, pace: e.pace };
    let x = e.x0, y = e.y0, sx = 1, sy = 1, rot = 0, a = 1, shadow = false, gone = false;
    if (tt < 0) { // crouch, then spring up with joy
      const k = e.life / joy; if (k < 0.3) { sy = 1 - k * 0.9; sx = 1 + k * 0.6; y += r * k * 0.5; } else { const q = (k - 0.3) / 0.7; sx = 1 + Math.sin(q * Math.PI) * 0.3; sy = 1 + Math.sin(q * Math.PI) * 0.42; y -= Math.sin(q * Math.PI) * cs * 0.34; }
    } else if (e.target) {
      const k = clamp(tt / 0.58, 0, 1), q = easeIO(k); f.q = k;
      const mx = (e.x0 + e.target.x) / 2 + e.side * cs * 1.2, my = Math.min(e.y0, e.target.y) - cs * 2;
      x = (1 - q) * (1 - q) * e.x0 + 2 * (1 - q) * q * mx + q * q * e.target.x;
      y = (1 - q) * (1 - q) * e.y0 + 2 * (1 - q) * q * my + q * q * e.target.y;
      const p = own && own.fly ? own.fly(f) : { rot: Math.sin(k * Math.PI) * 0.9 }, sc = 1 - q * 0.45;
      rot = p.rot || 0; sx = sc * (p.sx || 1); sy = sc * (p.sy || 1);
      if (Math.random() < dt * 34 && particles.length < 240) particles.push({ kind: 'spark', x, y, vx: 0, vy: 0, life: 0, max: 0.4, rot: 0, vr: 4, size: cs * 0.07, col: null });
      gone = k >= 1;
    } else if (own) {
      const d = own.dur || 2.4, p = own.run(f); f.q = clamp(tt / d, 0, 1);
      x += e.side * (p.x || 0) * cs; y += (p.y || 0) * cs; rot = p.rot || 0; sx = p.sx || 1; sy = p.sy || 1; shadow = p.shadow;
      a = (p.a == null ? 1 : p.a) * clamp((d - tt) / 0.3, 0, 1);
      if (sel >= 0 || down || e.move !== moveN) e.dim = Math.min(1, (e.dim || 0) + dt * 6); a *= 1 - (e.dim || 0) * 0.65; // out of the way as soon as the player gets on with it
      if (tt >= d || x < -cs * 1.5 || x > W + cs * 1.5 || y < -cs * 2.5) return true;
    } else { // a plain leap: soy fish, and anyone when the player asks for less motion
      x += e.side * cs * 3.4 * tt; y += -cs * 7 * tt + 0.5 * cs * 24 * tt * tt; rot = tt * 7; a = clamp(1.5 - tt * 1.5, 0, 1); if (a <= 0) return true;
    }
    if (gone && !e.done) {
      e.done = true; goalShown[e.t] = (goalShown[e.t] || 0) + 1; pendingGoal[e.t]--; updateHud();
      burst(e.target.x, e.target.y, 'spark', 4);
      e.target.el.classList.add('bump'); setTimeout(() => e.target.el.classList.remove('bump'), 140);
      return true;
    }
    // what they leave behind them: dust, drops of juice, sparks
    if (own && own.trail && tt >= 0 && particles.length < 200 && (e.trail += dt) >= (own.trail.every || 0.08)) {
      e.trail = 0; const q = own.trail;
      particles.push({ kind: q.kind || 'dust', x: x + face * (q.x || 0) * r, y: y + (q.y == null ? 0.95 : q.y) * r, vx: -face * cs * (0.4 + Math.random()), vy: -cs * Math.random() * 0.8, life: 0, max: 0.4, rot: 0, vr: 3, size: cs * 0.08, col: q.col || TYPE_COL[e.t] });
    }
    if (shadow) { ctx.fillStyle = 'rgba(50,25,10,0.22)'; ctx.globalAlpha = a; ctx.beginPath(); ctx.ellipse(x, e.y0 + r * 1.15, r * 0.5, r * 0.13, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(face, 1); ctx.rotate(rot); ctx.scale(sx, sy); // each escape is written as if heading right
    if (own && tt >= 0) f.act = own;
    Art.pieceFast(ctx, e.t < 0 ? 0 : e.t, e.t < 0 ? SP.FISH : 0, r, f, dpr);
    ctx.restore();
    return false;
  }
  function drawEffects(dt) {
    for (let k = 0; k < effects.length; k++) {
      const f = effects[k], age = clock - f.t0;
      if (f.kind === 'row' || f.kind === 'col') {
        const dist = age / 0.045, len = f.kind === 'row' ? game.W : game.H;
        if (dist > len + 2) { effects.splice(k--, 1); continue; }
        [-1, 1].forEach(dir => {
          const c = (f.kind === 'row' ? f.x : f.y) + dir * dist;
          if (c < -1 || c > len) return;
          const [px, py] = f.kind === 'row' ? cellPx(c, f.y) : cellPx(f.x, c);
          ctx.save(); ctx.translate(px, py); if (f.kind === 'col') ctx.rotate(Math.PI / 2);
          // trail
          const g = ctx.createLinearGradient(-dir * cs * 2, 0, 0, 0); g.addColorStop(0, 'rgba(255,250,200,0)'); g.addColorStop(1, 'rgba(255,250,200,0.75)');
          ctx.fillStyle = g; ctx.fillRect(dir > 0 ? -cs * 2 : 0, -cs * 0.3, cs * 2, cs * 0.6);
          // rolling bamboo mat
          if (Produce.on) { ctx.rotate(Math.PI / 2 + Math.sin(age * 40) * 0.08); Produce.mat(ctx, cs * (1.15 + Math.sin(age * 50) * 0.05), dpr); ctx.restore(); return; }
          ctx.rotate(dir * age * 18);
          ctx.fillStyle = '#c9dd6a'; ctx.strokeStyle = '#5f7a1e'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, cs * 0.34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(95,122,30,0.7)';
          for (let s = 0; s < 4; s++) { ctx.beginPath(); ctx.arc(0, 0, cs * (0.08 + s * 0.07), s, s + 4.2); ctx.stroke(); }
          ctx.restore();
        });
      } else if (f.kind === 'ring') {
        const d = 0.42; if (age > d) { effects.splice(k--, 1); continue; }
        const q = ease(age / d); ctx.save(); ctx.globalAlpha = (1 - age / d) * 0.8; ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = cs * 0.13 * (1 - age / d) + 1; ctx.beginPath(); ctx.arc(f.px, f.py, cs * f.r * q, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      } else if (f.kind === 'puff') {
        const d = 0.55; if (age > d) { effects.splice(k--, 1); continue; }
        const q = ease(age / d), R = cs * (0.45 + f.r * 1.1) * q; // as far as it reaches
        ctx.save(); ctx.globalAlpha = 1 - age / d;
        const g = ctx.createRadialGradient(f.px, f.py, R * 0.2, f.px, f.py, R); g.addColorStop(0, 'rgba(210,245,150,0.9)'); g.addColorStop(1, 'rgba(120,190,60,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.px, f.py, R, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.px, f.py, R * 0.9, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      } else if (f.kind === 'fish') {
        const d = 1.0; if (age > d) { effects.splice(k--, 1); continue; }
        ctx.save();
        f.tg.forEach((p, j) => {
          const st = 0.12 + j * 0.012; const q = clamp((age - st) / 0.25, 0, 1); if (q <= 0) return;
          ctx.globalAlpha = (1 - clamp((age - st - 0.3) / 0.3, 0, 1)) * 0.85;
          ctx.strokeStyle = '#6a3214'; ctx.lineWidth = cs * 0.08; ctx.lineCap = 'round';
          const ex = f.px + (p[0] - f.px) * q, ey = f.py + (p[1] - f.py) * q;
          ctx.beginPath(); ctx.moveTo(f.px, f.py); ctx.quadraticCurveTo((f.px + ex) / 2, Math.min(f.py, ey) - cs, ex, ey); ctx.stroke();
          ctx.fillStyle = '#3a1708'; ctx.beginPath(); ctx.arc(ex, ey, cs * 0.1, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
        ctx.save(); ctx.translate(f.px, f.py - Math.sin(age * Math.PI) * cs * 0.5); ctx.rotate(age * 8); Art.fishBody(ctx, cs * 0.45, { t: clock }); ctx.restore();
      }
    }
  }
  function drawParticles(dt) {
    for (let k = 0; k < particles.length; k++) {
      const p = particles[k]; p.life += dt;
      if (p.life > p.max) { particles.splice(k--, 1); continue; }
      if (p.life < 0) continue;
      p.vy += (p.kind === 'zed' || p.kind === 'steam' ? 0 : p.kind === 'heart' ? -0.2 : 9) * cs * dt * (p.kind === 'spark' ? 0.4 : 1); p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const a = 1 - p.life / p.max;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.kind === 'spark') { ctx.fillStyle = '#fff7c0'; Art.star(ctx, 0, 0, p.size * 1.6, p.size * 0.5); }
      else if (p.kind === 'drop') { ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(0, 0, p.size * 0.8 * (0.5 + a * 0.5), 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(-p.size * 0.2, -p.size * 0.25, p.size * 0.22, 0, Math.PI * 2); ctx.fill(); }
      else if (p.kind === 'dust') { ctx.globalAlpha = a * 0.5; ctx.fillStyle = '#f3dcb8'; ctx.beginPath(); ctx.arc(0, 0, p.size * (1.6 - a * 0.6), 0, Math.PI * 2); ctx.fill(); }
      else if (p.kind === 'ice') { ctx.fillStyle = 'rgba(235,248,255,0.95)'; ctx.beginPath(); ctx.moveTo(0, -p.size * 1.4); ctx.lineTo(p.size * 0.7, 0); ctx.lineTo(0, p.size * 1.2); ctx.lineTo(-p.size * 0.6, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#8fc7ef'; ctx.lineWidth = 1; ctx.stroke(); }
      else if (p.kind === 'wasabi') { ctx.fillStyle = '#9ccf4a'; ctx.beginPath(); ctx.arc(0, 0, p.size * 1.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(-p.size * 0.4, -p.size * 0.4, p.size * 0.4, 0, Math.PI * 2); ctx.fill(); }
      else if (p.kind === 'steam') { ctx.globalAlpha = Math.sin(a * Math.PI) * 0.55; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, p.size * (2 - a), 0, Math.PI * 2); ctx.fill(); }
      else if (p.kind === 'zed') { ctx.globalAlpha = Math.min(1, a * 1.6); ctx.rotate(Math.sin(p.life * 3) * 0.15); ctx.lineCap = ctx.lineJoin = 'round'; const z = p.size * 0.42; ctx.beginPath(); ctx.moveTo(-z, -z); ctx.lineTo(z, -z); ctx.lineTo(-z, z); ctx.lineTo(z, z); ctx.strokeStyle = '#3d4f8f'; ctx.lineWidth = z * 0.85; ctx.stroke(); ctx.strokeStyle = '#fff6e6'; ctx.lineWidth = z * 0.4; ctx.stroke(); }
      else if (p.kind === 'heart') { ctx.rotate(-p.rot); ctx.fillStyle = '#ff7a9a'; const s = p.size; ctx.beginPath(); ctx.moveTo(0, s * 0.9); ctx.bezierCurveTo(-s * 1.4, -s * 0.1, -s * 0.6, -s * 1.1, 0, -s * 0.35); ctx.bezierCurveTo(s * 0.6, -s * 1.1, s * 1.4, -s * 0.1, 0, s * 0.9); ctx.fill(); }
      ctx.restore();
    }
  }
  function drawPopups(dt) {
    for (let k = 0; k < popups.length; k++) {
      const p = popups[k]; p.life += dt;
      const d = p.banner || p.slow ? 1.6 : p.cheer ? 1.1 : 0.9; if (p.life > d) { popups.splice(k--, 1); continue; }
      const q = p.life / d;
      ctx.save(); ctx.globalAlpha = q < 0.8 ? 1 : 1 - (q - 0.8) / 0.2;
      const sc = p.banner ? 0.6 + ease(q * 4) * 0.4 : p.cheer ? 0.4 + Math.min(1, q * 7) * 0.6 + Math.sin(Math.min(1, q * 4) * Math.PI) * 0.22 : 1;
      ctx.translate(p.x, p.y - (p.banner ? 0 : q * cs * (p.cheer ? 0.5 : 1))); ctx.scale(sc, sc); if (p.cheer) ctx.rotate(-0.05);
      ctx.font = `700 ${p.banner ? cs * 1.0 : p.cheer ? cs * 0.95 : p.big ? cs * 0.62 : cs * 0.45}px "Baloo 2", Fredoka, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = p.banner ? 8 : 5; ctx.strokeStyle = p.banner ? '#b5562c' : '#3b2418'; ctx.lineJoin = 'round'; ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.banner ? '#fff6e6' : '#ffe27a'; ctx.fillText(p.text, 0, 0);
      ctx.restore();
    }
  }
  function drawHand(h) {
    const k = clamp((clock - h.t0) / 0.5, 0, 1), q = easeIO(clamp((k - 0.25) / 0.75, 0, 1));
    const x = h.x0 + (h.x1 - h.x0) * q, y = h.y0 + (h.y1 - h.y0) * q;
    ctx.save(); ctx.translate(x + cs * 0.15, y + cs * 0.2);
    const press = k < 0.25 ? 1 - k * 2 : 0.5;
    ctx.scale(0.9 + press * 0.1, 0.9 + press * 0.1);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(-cs * 0.15, -cs * 0.2, cs * 0.3 * (1 + press * 0.3), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#3b2418'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
    const u = cs * 0.13;
    ctx.beginPath();
    ctx.moveTo(-u * 0.9, -u * 1.5); ctx.quadraticCurveTo(-u * 0.9, -u * 2.6, 0, -u * 2.6); ctx.quadraticCurveTo(u * 0.9, -u * 2.6, u * 0.9, -u * 1.5);
    ctx.lineTo(u * 0.9, 0); ctx.quadraticCurveTo(u * 2.4, -u * 0.6, u * 2.6, u * 0.5); ctx.quadraticCurveTo(u * 2.6, u * 2.6, u * 0.6, u * 2.8);
    ctx.quadraticCurveTo(-u * 1.6, u * 2.8, -u * 1.7, u * 1.2); ctx.quadraticCurveTo(-u * 1.8, u * 0.2, -u * 0.9, 0); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  addEventListener('resize', refit);
  document.addEventListener('visibilitychange', () => { last = performance.now(); Music.hush(document.hidden); if (!document.hidden) nameToday(); }); // it may be a new day

  // public hooks for the scene module and tests
  window.Off = {
    get game() { return game; }, get mode() { return mode; }, enterLevel, toTitle, Music, DAY,
    setWatching, startLevel, layout, playMove, botTurn, win: () => winFlow(), lose: () => loseFlow(),
    quick(i) { demo = watching = false; hideScreens(); levelRun++; if (window.Scenes) window.Scenes.stopLive(); startLevel(i); mode = 'play'; goLive(); }, // a level without its opening scene
    get sprites() { return sprites; }, chefWakes,
    get busy() { return busy; },
    redraw: () => draw(0), cell: cellPx,
  };

  Produce.ready.then(() => { toTitle(); requestAnimationFrame(frame); }); // once the pictures of the veg are in
})();
