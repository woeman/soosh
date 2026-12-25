/* ===== The game: screens, play, animation, sound, music slots, watch-me-play ===== */
(() => {
  const { Game, LEVELS: Original, TYPES, SP } = Logic;
  const LEVELS = [
    {...Original[0], chapter:'01  /  LAST ORDERS', title:'Help 20 carrots escape', seed:37},
    {...Original[3], scene:'cold', chapter:'02  /  THE COOL ROOM', title:'Thaw a path for Shiitake', seed:46, frost:[
      '........', '........', '....1...', '....1...', '....1...', '...11...', '...1....', '........'
    ]},
    Original[1], Original[2], ...Original.slice(4)
  ];
  const $ = s => document.querySelector(s);
  const cv = $('#cv'), ctx = cv.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeIO = t => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

  // ---------- save ----------
  const SAVE_KEY = 'soosh-after-hours-v1';
  let save = { stars: [], sfx: true, mus: false, skipSpatial:false, last: 0, safe: 0 };
  const readSave = () => { try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); return s && typeof s === 'object' ? s : {}; } catch (e) { return {}; } };
  const goodStars = a => (Array.isArray(a) ? Array.from(a, v => clamp(Math.floor(+v) || 0, 0, 3)) : []);
  Object.assign(save, readSave()); save.stars = goodStars(save.stars); save.last = clamp(Math.floor(+save.last) || 0, 0, LEVELS.length - 1);
  // stars won in another tab are kept
  const persist = () => { goodStars(readSave().stars).forEach((n, i) => { save.stars[i] = Math.max(save.stars[i] || 0, n); }); try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} };

  // ---------- sound (made in code) ----------
  const Sfx = (() => {
    let ac = null, master = null;
    const ok = () => save.sfx && ac;
    function wake() {
      if (ac) { if (ac.state !== 'running') ac.resume(); return; }
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.5; const guard=ac.createDynamicsCompressor(); guard.threshold.value=-18; guard.ratio.value=5; guard.attack.value=.007; guard.release.value=.1; master.connect(guard); guard.connect(ac.destination); } catch (e) { ac = null; }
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
    const wood = (pitch=410, gain=.17, delay=0) => { noise(.078,1900,640,gain*.7,delay,1.6); tone(pitch,pitch*.59,.095,'sine',gain,delay); tone(pitch*2.34,pitch*1.66,.047,'sine',gain*.25,delay); };
    let lastFoot=-1,lastChute=-1;
    const PENT = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
    return {
      wake,
      select: () => wood(510,.07),
      swap: () => { noise(.11,1180,540,.13,0,1.1); wood(360,.21,.094); },
      nope: () => { wood(305,.10); wood(247,.08,.11); },
      pop: (chain,k) => { if (!ok() || k>2 || ac.currentTime-lastFoot<.035) return; lastFoot=ac.currentTime; wood(390+Math.min(chain,5)*37+k*41,.16,k*.052); },
      chute: () => { if(!ok()||ac.currentTime-lastChute<.095)return; lastChute=ac.currentTime; wood(240,.12); },
      crateSeat: () => { noise(.16,840,260,.14,0,1.3); wood(155,.22,.055); },
      boardSettle: () => wood(235,.18),
      board: () => { noise(.24,1100,330,.20,0,1.2); wood(235,.22,.225); },
      yay: () => { if (Math.random()<.25) tone(620,830,.08,'sine',.038,.12); },
      roll: () => { noise(.35,550,1700,.11,0,.7); for(let k=0;k<7;k++)wood(310+(k%3)*56,.11,k*.044); },
      puff: () => { noise(.08,1300,2700,.12,0,1.8); noise(.29,1550,310,.19,.075,.55); wood(205,.08,.095); },
      fish: () => { for(let k=0;k<5;k++){const f=415+k*101; tone(f,f*1.47,.105,'sine',.13,k*.061); noise(.06,f*2.3,f,.046,k*.061,2.2);} },
      make: () => { tone(880, 1760, 0.18, 'triangle', 0.14); tone(1320, 2000, 0.2, 'sine', 0.08, 0.05); },
      crack: () => { noise(0.12, 3000, 1500, 0.15, 0, 2); },
      land: () => { tone(200, 140, 0.05, 'sine', 0.05); },
      win: () => { [0, 2, 4, 5, 7, 9].forEach((k, i) => tone(PENT[k], PENT[k] * 1.01, 0.25, 'triangle', 0.16, i * 0.09)); },
      lose: () => { [5, 3, 1].forEach((k, i) => tone(PENT[k], PENT[k] * 0.97, 0.3, 'triangle', 0.14, i * 0.16)); },
      step: () => { noise(0.06, 500, 300, 0.08, 0, 2); },
      door: () => { tone(120, 90, 0.6, 'sawtooth', 0.04); noise(0.8, 900, 300, 0.12, 0.1, 0.5); },
      cold: () => { noise(1.2, 3000, 800, 0.12, 0, 0.4); },
      ding: () => { tone(1568, 1560, 0.9, 'sine', 0.22); tone(3136, 3130, 0.5, 'sine', 0.06); },
      shing: () => { noise(0.25, 6000, 9000, 0.12, 0, 3); },
      snore: (out) => { if (out) noise(0.9, 600, 1400, 0.06, 0, 0.5); else noise(0.9, 180, 120, 0.12, 0, 1.5); },
      snort: () => { noise(0.25, 300, 120, 0.3, 0, 2); tone(140, 90, 0.2, 'sawtooth', 0.08); },
      eep: () => { tone(1300, 1900, 0.08, 'sine', 0.08); },
    };
  })();
  window.Sfx = Sfx;

  // ---------- music slots ----------
  // Drop Cadence's tracks in here (an MP3 path next to this page, or pick files in Sound & music).
  const MUSIC_FILES = { menu: '../music/menu.mp3', board: '../music/board.mp3', chef: '../music/chef.mp3', sleep: '../music/sleep.mp3' };
  const STINGERS = { win: '../music/win.mp3', lose: '../music/lose.mp3', combo: '../music/combo.mp3' };
  const MUSIC_NAMES = { menu: 'Menu', board: 'Board', chef: 'Chef scene', sleep: 'Sleeping chef' };
  const Music = (() => {
    const src = { ...MUSIC_FILES }, picked = {};
    const els = {}; let cur = null, want = null;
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
      if (!save.mus || performance.now() - lastSting < 1500) return;
      lastSting = performance.now();
      let a = stingEls[name];
      if (!a) { a = stingEls[name] = new Audio(STINGERS[name]); a.preload = 'auto'; a.addEventListener('error', () => { a.dataset.bad = '1'; }); }
      if (a.dataset.bad) return;
      a.currentTime = 0; a.volume = 0.8;
      if (cur && els[cur]) { const m = els[cur]; m.fadeId = (m.fadeId || 0) + 1; m.volume = 0.2; setTimeout(() => { if (els[cur] === m) fade(m, 0.55, 900); }, 1600); }
      const p = a.play(); if (p && p.catch) p.catch(() => {});
    }
    return { play, setFile, picked, sting, again: () => { const w = want; if (save.mus) cur = null; if (w) play(w); }, hush: on => { const a = cur && els[cur]; if (!a) return; if (on) a.pause(); else { const p = a.play(); if (p && p.catch) p.catch(() => {}); } } };
  })();

  // browsers only start music after the first tap or key, so try again then
  const firstTouch = () => { removeEventListener('pointerdown', firstTouch, true); removeEventListener('keydown', firstTouch, true); Sfx.wake(); Music.again(); };
  addEventListener('pointerdown', firstTouch, true); addEventListener('keydown', firstTouch, true);

  // ---------- layout ----------
  let W = 0, H = 0, dpr = 1, cs = 40, pad = 16, bx0 = 0, by0 = 0, bx = 0, by = 0, bw = 0, bh = 0;
  let bgCanvas = null, surf = null;
  function layout() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    const gw = game ? game.W : 8, gh = game ? game.H : 8;
    const hud = $('#hud');
    const titleMode = hud.hidden;
    // a phone held sideways: the board takes the full height on the right, everything else sits beside it
    const side = !titleMode && H < 560 && W > H * 1.25;
    const app = $('#app'); app.classList.toggle('side', side);
    const vent = game && levelIdx === 1 && !demo ? 1 : 0; // Shiitake waits above the board, so keep a row free
    if (side) {
      cs = Math.max(12, Math.floor(Math.min((H - 28) / (gh + 0.84 + vent), (W - 280) / (gw + 0.84), 67)));
      app.style.setProperty('--side', Math.floor(W - gw * cs - Math.round(cs * 0.42) * 2 - 24) + 'px');
    }
    if (!titleMode) $('#brief').style.top = hud.getBoundingClientRect().bottom + 'px'; // goals can wrap onto a second row
    const top = titleMode ? Math.min(150,H*.15) : Math.max(hud.getBoundingClientRect().bottom, $('#brief').getBoundingClientRect().bottom) + 14;
    const bottom = titleMode ? Math.min(230,H*.25) : (H<680?64:83) + (watching ? 48 : 0);
    if (!side) cs = Math.max(12,Math.floor(Math.min((W - 16) / (gw + 0.84), (H - top - bottom) / (gh + 0.84 + vent), 67)));
    pad = Math.round(cs * 0.42);
    bw = gw * cs + pad * 2; bh = gh * cs + pad * 2;
    bx0 = Math.round(side ? W - bw - 12 : (W - bw) / 2);
    by0 = Math.round(vent * cs + (side ? 8 + Math.max(0, (H - 28 - bh - vent * cs) / 2) : top + Math.max(0, (H - top - bottom - bh - vent * cs) / 2)));
    bx = bx0 + pad; by = by0 + pad;
    bgCanvas = document.createElement('canvas'); bgCanvas.width = cv.width; bgCanvas.height = cv.height;
    const b = bgCanvas.getContext('2d'); b.scale(dpr, dpr); Art.counter(b, W, H, cs); b.fillStyle='#191811a0'; b.fillRect(0,0,W,H); const glow=b.createRadialGradient(W*.56,H*.34,10,W*.49,H*.42,Math.max(W,H)*.64); glow.addColorStop(0,'#b3723b4d'); glow.addColorStop(.7,'#19141b45'); glow.addColorStop(1,'#080c10c9'); b.fillStyle=glow; b.fillRect(0,0,W,H);
    const vg = b.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,12,35,0.45)'); b.fillStyle = vg; b.fillRect(0, 0, W, H);
    surf = game ? Art.board(game.W, game.H, cs, game.active, dpr) : Art.board(8, 8, cs, new Array(64).fill(true), dpr);
    // At the opening, continue the 3D walnut worktop visibly behind all four corners.
    // Leave the upper kitchen and the other boards' backdrop as they were.
    if (game && levelIdx === 0 && !demo) {
      const y0 = by0 - cs * .6, y1 = by0 + bh + cs * .69;
      const slab = b.createLinearGradient(0, y0, W * .62, y1);
      slab.addColorStop(0,'#3b291e'); slab.addColorStop(.49,'#715031'); slab.addColorStop(1,'#443023');
      b.fillStyle = slab; b.fillRect(0, y0, W, y1 - y0);
      b.save(); b.beginPath(); b.rect(0, y0, W, y1 - y0); b.clip();
      for(let i=0;i<63;i++){
        const h = (i * .61803398875) % 1, y = y0 + h * (y1-y0);
        b.strokeStyle = i%4===0?'rgba(250,205,151,.12)':'rgba(21,12,8,.15)';
        b.lineWidth = (i%3+1)*.35;
        b.beginPath(); b.moveTo(0,y);
        b.bezierCurveTo(W*.3,y+Math.sin(i)*3,W*.68,y+Math.cos(i)*3,W,y+Math.sin(i*.25)*2);
        b.stroke();
      }
      b.restore();
      const lip = b.createLinearGradient(0,y1,0,y1+cs*.24);
      lip.addColorStop(0,'#473022'); lip.addColorStop(1,'#241b19');
      b.fillStyle=lip; b.fillRect(0,y1,W,cs*.24);
      b.fillStyle='rgba(222,172,112,.14)'; b.fillRect(0,y1,W,1);
    }
    // This is a thin board sitting on the continuous walnut worktop, not a raised tray.
    b.save(); b.shadowColor = 'rgba(16,9,6,0.54)'; b.shadowBlur = cs * 0.24; b.shadowOffsetY = cs * 0.10;
    b.fillStyle = '#53341f'; Art.rr(b, bx0, by0 + cs * 0.06, bw, bh, cs * 0.45); b.fill(); b.restore();
    b.save(); b.fillStyle = 'rgba(22,12,7,0.34)';
    Art.rr(b, bx0 + cs * 0.10, by0 + cs * 0.09, bw - cs * 0.20, bh, cs * 0.37); b.fill(); b.restore();
    b.drawImage(surf.canvas, bx0, by0, bw, bh);
    const kl = cs * 3.3; knifeImg = document.createElement('canvas'); knifeImg.width = Math.ceil(kl * 1.3 * dpr); knifeImg.height = Math.ceil(kl * 0.4 * dpr);
    const kx = knifeImg.getContext('2d'); kx.scale(dpr, dpr); kx.translate(kl * 0.85, kl * 0.2); Art.knife(kx, kl, 0);
  }
  let knifeImg = null;
  const ventPx = () => [bx + cs * 2.5, by0 - cs * .5]; // above the board, clear of the pieces and the knife
  const cellPx = (x, y) => [bx + (x + 0.5) * cs, by + (y + 0.5) * cs];

  // ---------- state ----------
  let game = null, levelIdx = 0, mode = 'title'; // title | play | scene | card | pause
  let sprites = new Map(); // id -> sprite
  let escapers = [], particles = [], effects = [], popups = [], timers = [];
  let visFrost = [];
  let busy = false, sel = -1, hintCells = null, lastAct = 0, knifeGlint = -1, knifeT = 0;
  let cursor = { x: 3, y: 4, on: false };
  let watching = false, demo = false, botHand = null, shake = 0;
  let clock = 0, goalEls = [];

  function makeSprite(p, x, y) {
    const s = { id: p.id, t: p.t, s: p.s, x, y, ty: y, vy: 0, falling: false, sq: 0, sqv: 0, seed: Math.random() * 100, shock: 0, lx: 0, ly: 0, llx: 0, lly: 0, pop: 0, hop: 0, flash: 0, alpha: 1, sw: null };
    sprites.set(p.id, s); return s;
  }
  function buildSprites() {
    sprites.clear(); escapers = []; particles = []; effects = []; popups = []; timers = [];
    game.c.forEach((p, i) => { if (p) makeSprite(p, i % game.W, (i / game.W) | 0); });
    visFrost = game.frost.slice();
  }
  const later = (sec, fn) => timers.push({ at: clock + sec, fn });
  const wait = sec => new Promise(r => later(sec, r));

  // ---------- particles ----------
  function burst(x, y, kind, n) {
    if (reduced) n = Math.ceil(n / 3);
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, sp = (0.6 + Math.random()) * cs * (kind === 'ice' ? 3 : 2.4);
      particles.push({ kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - cs * 1.2, life: 0, max: 0.5 + Math.random() * 0.45, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, size: cs * (0.06 + Math.random() * 0.07), col: null });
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
  function frostIcon(px = 80) {
    const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d');
    Art.frost(x, px * 0.1, px * 0.1, px * 0.8, 2, 0.4); return c;
  }
  function starIcon(px = 80) {
    const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d');
    x.fillStyle = '#f2b400'; Art.star(x, px / 2, px / 2, px * 0.42, px * 0.18); return c;
  }
  function buildHud() {
    const g = $('#goals'); g.innerHTML = ''; goalEls = [];
    game.goalList().forEach(gl => {
      const d = document.createElement('div'); d.className = 'goal';
      d.append(gl.kind === 'collect' ? icon(gl.t) : gl.kind === 'frost' ? frostIcon() : starIcon());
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
      e.b.textContent = left ? (gl.kind === 'score' ? shortNum(left) : left) : '✓';
      e.el.classList.toggle('done', !left);
    });
    $('#movesN').textContent = game.movesLeft;
    $('#moves').classList.toggle('low', game.movesLeft <= 3);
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
    return { el:e.el };
  }
  let pendingGoal = [];

  // ---------- level flow ----------
  function startLevel(i, opts = {}) {
    levelIdx = clamp(i, 0, LEVELS.length - 1);
    if (!demo) { save.last = levelIdx; persist(); }
    game = new Game(LEVELS[levelIdx],LEVELS[levelIdx].seed);
    $('#chapter').textContent=LEVELS[levelIdx].chapter||('BOARD '+String(levelIdx+1).padStart(2,'0'));
    $('#mission').textContent=LEVELS[levelIdx].title||'Get everyone out';
    $('#instruction').textContent=levelIdx===0?'Tap two neighbours or swipe to swap.':levelIdx===1?'Match on the ice to clear each frozen square.':'Match three or more neighbours.';
    goalShown = new Array(TYPES.length).fill(0); pendingGoal = new Array(TYPES.length).fill(0);
    shownScore = 0; scoreTween = null; sel = -1; hintCells = null; busy = ending = false; down = null;
    showHud(true);
    buildSprites(); buildHud(); // before the layout, which measures the goals
    layout();
    lastAct = clock;
    return game;
  }
  async function enterLevel(i) {
    hideScreens();
    const lv = LEVELS[i];
    startLevel(i);
    if (lv.scene === 'intro' || lv.scene === 'cold' || lv.scene === 'restock' || lv.scene === 'sleep') {
      await runScene(lv.scene, { short: i > 1 && !!save.stars[i] });
    } else if (i > 0) await kitchenFilm('wipe',true);
    mode = 'play';
    Music.play('board');
    if (lv.tip === 'specials' && !watching) await tipCard();
    if (i===0 && !watching && !save.stars[0]) showHint(true);
    lastAct = clock;
    if (watching) botTurn();
  }
  let endFilm = null;
  function runScene(name, extra = {}) {
    Music.play(name === 'sleep' ? 'sleep' : 'chef');
    // The opening is a rendered Blender animation, never a still-image pan.
    if(name==='intro') return spatialIntro(extra.toTitle);
    return kitchenFilm(name, extra.short, extra.toTitle);
  }
  async function spatialIntro(toTitle=false) {
    mode='scene';
    const v=$('#spatial-intro'),skip=$('#skip');
    const source=v?.dataset.src;
    if(reduced || save.skipSpatial || !source) return;
    showHud(false);
    v.hidden=false;
    skip.hidden=false;
    // Prepare the actual interactive board below the clip before its last frames.
    let ready=false;
    function prep(){
      if(ready || toTitle) return;
      ready=true;
      showHud(true); layout();
    }
    await new Promise(resolve=>{
      let completed=false,ro=0,seat=false,bell=false,back=false,fallback=0;
      const raf=()=>{
        if(completed)return;
        const time=v.currentTime;
        if(!seat&&time>=1.31){seat=true;Sfx.crateSeat();}
        if(!bell&&time>=2.06){bell=true;Sfx.ding();}
        if(!back&&time>=5.08){back=true;prep();v.classList.add('spatial-reveal');}
        ro=requestAnimationFrame(raf);
      };
      const finish=()=>{
        if(completed)return;
        completed=true;clearTimeout(fallback);cancelAnimationFrame(ro);
        v.removeEventListener('ended',finish);v.removeEventListener('error',finish);
        endFilm=null;
        try{v.pause();}catch{}
        v.classList.remove('spatial-reveal');v.hidden=true;skip.hidden=true;
        prep();if(document.activeElement===skip)cv.focus({preventScroll:true});
        resolve();
      };
      endFilm=finish;
      fallback=setTimeout(finish,8200);
      v.addEventListener('ended',finish,{once:true});
      v.addEventListener('error',finish,{once:true});
      v.muted=true;
      if(!v.getAttribute('src'))v.src=source;
      else try{v.currentTime=0;}catch{}
      const start=v.play();
      if(start?.then)start.then(()=>{if(!completed)ro=requestAnimationFrame(raf);},finish);
      else ro=requestAnimationFrame(raf);
    });
  }
  async function kitchenFilm(name, short=false, toTitle=false) {
    mode='scene'; showHud(false);
    const film=$('#film'), skip=$('#skip');
    const cold = name === 'cold' || name === 'restock';
    const duration = reduced ? 300 : short || name === 'wipe' ? 740 : cold ? 1840 : name === 'intro' ? 2220 : 1540;
    film.dataset.scene=name;
    film.dataset.short=short ? '1':'0';
    film.style.setProperty('--film-duration', duration + 'ms');
    film.hidden=false; skip.hidden=false;
    const cues=[];
    const cue=(fn, delay)=>cues.push(setTimeout(fn,delay));
    if (!reduced && !short && cold) { cue(Sfx.door,100); cue(Sfx.cold,340); }
    if (!reduced && !short && name==='intro') { cue(Sfx.crateSeat,470); cue(Sfx.ding,1090); }
    if (name==='wipe' || short) Sfx.board();
    await new Promise(resolve=>{
      const finish=()=>{ clearTimeout(timer); cues.forEach(clearTimeout); endFilm=null; resolve(); };
      const timer=setTimeout(finish,duration);
      endFilm=finish;
    });
    film.hidden=true; skip.hidden=true;
    if (!toTitle) {
      if(name!=='wipe' && !short) Sfx.boardSettle();
      showHud(true); layout();
      if (document.activeElement===skip) cv.focus({preventScroll:true});
    }
  }
  function drawShelter() {
    $('#shelterCount').textContent=String(save.safe||0);
    const shelter=$('#shelterSprites');
    shelter.replaceChildren();
    const count=Math.min(4,Math.ceil((save.safe||0)/4));
    for(let k=0;k<count;k++) shelter.append(icon([1,3,0,4][k],'happy',70));
  }
  function showHud(on) {
    $('#brief').hidden=!on; $('#refuge').hidden=!on;
    if(on)drawShelter();
    $('#hud').hidden = !on; $('#score').hidden = !on;
    $('#hud').classList.remove('hide'); $('#score').classList.remove('hide');
  }
  function hideScreens() { document.querySelectorAll('.screen').forEach(s => (s.hidden = true)); }
  function showScreen(id) { hideScreens(); $('#' + id).hidden = false; const b = $('#' + id).querySelector('button'); if (b && !matchMedia('(pointer:coarse)').matches) b.focus({ preventScroll: true }); }

  function card(html, buttons, opts = {}) {
    return new Promise(res => {
      const body = $('#cardBody'); body.innerHTML = '';
      if (typeof html === 'string') body.innerHTML = html; else body.append(html);
      const row = document.createElement('div'); row.style.display = 'grid'; row.style.gap = '10px';
      buttons.forEach((b, k) => {
        const el = document.createElement('button'); el.className = b.cls || (k ? 'small' : 'big primary'); el.innerHTML = b.label;
        el.onclick = () => { Sfx.wake(); close(b.v); }; row.append(el);
      });
      body.append(row);
      const prev = mode; mode = 'card';
      $('#card').hidden = false;
      const first = row.querySelector('button'); if (first && !matchMedia('(pointer:coarse)').matches) first.focus({ preventScroll: true });
      let auto = null;
      if (opts.auto) auto = setTimeout(() => close(buttons[0].v), opts.auto);
      const tapAway = e => { if (opts.tapClose && e.target.id === 'card') close(buttons[0].v); };
      $('#card').addEventListener('pointerdown', tapAway);
      function close(v) { clearTimeout(auto); $('#card').removeEventListener('pointerdown', tapAway); $('#card').hidden = true; mode = prev === 'card' ? 'play' : prev; res(v); }
    });
  }
  function goalCard() {
    const wrap = document.createElement('div'); wrap.style.display = 'grid'; wrap.style.gap = '12px';
    const t = document.createElement('p'); t.className = 'cardTitle'; t.textContent = 'Level ' + (levelIdx + 1); wrap.append(t);
    const g = document.createElement('div'); g.className = 'cardGoals';
    game.goalList().forEach(gl => {
      const d = document.createElement('div');
      d.append(gl.kind === 'collect' ? icon(gl.t, 'hope', 128) : gl.kind === 'frost' ? frostIcon(128) : starIcon(128));
      const s = document.createElement('span'); s.textContent = gl.kind === 'score' ? shortNum(gl.need) : gl.need; d.append(s); g.append(d);
    });
    wrap.append(g);
    const m = document.createElement('p'); m.className = 'note'; m.textContent = game.movesLeft + ' moves'; wrap.append(m);
    return card(wrap, [{ label: 'Go', v: 1 }], { auto: watching ? 1400 : 0, tapClose: true });
  }
  function tipCard() {
    const wrap = document.createElement('div'); wrap.style.display = 'grid'; wrap.style.gap = '10px';
    const t = document.createElement('p'); t.className = 'cardTitle'; t.textContent = 'Line up more'; wrap.append(t);
    [[4, 'line', SP.ROW], [5, 'L', SP.PUFF], [5, 'line', SP.FISH]].forEach(([n, shape, s]) => {
      const r = document.createElement('div'); r.className = 'tipRow';
      const c = document.createElement('canvas'); const px = 28; c.width = (shape === 'L' ? 3 : n) * px * 2; c.height = (shape === 'L' ? 3 : 1) * px * 2;
      const x = c.getContext('2d'); x.scale(2, 2);
      const cells = shape === 'L' ? [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]] : [...Array(n)].map((_, k) => [k, 0]);
      cells.forEach(([cx, cy]) => { x.save(); x.translate(cx * px + px / 2, cy * px + px / 2); Art.piece(x, 1, 0, px * 0.4, { mood: 'scared', t: 0 }); x.restore(); });
      c.style.height = (shape === 'L' ? 3 : 1) * 30 + 'px';
      const arrow = document.createElement('b'); arrow.textContent = '→'; arrow.style.fontSize = '26px';
      const out = document.createElement('canvas'); out.width = out.height = 112; const ox = out.getContext('2d'); ox.translate(56, 58);
      Art.piece(ox, 1, s, 34, { mood: 'scared', t: 0.5 }); out.style.height = out.style.width = '56px';
      r.append(c, arrow, out); wrap.append(r);
    });
    return card(wrap, [{ label: 'Got it', v: 1 }], { auto: watching ? 2200 : 0, tapClose: true });
  }
  function chefPortrait() {
    const portrait = document.createElement('span');
    portrait.className = 'cardChef';
    portrait.setAttribute('aria-hidden','true');
    return portrait;
  }

  // ---------- moves ----------
  async function playMove(a, b) {
    if (busy || mode !== 'play' || !game) return;
    busy = true; down = null; sel = -1; hintCells = null; lastAct = clock;
    const A = sprites.get(game.c[a].id), B = sprites.get(game.c[b].id);
    const ok = game.swap(a, b);
    const [ax, ay] = [a % game.W, (a / game.W) | 0], [bxx, byy] = [b % game.W, (b / game.W) | 0];
    if (!ok) {
      Sfx.nope();
      A.sw = { fx: ax, fy: ay, tx: bxx, ty: byy, t0: clock, d: 0.14, back: true }; B.sw = { fx: bxx, fy: byy, tx: ax, ty: ay, t0: clock, d: 0.14, back: true };
      A.shock = B.shock = 0.6;
      await wait(0.32);
      busy = false; return;
    }
    Sfx.swap();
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
      if (ph.type === 'clear') await animClear(ph);
      else if (ph.type === 'fall') await animFall(ph);
      else if (ph.type === 'shuffle') await animShuffle(ph);
      updateHud();
    }
  }
  function animClear(ph) {
    let maxD = 0, k = 0;
    // the special being made glows first
    ph.made.forEach(m => {
      const sp = sprites.get(m.id); if (!sp) return;
      later(0.1, () => { sp.s = m.s; if (m.s === SP.FISH) sp.t = -1; sp.pop = 1; sp.flash = 1; Sfx.make(); if (m.s === SP.FISH || ph.chain >= 2) Music.sting('combo'); const [x, y] = cellPx(sp.x, sp.y); burst(x, y, 'spark', 14); });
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
        }
        if (c.id < 0) return;
        const sp = sprites.get(c.id); if (!sp) return;
        sprites.delete(c.id);
        escape(sp, ph.chain, kk);
      });
    });
    const gain = ph.gain;
    later(0.05, () => {
      const cells = ph.cells.filter(c => c.id > 0);
      if (!cells.length) return;
      let sx = 0, sy = 0; cells.forEach(c => { sx += c.i % game.W; sy += (c.i / game.W) | 0; });
      const [px, py] = cellPx(sx / cells.length, sy / cells.length);
      popups.push({ x: px, y: py, text: '+' + gain, life: 0, big: ph.chain > 0 || gain > 500 });
      const from = shownScore, to = game.score, t0 = clock;
      scoreTween = { from, to, t0 };
    });
    // neighbours flinch
    later(0.02, () => sprites.forEach(s => { if (Math.random() < 0.5) s.shock = Math.max(s.shock, 0.35 + Math.random() * 0.2); }));
    return wait(maxD + 0.2);
  }
  let scoreTween = null;
  function escape(sp, chain, k) {
    const [px, py] = cellPx(sp.x, sp.y);
    const target = sp.t >= 0 ? goalTarget(sp.t) : null;
    if (target) pendingGoal[sp.t]++;
    const side = sp.x < game.W / 2 ? -1 : 1;
    escapers.push({ t: sp.t, s: sp.s, x: px, y: py, x0: px, y0: py, life: 0, seed: sp.seed, target, side, vx: side * cs * (2.4 + Math.random() * 2.2), vy: -cs * (5 + Math.random() * 2.5), rot: 0, done: false });
    burst(px, py, 'spark', 6);
    if (Math.random() < 0.35) particles.push({ kind: 'heart', x: px, y: py - cs * 0.3, vx: (Math.random() - 0.5) * cs, vy: -cs * 1.6, life: 0, max: 0.9, rot: 0, vr: 0, size: cs * 0.16 });
    Sfx.pop(chain, k); if (k % 4 === 0) Sfx.yay();
  }
  function startEffect(e) {
    const [x, y] = [e.i % game.W, (e.i / game.W) | 0];
    const [px, py] = cellPx(x, y);
    if (e.kind === 'row' || e.kind === 'col') { effects.push({ kind: e.kind, x, y, t0: clock }); Sfx.roll(); if (!reduced) shake = Math.max(shake, 0.25); }
    else if (e.kind === 'cross') { effects.push({ kind: 'row', x, y, t0: clock }, { kind: 'col', x, y, t0: clock }); Sfx.roll(); shake = 0.4; }
    else if (e.kind === 'bigcross') { [-1, 0, 1].forEach(d => effects.push({ kind: 'row', x, y: y + d, t0: clock }, { kind: 'col', x: x + d, y, t0: clock })); Sfx.roll(); Sfx.puff(); shake = 0.6; }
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
  function animShuffle(ph) {
    sprites.forEach(s => { s.shock = 0.9; });
    ph.moves.forEach(m => { const sp = sprites.get(m.id); if (sp) { sp.sw = { fx: sp.x, fy: sp.y, tx: m.x, ty: m.ty, t0: clock, d: 0.6, arc: true }; } });
    return wait(0.62).then(() => { ph.moves.forEach(m => { const sp = sprites.get(m.id); if (sp) { sp.x = m.x; sp.y = sp.ty = m.ty; sp.sw = null; sp.t = m.t; } }); });
  }

  async function afterSettle() {
    if (!game || demo || mode !== 'play') return;
    if (game.won()) return winFlow();
    if (game.movesLeft <= 0) return loseFlow();
    if (watching) botTurn();
  }
  let ending = false; // a win or lose card is on its way
  async function winFlow() {
    busy = ending = true;
    const movesAtWin = game.movesLeft, total = LEVELS[levelIdx].moves;
    const frac = movesAtWin / total;
    const stars = frac >= 0.35 ? 3 : frac >= 0.15 ? 2 : 1;
    save.stars[levelIdx] = Math.max(save.stars[levelIdx] || 0, stars); persist();
    Sfx.win(); Music.sting('win');
    if (levelIdx===1) { const [x,y]=ventPx(); escapers.push({t:4,s:0,x0:x,y0:y,life:0,seed:.33,target:null,side:1}); }
    popups.push({ x: bx0 + bw / 2, y: by0 + bh / 2, text: levelIdx===1?'Shiitake is free!':'All free!', life: 0, big: true, banner: true });
    await wait(.62);
    // bonus: each move left wakes a roller
    let n = 0;
    while (game.movesLeft > 0 && n++ < 1) {
      const i = game.bonusPick(); if (i < 0) break;
      const sp = sprites.get(game.c[i].id); if (sp) { sp.s = game.c[i].s; sp.flash = 1; sp.pop = 1; }
      updateHud();
      await wait(0.12);
      await resolve();
    }
    if (game.movesLeft > 0) { const extra = game.movesLeft * 300; game.score += extra; popups.push({ x: bx0 + bw / 2, y: by0 + bh / 2, text: '+' + extra, life: 0, big: true }); scoreTween = { from: shownScore, to: game.score, t0: clock }; }
    game.movesLeft = 0; updateHud();
    await wait(0.4);
    const lv = LEVELS[levelIdx];
    const wrap = document.createElement('div'); wrap.style.display = 'grid'; wrap.style.gap = '10px';
    wrap.innerHTML = `<p class="cardTitle">Escaped!</p><div class="stars">${[1, 2, 3].map(k => `<i class="${k <= stars ? 'on' : ''}"></i>`).join('')}</div><p class="note">${game.score.toLocaleString()}</p>`;
    const last = levelIdx === LEVELS.length - 1;
    const v = await card(wrap, [{ label: last ? 'Finish' : 'Next', v: 'next' }, { label: 'Replay', v: 'again', cls: 'small' }, { label: 'Menu', v: 'menu', cls: 'small' }], { auto: watching ? 2400 : 0 });
    busy = false;
    if (v === 'again') return enterLevel(levelIdx);
    if (v === 'menu') return toTitle();
    if (lv.end) {
      await runScene('ending', { toTitle: true });
      return toTitle(true);
    }
    return enterLevel(last ? 0 : levelIdx + 1);
  }
  async function loseFlow() {
    busy = ending = true;
    Sfx.lose(); Music.sting('lose');
    sprites.forEach(s => (s.shock = 1.2));
    await wait(0.6);
    const wrap = document.createElement('div'); wrap.style.display = 'grid'; wrap.style.gap = '8px';
    wrap.append(chefPortrait());
    const t = document.createElement('p'); t.className = 'cardTitle'; t.textContent = 'Chef\u2019s back!'; wrap.append(t);
    const v = await card(wrap, [{ label: '+5 moves', v: 'more' }, { label: 'Try again', v: 'again', cls: 'small' }, { label: 'Menu', v: 'menu', cls: 'small' }], { auto: watching ? 1600 : 0 });
    busy = ending = false;
    if (v === 'more') {
      game.movesLeft += 5; updateHud(); mode = 'play';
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
    await wait(demo ? 0.9 : 0.6);
    if (turn !== botTurns || !watching || busy || mode !== 'play' || !game.settled()) return;
    if (game.won() || game.movesLeft <= 0) return;
    const m = game.bestMove(); if (!m) return;
    const [ax, ay] = cellPx(m[0] % game.W, (m[0] / game.W) | 0), [bx2, by2] = cellPx(m[1] % game.W, (m[1] / game.W) | 0);
    botHand = { x0: ax, y0: ay, x1: bx2, y1: by2, t0: clock };
    const sa = sprites.get(game.c[m[0]].id); if (sa) sa.shock = 0.5;
    await wait(0.55);
    botHand = null;
    if (turn !== botTurns || !watching || mode !== 'play') return;
    await playMove(m[0], m[1]);
  }
  function setWatching(on) {
    watching = on;
    $('#watchPill').hidden = !on || demo;
    if (game && !demo) layout();
    if (on) botTurn();
  }
  $('#skip').addEventListener('click', () => { if(endFilm)endFilm(); });
  $('#watchPill').addEventListener('click', () => { Sfx.wake(); setWatching(false); });

  // ---------- input ----------
  let down = null; // the finger (or mouse) holding a piece
  function cellAt(px, py) {
    const x = Math.floor((px - bx) / cs), y = Math.floor((py - by) / cs);
    if (!game || !game.inside(x, y)) return -1;
    return y * game.W + x;
  }
  cv.addEventListener('pointerdown', e => {
    Sfx.wake();
    if (mode !== 'play' || e.button > 0) return;
    if (down && down.id !== e.pointerId) return; // a second finger leaves the first one's piece alone
    down = null;
    if (watching) { setWatching(false); return; }
    cursor.on = false;
    const i = cellAt(e.clientX, e.clientY);
    lastAct = clock;
    if (i < 0 || busy) { sel = -1; return; }
    down = { i, x: e.clientX, y: e.clientY, id: e.pointerId };
    if (sel >= 0 && sel !== i && isNeighbour(sel, i)) { const a = sel; sel = -1; down = null; playMove(a, i); return; }
    if (sel === i) { sel = -1; down = null; return; }
    sel = i; Sfx.select();
    const sp = sprites.get(game.c[i].id); if (sp) { sp.shock = 0.5; sp.pop = 0.3; Sfx.eep(); }
  });
  cv.addEventListener('pointermove', e => {
    if (!down || e.pointerId !== down.id || busy || mode !== 'play') return;
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    if (Math.hypot(dx, dy) < cs * 0.35) return;
    const x = down.i % game.W, y = (down.i / game.W) | 0;
    const [nx, ny] = Math.abs(dx) > Math.abs(dy) ? [x + Math.sign(dx), y] : [x, y + Math.sign(dy)];
    const a = down.i; down = null;
    if (game.inside(nx, ny)) { sel = -1; playMove(a, ny * game.W + nx); }
  });
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (down && down.id === e.pointerId) down = null; }));
  const isNeighbour = (a, b) => Math.abs((a % game.W) - (b % game.W)) + Math.abs(((a / game.W) | 0) - ((b / game.W) | 0)) === 1;

  addEventListener('keydown', e => {
    Sfx.wake();
    if (e.ctrlKey || e.metaKey || e.altKey) return; // leave the browser its shortcuts
    const k = e.key.toLowerCase();
    if (k === 'escape' && !e.repeat) { // Esc also steps back out of a menu
      const back = document.querySelector('.screen:not([hidden]) [data-back], #pause:not([hidden]) #resumeBtn');
      if (back) { back.click(); return; }
    }
    if ((k === ' ' || k === 'enter') && e.target.closest && e.target.closest('button, a, input')) return;
    if (mode === 'scene') {
      if (k === ' ' || k === 'enter' || k === 'escape') { e.preventDefault(); if(endFilm)endFilm(); }
      return;
    }
    if (mode !== 'play' || !game || demo) return;
    if (k === 'escape' || k === 'p') { openPause(); return; }
    if (k === 'w') { setWatching(!watching); return; }
    const dir = { arrowup: [0, -1], i: [0, -1], arrowdown: [0, 1], k: [0, 1], arrowleft: [-1, 0], j: [-1, 0], arrowright: [1, 0], l: [1, 0] }[k];
    if (watching && (dir || k === ' ' || k === 'enter')) { setWatching(false); }
    lastAct = clock;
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
      if (!game.inside(cursor.x, cursor.y) || busy) return;
      if (sel === i) sel = -1; else { sel = i; Sfx.select(); const sp = sprites.get(game.c[i].id); if (sp) { sp.shock = 0.5; sp.pop = 0.3; } }
    } else if (k === 'h') { showHint(); }
  });
  function showHint(first=false) {
    if (busy || !game.settled()) return;
    const can=game.findMoves();
    const m=(first ? can.find(([a,b])=>{
      const check=game.clone(12345);
      if(!check.swap(a,b))return false;
      const ph=check.next();
      return !!(ph?.type==='clear' && ph.cells.filter(c=>c.t===1).length>=3) || check.collected[1]>=3;
    }):null)||can[0];
    if (m) { hintCells = m; hintT = clock; }
  }
  let hintT = 0;

  // ---------- menus ----------
  function openPause() { if (mode !== 'play' || demo || ending) return; down = null; mode = 'pause'; showScreen('pause'); }
  $('#menuBtn').onclick = () => { Sfx.wake(); openPause(); }; // watching carries on after Resume
  $('#resumeBtn').onclick = () => { hideScreens(); mode = 'play'; lastAct = clock; if (!busy) afterSettle(); }; // the last move may have finished meanwhile
  $('#restartBtn').onclick = () => { hideScreens(); enterLevel(levelIdx); };
  $('#pLevelsBtn').onclick = () => { openLevels(); };
  $('#pTitleBtn').onclick = () => toTitle();
  $('#playBtn').onclick = () => { Sfx.wake(); demo = false; setWatching(false); enterLevel(firstUnfinished()); };
  $('#watchBtn').onclick = () => { Sfx.wake(); demo = false; watching = true; $('#watchPill').hidden = false; enterLevel(save.last || 0); };
  $('#levelsBtn').onclick = () => { Sfx.wake(); openLevels(); };
  $('#setBtn').onclick = () => { Sfx.wake(); openSettings(); };
  document.querySelectorAll('[data-back]').forEach(b => (b.onclick = () => (game && mode === 'pause' ? showScreen('pause') : toTitle())));
  function firstUnfinished() { for (let i = 0; i < LEVELS.length; i++) if (!save.stars[i]) return i; return save.last || 0; }
  function openLevels() {
    const g = $('#levelGrid'); g.innerHTML = '';
    LEVELS.forEach((lv, i) => {
      const b = document.createElement('button'); b.className = 'lvl';
      const st = save.stars[i] || 0;
      b.innerHTML = `${i + 1}<small>${'★'.repeat(st)}</small>`;
      const goal = lv.goal.collect ? +Object.keys(lv.goal.collect)[0] : null;
      if (goal != null) b.append(icon(goal, 'scared', 52));
      b.onclick = () => { demo = false; setWatching(false); enterLevel(i); };
      g.append(b);
    });
    mode = mode === 'pause' ? 'pause' : 'title';
    showScreen('levels');
  }
  function openSettings() {
    $('#sfxOn').checked = save.sfx; $('#musOn').checked = save.mus;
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
  $('#skipSpatial').onchange = e => { save.skipSpatial = e.target.checked; persist(); };
  $('#musOn').onchange = e => { save.mus = e.target.checked; persist(); Music.again(); };

  function toTitle(fromEnding) {
    hideScreens(); setWatching(false);
    demo = true; watching = true;
    startLevel((Math.random() * 6) | 0);
    showHud(false); layout();
    mode = 'play';
    showScreen('title');
    mode = 'title';
    Music.play('menu');
    const tv = $('#titleVeg'); tv.innerHTML = '';
    [1, 3, 0, 5, 2].forEach(t => tv.append(icon(t, 'scared', 124)));
    if (fromEnding) for (let k = 0; k < 40; k++) particles.push({ kind: 'heart', x: Math.random() * W, y: H + 20, vx: (Math.random() - 0.5) * 60, vy: -200 - Math.random() * 300, life: 0, max: 2.5, rot: 0, vr: 0, size: 10 + Math.random() * 8 });
  }
  // the title screen plays a slow demo behind itself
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
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; clock += dt;
    // timers
    for (let k = 0; k < timers.length; k++) { const t = timers[k]; if (clock >= t.at) { timers.splice(k--, 1); try { t.fn(); } catch (e) { console.error(e); } } }
    if (demo) demoTick();
    if (mode === 'play' && !busy && !watching && game && game.settled() && clock - lastAct > 7 && !hintCells) showHint();
    if (scoreTween) { const k = clamp((clock - scoreTween.t0) / 0.5, 0, 1); shownScore = Math.round(scoreTween.from + (scoreTween.to - scoreTween.from) * ease(k)); $('#scoreN').textContent = shownScore.toLocaleString(); if (k >= 1) scoreTween = null; }
    if (window.Scenes && window.Scenes.active) { requestAnimationFrame(frame); return; }
    draw(dt);
    requestAnimationFrame(frame);
  }
  function draw(dt) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!game) { ctx.drawImage(bgCanvas, 0, 0, W, H); return; }
    shake = Math.max(0, shake - dt * 1.6);
    const sx = shake ? (Math.random() - 0.5) * shake * cs * 0.25 : 0, sy = shake ? (Math.random() - 0.5) * shake * cs * 0.25 : 0;
    if (sx || sy) { ctx.fillStyle = '#2d3a6e'; ctx.fillRect(0, 0, W, H); }
    ctx.drawImage(bgCanvas, sx, sy, W, H);
    ctx.save(); ctx.translate(sx, sy);
    // frost
    for (let i = 0; i < visFrost.length; i++) if (visFrost[i] > 0) { const x = i % game.W, y = (i / game.W) | 0; Art.frost(ctx, bx + x * cs, by + y * cs, cs, visFrost[i], clock); }
    // hint glow
    if (hintCells) hintCells.forEach(i => { const [px, py] = cellPx(i % game.W, (i / game.W) | 0); const a = 0.25 + 0.2 * Math.sin((clock - hintT) * 5); ctx.fillStyle = `rgba(255,240,170,${a})`; Art.rr(ctx, px - cs / 2 + 3, py - cs / 2 + 3, cs - 6, cs - 6, cs * 0.2); ctx.fill(); });
    if(hintCells && levelIdx===0 && game.movesUsed===0 && !demo){
      const [[x1,y1],[x2,y2]]=hintCells.map(i=>cellPx(i%game.W,(i/game.W)|0));
      ctx.save();
      ctx.strokeStyle='#fff7da';ctx.shadowColor='#77450c';ctx.shadowBlur=4;ctx.lineWidth=2;
      [ [x1,y1],[x2,y2] ].forEach(([x,y])=>{Art.rr(ctx,x-cs*.43,y-cs*.43,cs*.86,cs*.86,7);ctx.stroke();});
      ctx.translate((x1+x2)/2,(y1+y2)/2);ctx.rotate(Math.atan2(y2-y1,x2-x1));
      ctx.fillStyle='#fbdd8e';ctx.strokeStyle='#7b4b25';ctx.lineWidth=1.3;
      ctx.beginPath();ctx.arc(0,0,8.1,0,2*Math.PI);ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(-3.5,0);ctx.lineTo(3.5,0);ctx.moveTo(.5,-2.5);ctx.lineTo(3.5,0);ctx.lineTo(.5,2.5);ctx.stroke();ctx.restore();
    }
    // selection
    if (sel >= 0) { const [px, py] = cellPx(sel % game.W, (sel / game.W) | 0); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([6, 5]); ctx.lineDashOffset = -clock * 20; Art.rr(ctx, px - cs / 2 + 3, py - cs / 2 + 3, cs - 6, cs - 6, cs * 0.22); ctx.stroke(); ctx.setLineDash([]); }
    // knife
    knifeT -= dt;
    if (knifeT < 0) { knifeT = 5 + Math.random() * 6; knifeGlint = 0; }
    if (knifeGlint >= 0) { knifeGlint += dt * 1.4; if (knifeGlint > 1) knifeGlint = -1; }
    const kx = bx0 + bw - pad - cs * 1.25, ky = by0 + pad * 0.36;
    ctx.save(); ctx.translate(kx, ky); ctx.rotate(-0.02);
    if (knifeGlint >= 0) Art.knife(ctx, cs * 3.3, knifeGlint); else { const kl = cs * 3.3; ctx.drawImage(knifeImg, -kl * 0.85, -kl * 0.2, knifeImg.width / dpr, knifeImg.height / dpr); }
    ctx.restore();
    // pieces
    ctx.save(); ctx.beginPath(); ctx.rect(bx0, by0 + pad * 0.6, bw, bh); ctx.clip();
    const lookAtKnife = knifeGlint >= 0;
    const order = [...sprites.values()].sort((a, b) => a.y - b.y);
    order.forEach(s => drawSprite(s, dt, lookAtKnife, kx - cs * 1.2, ky));
    ctx.restore();
    // effects under escapers
    drawEffects(dt);
    // The board's brass-edged escape chute, between board and hideout.
    if(levelIdx===1 && !demo && !game.won()){
      const [x,y]=ventPx();
      ctx.save();ctx.translate(x,y);
      ctx.fillStyle='#152422';Art.rr(ctx,-cs*.38,-cs*.47,cs*.76,cs*.83,cs*.14);ctx.fill();
      ctx.strokeStyle='#add8d6';ctx.lineWidth=1.25;ctx.setLineDash([3,3]);ctx.stroke();ctx.setLineDash([]);
      Art.pieceFast(ctx,4,0,cs*.29,{mood:'scared',t:clock},dpr);
      ctx.fillStyle='#c2edeb';ctx.beginPath();ctx.moveTo(-3,cs*.39);ctx.lineTo(3,cs*.39);ctx.lineTo(0,cs*.55);ctx.closePath();ctx.fill();ctx.restore();
    }
    if(!demo){
      const x=bx0+bw*.5,y=by0+bh-4;
      ctx.fillStyle='#694928';Art.rr(ctx,x-23,y-8,46,19,5);ctx.fill();
      const shaft=ctx.createLinearGradient(x,y-6,x,y+12);shaft.addColorStop(0,'#191917');shaft.addColorStop(1,'#583f23');
      ctx.fillStyle=shaft;Art.rr(ctx,x-19,y-4,38,13,3);ctx.fill();
      ctx.strokeStyle='#d9ac67';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x-17,y+8);ctx.lineTo(x+17,y+8);ctx.stroke();
    }
    // escapers
    for (let k = 0; k < escapers.length; k++) { const e = escapers[k]; if (drawEscaper(e, dt)) escapers.splice(k--, 1); }
    // cursor (keys)
    if (cursor.on && mode === 'play') { const [px, py] = cellPx(cursor.x, cursor.y); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 4; Art.rr(ctx, px - cs / 2 + 2, py - cs / 2 + 2, cs - 4, cs - 4, cs * 0.24); ctx.stroke(); }
    // bot hand
    if (botHand) drawHand(botHand);
    ctx.restore();
    drawParticles(dt);
    drawPopups(dt);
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
    const [px, py] = cellPx(s.x, s.y);
    // where to look
    let tx = Math.sin(clock * 0.6 + s.seed) * 0.6, ty = Math.cos(clock * 0.45 + s.seed * 1.3) * 0.4;
    if (lookKnife) { const dx = kx - px, dy = ky - py, d = Math.hypot(dx, dy) || 1; tx = dx / d; ty = dy / d; }
    else if (sel >= 0) { const [sx2, sy2] = cellPx(sel % game.W, (sel / game.W) | 0); const dx = sx2 - px, dy = sy2 - py, d = Math.hypot(dx, dy); if (d > 1 && d < cs * 2.5) { tx = dx / d; ty = dy / d; } }
    s.lx += (tx - s.lx) * Math.min(1, dt * 6); s.ly += (ty - s.ly) * Math.min(1, dt * 6);
    // shivers come in little bursts
    const shiver = reduced ? 0 : (Math.sin(clock * 0.9 + s.seed * 7) > 0.82 ? 1 : 0.25) + (s.shock > 0 ? 1 : 0);
    const jx = Math.sin(clock * 61 + s.seed) * shiver * cs * 0.012, jy = Math.cos(clock * 57 + s.seed) * shiver * cs * 0.008;
    const blinkPh = (clock * 0.35 + s.seed) % 1, blink = blinkPh > 0.97 ? Math.sin(((blinkPh - 0.97) / 0.03) * Math.PI) : 0;
    const isHint = hintCells && hintCells.some(i => game.c[i] && game.c[i].id === s.id);
    let mood = 'scared';
    if (s.falling) mood = 'squeeze';
    else if (s.shock > 0.05 || (sel >= 0 && game.c[sel] && game.c[sel].id === s.id)) mood = 'shock';
    else if (isHint) mood = 'hope';
    const hintHop = isHint ? Math.abs(Math.sin((clock - hintT) * 6)) * cs * 0.08 : 0;
    const scale = 1 + s.pop * 0.25;
    const r = cs * 0.4;
    // shadow
    ctx.fillStyle = 'rgba(80,45,15,0.2)'; ctx.beginPath(); ctx.ellipse(px, py + r * 0.92, r * 0.62, r * 0.17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(px + jx, py + jy - hintHop + r * 0.9);
    ctx.scale(scale * (1 - s.sq * 0.6), scale * (1 + s.sq));
    ctx.translate(0, -r * 0.9);
    Art.pieceFast(ctx, s.t, s.s, r, { mood, lx: s.lx, ly: s.ly, blink, t: clock + s.seed, wob: shiver, tear: (s.seed | 0) % 5 === 0, sweat: (s.seed | 0) % 4 === 1 }, dpr * scale);
    if (s.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = s.flash * 0.7; ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  function drawEscaper(e, dt) {
    e.life += dt;
    const r = cs * 0.4;
    const joy = reduced ? .045 : .115;
    let x = e.x0, y = e.y0, sc = 1, rot = 0, a = 1;
    if (e.life < joy) {
      const k = e.life / joy; sc = 1 + Math.sin(k * Math.PI) * 0.28; y -= Math.sin(k * Math.PI) * cs * 0.22;
    } else {
      const k = clamp((e.life-joy)/(reduced?.075:.37),0,1), q=easeIO(k);
      const tx=bx0+bw*.5, ty=by0+bh-3;
      x=e.x0+(tx-e.x0)*q;
      y=e.y0+(ty-e.y0)*q-(reduced?0:Math.sin(k*Math.PI)*cs*.78);
      sc=1-q*.61; rot=reduced?0:e.side*Math.sin(k*Math.PI)*.38; a=1-Math.max(0,k-.85)*6;
      if(k>=1) {
        if(e.target){goalShown[e.t]=(goalShown[e.t]||0)+1;pendingGoal[e.t]--;updateHud();}
        if(!demo && e.t>=0){save.safe=(save.safe||0)+1;$('#shelterCount').value=String(save.safe);if(save.safe<=16 && save.safe%4===1)drawShelter();}
        if(!demo && e.target)Sfx.chute();
        return true;
      }
    }
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
    Art.pieceFast(ctx, e.t < 0 ? 0 : e.t, e.t < 0 ? SP.FISH : 0, r, { mood: 'happy', t: clock + e.seed }, dpr);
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
          ctx.rotate(dir * age * 18);
          ctx.fillStyle = '#c9dd6a'; ctx.strokeStyle = '#5f7a1e'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, cs * 0.34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = 'rgba(95,122,30,0.7)';
          for (let s = 0; s < 4; s++) { ctx.beginPath(); ctx.arc(0, 0, cs * (0.08 + s * 0.07), s, s + 4.2); ctx.stroke(); }
          ctx.restore();
        });
      } else if (f.kind === 'puff') {
        const d = 0.55; if (age > d) { effects.splice(k--, 1); continue; }
        const q = ease(age / d), R = cs * (0.6 + f.r * 1.6) * q;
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
      p.vy += (p.kind === 'heart' ? -0.2 : 9) * cs * dt * (p.kind === 'spark' ? 0.4 : 1); p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      const a = 1 - p.life / p.max;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.kind === 'spark') { ctx.fillStyle = '#fff7c0'; Art.star(ctx, 0, 0, p.size * 1.6, p.size * 0.5); }
      else if (p.kind === 'ice') { ctx.fillStyle = 'rgba(235,248,255,0.95)'; ctx.beginPath(); ctx.moveTo(0, -p.size * 1.4); ctx.lineTo(p.size * 0.7, 0); ctx.lineTo(0, p.size * 1.2); ctx.lineTo(-p.size * 0.6, 0); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#8fc7ef'; ctx.lineWidth = 1; ctx.stroke(); }
      else if (p.kind === 'wasabi') { ctx.fillStyle = '#9ccf4a'; ctx.beginPath(); ctx.arc(0, 0, p.size * 1.2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(-p.size * 0.4, -p.size * 0.4, p.size * 0.4, 0, Math.PI * 2); ctx.fill(); }
      else if (p.kind === 'heart') { ctx.rotate(-p.rot); ctx.fillStyle = '#ff7a9a'; const s = p.size; ctx.beginPath(); ctx.moveTo(0, s * 0.9); ctx.bezierCurveTo(-s * 1.4, -s * 0.1, -s * 0.6, -s * 1.1, 0, -s * 0.35); ctx.bezierCurveTo(s * 0.6, -s * 1.1, s * 1.4, -s * 0.1, 0, s * 0.9); ctx.fill(); }
      ctx.restore();
    }
  }
  function drawPopups(dt) {
    for (let k = 0; k < popups.length; k++) {
      const p = popups[k]; p.life += dt;
      const d = p.banner ? 1.6 : 0.9; if (p.life > d) { popups.splice(k--, 1); continue; }
      const q = p.life / d;
      ctx.save(); ctx.globalAlpha = q < 0.8 ? 1 : 1 - (q - 0.8) / 0.2;
      const sc = p.banner ? 0.6 + ease(q * 4) * 0.4 : 1;
      ctx.translate(p.x, p.y - (p.banner ? 0 : q * cs)); ctx.scale(sc, sc);
      ctx.font = `700 ${p.banner ? cs * 1.0 : p.big ? cs * 0.62 : cs * 0.45}px Fredoka, sans-serif`;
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

  addEventListener('resize', layout);
  document.addEventListener('visibilitychange', () => { last = performance.now(); Music.hush(document.hidden); });

  // public hooks for the scene module and tests
  window.Off = {
    get game() { return game; }, get mode() { return mode; }, enterLevel, toTitle, Music,
    setWatching, startLevel, layout, playMove, botTurn,
    get busy() { return busy; },
    get hints() { return hintCells && [...hintCells]; },
    redraw: () => draw(0),
  };

  toTitle();
  requestAnimationFrame(frame);
})();
