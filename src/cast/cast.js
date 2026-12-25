/* ===== Cast: who the veg are. This file runs the show; each veg's own fears, reactions, escape and voice live in the file next to it. ===== */
// See STYLE.md in this folder for the rules every character follows.
const Cast = (() => {
  const TAU = Math.PI * 2, INK = '#3b2418';
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const smooth = q => { q = clamp(q); return q * q * (3 - 2 * q); };
  const WHO = []; // by piece type
  const add = (t, def) => { WHO[t] = def; };

  // ---------- the shared drawing kit ----------
  // Every face is built from these, so seven different characters still look like one family.
  // k is the face size; faces are centred on 0,0. Eyes sit at x = +-0.25k, y = -0.04k.
  const EX = 0.25, EY = -0.04;
  const both = fn => { fn(-1); fn(1); };
  const ink = (c, w) => { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = INK; c.lineWidth = w; };
  const Kit = {
    TAU, INK, clamp, smooth,
    // 0 -> 1 -> 0 over q, with a hold in the middle
    hump: (q, a = 0.2, b = 0.8) => (q < a ? smooth(q / a) : q > b ? smooth((1 - q) / (1 - b)) : 1),
    // q re-timed to run 0..1 between a and b
    part: (q, a, b) => clamp((q - a) / (b - a)),
    // glossy eyes. o: size, lx, ly (look), blink, lid (0..1 heavy top lid), slant (lid tilt, + is cross, - is sad), water, star, side (0 both, -1 or 1 just one), dx, dy
    eyes(c, k, o = {}) {
      const er = 0.165 * k * (o.size || 1), blink = clamp(o.blink || 0);
      both(s => {
        if (o.side && o.side !== s) return;
        const cx = s * EX * k + ((o.lx || 0) * 0.05 + (o.dx || 0)) * k, cy = EY * k + ((o.ly || 0) * 0.05 + (o.dy || 0)) * k;
        ink(c, 0.06 * k);
        if (blink > 0.85) { c.beginPath(); c.arc(cx, cy - 0.02 * k, 0.1 * k, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); return; }
        c.save(); c.translate(cx, cy); c.scale(1, 1 - blink);
        const lid = clamp(o.lid || 0), ly = -er * 1.18 + lid * er * 2.36, sl = (o.slant || 0) * er * s;
        if (lid > 0) { c.save(); lidPath(c, er, ly, sl); c.clip(); }
        c.fillStyle = INK; c.beginPath(); c.ellipse(0, 0, er, er * 1.18, 0, 0, TAU); c.fill();
        if (o.water) { c.fillStyle = 'rgba(140,200,255,0.55)'; c.beginPath(); c.ellipse(0, er * 0.62, er * 0.7, er * 0.32, 0, 0, Math.PI); c.fill(); }
        c.fillStyle = '#fff';
        if (o.star) Art.star(c, -er * 0.28, -er * 0.35 + lid * er * 0.6, er * 0.45, er * 0.18);
        else { c.beginPath(); c.arc(-er * 0.32 + (o.lx || 0) * er * 0.2, -er * 0.38 + lid * er * 0.8, er * 0.36, 0, TAU); c.fill(); }
        c.beginPath(); c.arc(er * 0.34, er * 0.36, er * 0.16, 0, TAU); c.fill();
        if (lid > 0) { c.restore(); ink(c, 0.055 * k); const y = x => ly - sl * x; const w = er * 1.12; c.beginPath(); c.moveTo(-w, y(-1.12)); c.lineTo(w, y(1.12)); c.stroke(); }
        c.restore();
      });
    },
    // wide white eyes with a small pupil: panic, glances, playing dead. o: size, lx, ly (-1..1 moves the pupil a long way), pupil
    wide(c, k, o = {}) {
      const w = 0.15 * k * (o.size || 1), h = 0.17 * k * (o.size || 1) * (o.squint ? 1 - o.squint : 1);
      both(s => {
        if (o.side && o.side !== s) return;
        const x = (s * EX + (o.dx || 0)) * k, y = (EY + (o.dy || 0)) * k, p = 0.052 * k * (o.pupil || 1);
        ink(c, 0.05 * k); c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = INK; c.beginPath(); c.arc(x + clamp(o.lx || 0, -1, 1) * (w - p * 1.3), y + clamp(o.ly || 0, -1, 1) * Math.max(0, h - p * 1.3), p, 0, TAU); c.fill();
      });
    },
    // closed eyes. kind: 'happy' ^ ^   'rest' u u   'tight' > <   'flat' - -
    shut(c, k, kind = 'rest', o = {}) {
      both(s => {
        if (o.side && o.side !== s) return;
        const x = (s * EX + (o.dx || 0)) * k, y = (EY + (o.dy || 0)) * k; ink(c, 0.07 * k); c.beginPath();
        if (kind === 'happy') c.arc(x, y + 0.04 * k, 0.11 * k, Math.PI * 1.1, Math.PI * 1.9);
        else if (kind === 'rest') c.arc(x, y - 0.02 * k, 0.1 * k, Math.PI * 0.12, Math.PI * 0.88);
        else if (kind === 'tight') { c.moveTo(x + s * 0.1 * k, y - 0.08 * k); c.lineTo(x - s * 0.06 * k, y); c.lineTo(x + s * 0.1 * k, y + 0.08 * k); }
        else { c.moveTo(x - 0.1 * k, y); c.lineTo(x + 0.1 * k, y); }
        c.stroke();
      });
    },
    // brows. inn/out: height of the inner and outer end above the eyes (0.22 to 0.36). Inner higher = worried, inner lower = cross.
    brows(c, k, inn = 0.32, out = 0.22, o = {}) {
      both(s => {
        if (o.side && o.side !== s) return;
        const y = (EY + (o.dy || 0)) * k; ink(c, 0.055 * k * (o.weight || 1)); c.beginPath(); c.moveTo(s * (EX + 0.13) * k, y - out * k);
        c.quadraticCurveTo(s * EX * k, y - ((inn + out) / 2 + (o.arch || 0)) * k, s * (EX - 0.1) * k, y - inn * k); c.stroke();
      });
    },
    // mouths. kind: wavy, smile, grin (big open), o, flat, frown, teeth, pout, smirk. o: t, open (0..1.5), w (width), dx, dy
    mouth(c, k, kind, o = {}) {
      c.save(); c.translate((o.dx || 0) * k, (0.25 + (o.dy || 0)) * k); const w = (o.w || 1) * k, op = o.open == null ? 1 : o.open, t = o.t || 0; ink(c, 0.055 * k);
      const tongue = (y, a, b) => { c.fillStyle = '#ff7f8f'; c.beginPath(); c.ellipse(0, y, a, b, 0, 0, TAU); c.fill(); };
      if (kind === 'wavy') { c.beginPath(); for (let i = 0; i <= 8; i++) { const x = (-0.15 + 0.3 * i / 8) * w, y = Math.sin(i * 1.6 + t * 6) * 0.028 * k * op; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
      else if (kind === 'smile') { c.beginPath(); c.arc(0, -0.09 * k, 0.11 * w, Math.PI * 0.14, Math.PI * 0.86); c.stroke(); }
      else if (kind === 'frown') { c.beginPath(); c.arc(0, 0.1 * k, 0.11 * w, Math.PI * 1.16, Math.PI * 1.84); c.stroke(); }
      else if (kind === 'flat') { c.beginPath(); c.moveTo(-0.11 * w, 0); c.lineTo(0.11 * w, 0); c.stroke(); }
      else if (kind === 'smirk') { c.beginPath(); c.moveTo(-0.1 * w, 0.02 * k); c.quadraticCurveTo(0.04 * w, 0.06 * k, 0.13 * w, -0.045 * k); c.stroke(); }
      else if (kind === 'pout') { c.beginPath(); c.moveTo(-0.08 * w, 0.03 * k); c.quadraticCurveTo(-0.04 * w, -0.05 * k, 0, 0); c.quadraticCurveTo(0.04 * w, -0.05 * k, 0.08 * w, 0.03 * k); c.stroke(); }
      else if (kind === 'o') { c.beginPath(); c.ellipse(0, 0.01 * k, 0.07 * w, 0.09 * k * op, 0, 0, TAU); c.fill(); if (op > 0.7) tongue(0.045 * k * op, 0.04 * w, 0.03 * k); }
      else if (kind === 'grin') { const d = 0.26 * k * op, y = -0.09 * k; c.beginPath(); c.moveTo(-0.17 * w, y); c.quadraticCurveTo(0, y + 0.02 * k, 0.17 * w, y); c.quadraticCurveTo(0.15 * w, y + d, 0, y + d); c.quadraticCurveTo(-0.15 * w, y + d, -0.17 * w, y); c.closePath(); c.fill(); if (op > 0.4) tongue(y + d * 0.76, 0.085 * w, 0.05 * k * Math.min(1, op)); }
      else if (kind === 'teeth') { const h = (0.1 + 0.03 * Math.abs(Math.sin(t * 26)) * op) * k; c.fillStyle = '#fff'; Art.rr(c, -0.16 * w, -h / 2, 0.32 * w, h, 0.045 * k); c.fill(); c.lineWidth = 0.04 * k; c.stroke(); c.lineWidth = 0.025 * k; c.beginPath(); [-0.08, 0, 0.08].forEach(x => { c.moveTo(x * w, -h / 2); c.lineTo(x * w, h / 2); }); c.moveTo(-0.16 * w, 0); c.lineTo(0.16 * w, 0); c.stroke(); }
      c.restore();
    },
    blush(c, k, t, m = 1) { c.fillStyle = Art.BLUSH[t]; both(s => { c.beginPath(); c.ellipse(s * 0.42 * k, 0.16 * k, 0.12 * k * m, 0.075 * k * m, 0, 0, TAU); c.fill(); }); },
    drop: (c, x, y, s, a = 1) => Art.tearDrop(c, x, y, s, a),
    // a little puff of steam or breath
    puff(c, x, y, s, a = 0.8, col = '255,255,255') { c.save(); c.translate(x, y); c.globalAlpha *= clamp(a); c.fillStyle = `rgba(${col},0.95)`; c.strokeStyle = 'rgba(90,60,40,0.35)'; c.lineWidth = s * 0.16; c.beginPath(); c.arc(-s * 0.55, s * 0.1, s * 0.55, 0, TAU); c.arc(s * 0.55, s * 0.12, s * 0.5, 0, TAU); c.arc(0, -s * 0.3, s * 0.65, 0, TAU); c.fill(); c.restore(); },
    // an arm from the body to a round mitten hand, in units of r
    arm(c, r, x0, y0, x1, y1, col, bend = 0) {
      const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend;
      ink(c, 0.13 * r); c.beginPath(); c.moveTo(x0 * r, y0 * r); c.quadraticCurveTo(mx * r, my * r, x1 * r, y1 * r); c.stroke();
      c.fillStyle = col; c.lineWidth = 0.055 * r; c.beginPath(); c.arc(x1 * r, y1 * r, 0.125 * r, 0, TAU); c.fill(); c.stroke();
    },
    // two running legs. ph is the stride (radians)
    legs(c, r, ph, col, o = {}) {
      const y0 = o.y == null ? 0.7 : o.y, st = o.stride == null ? 0.42 : o.stride;
      [0, Math.PI].forEach(q => {
        const a = Math.sin(ph + q), x0 = (q ? 0.2 : -0.2) * r, x1 = x0 + a * r * st, y1 = r * (1.2 - Math.max(0, Math.cos(ph + q)) * 0.2);
        ink(c, r * 0.13); c.beginPath(); c.moveTo(x0, r * y0); c.lineTo(x1, y1); c.stroke();
        c.fillStyle = col; c.beginPath(); c.ellipse(x1 + r * 0.08, y1, r * 0.17, r * 0.1, 0, 0, TAU); c.fill(); c.lineWidth = r * 0.05; c.stroke();
      });
    },
  };
  function lidPath(c, er, ly, sl) { c.beginPath(); c.moveTo(-er * 1.6, ly + sl * 1.6); c.lineTo(er * 1.6, ly - sl * 1.6); c.lineTo(er * 1.6, er * 2); c.lineTo(-er * 1.6, er * 2); c.closePath(); }

  // ---------- drawing one veg ----------
  // The face for a mood: the character's own if it has one, otherwise the shared one in art.js.
  function face(c, t, k, mood, f) {
    const own = WHO[t] && WHO[t].faces && WHO[t].faces[mood];
    if (!own) return false;
    own(c, k, f); return true;
  }
  function drawFace(c, t, r, act, f) {
    const P = Art.FACE[t], k = P.k * r;
    if (act && act.face) { c.save(); c.translate(P.x * r, P.y * r); const done = act.face(c, k, f); c.restore(); if (done !== false) return; }
    Art.face(c, t, r, act && act.mood ? { ...f, mood: typeof act.mood === 'function' ? act.mood(f) : act.mood } : f);
  }
  // f: { mood, lx, ly, blink, t, wob, tear, sweat, seed } plus, while acting, { act, q (0..1 through it), a (seconds since it began), w (0..1 fade in and out) }
  function paint(c, t, r, f, dpr) {
    const act = f.act;
    c.save();
    Kit.walked = false;
    if (act) {
      const p = act.pose ? act.pose(f) : null, w = f.w;
      if (p && !f.still) { c.translate((p.x || 0) * r * w, (p.y || 0) * r * w + r * 0.9); c.rotate((p.rot || 0) * w); c.scale(1 + ((p.sx || 1) - 1) * w, 1 + ((p.sy || 1) - 1) * w); c.translate(0, -r * 0.9); }
      if (act.back) { c.save(); act.back(c, r, f); c.restore(); }
    }
    if (act && act.body) { c.save(); act.body(c, r, f); c.restore(); } else Art.drawBody(c, t, r, dpr);
    if (Produce.on && !Kit.walked) Produce.feet(c, t, r, f.t, f.mood === 'happy' || f.mood === 'hope' ? 1 : 0, dpr);
    drawFace(c, t, r, act, f);
    if (act && act.front) { c.save(); act.front(c, r, f); c.restore(); }
    c.restore();
  }

  // ---------- who does what, and when ----------
  // Triggers: hush (chef awake), phew, picked, bumped, hope, knife. Otherwise, now and then, one of the character's own idles.
  // Only a few act at once, so the board stays easy to read.
  const MOOD_ACT = { freeze: 'hush', phew: 'phew', shock: 'bumped', hope: 'hope' };
  const OUT = 0.16;
  function start(s, act, now) { s.act = act; s.actAt = now; s.actEnd = 0; }
  function actFor(s, mood, e) {
    const on = (WHO[s.t] || {}).on || {};
    if (s.s || s.t < 0) return null;
    if (mood === 'squeeze') return on.fall || null;
    const a = e.picked && mood === 'shock' ? on.picked : on[MOOD_ACT[mood]];
    return a || null;
  }
  // called for each piece each frame; returns the act to draw (or null) and fills in f
  function direct(s, mood, now, f, e) {
    const want = actFor(s, mood, e), wild = mood === 'scared';
    if (want) { if (s.act !== want) start(s, want, now); s.actHeld = true; }
    else if (s.act && s.actHeld) { s.actHeld = false; if (!s.actEnd) s.actEnd = now; }
    if (s.act && !s.actHeld && !s.actEnd && (!wild || now - s.actAt >= s.act.dur - OUT)) s.actEnd = now;
    if (s.act && s.actEnd && (now - s.actEnd >= OUT || mood !== 'scared')) { s.act = null; s.actEnd = 0; }
    if (!s.act) return null;
    f.act = s.act; f.a = now - s.actAt; f.q = clamp(f.a / s.act.dur); f.w = s.actEnd ? 1 - smooth((now - s.actEnd) / OUT) : smooth(f.a / OUT);
    return s.act;
  }
  // now and then someone's nerves get the better of them
  let next = 0, lastT = -1;
  function nerves(sprites, now, quiet) {
    if (now < next && next - now < 10) return;
    next = now + 0.7 + Math.random() * 0.8;
    if (quiet) return;
    const all = [...sprites.values()], busy = all.filter(s => s.act && !s.actHeld).length;
    if (busy >= Math.max(2, Math.round(all.length / 18))) return;
    const free = all.filter(s => !s.act && !s.s && s.t >= 0 && !s.falling && !s.sw && s.shock <= 0 && s.t !== lastT && now - (s.actedAt || -99) > 9 && WHO[s.t] && WHO[s.t].idles);
    if (!free.length) return;
    const s = free[(Math.random() * free.length) | 0], list = WHO[s.t].idles;
    s.idleN = s.idleN == null ? (Math.random() * list.length) | 0 : (s.idleN + 1) % list.length;
    s.actedAt = now; lastT = s.t; s.actHeld = false; start(s, list[s.idleN], now);
  }
  // the knife glints: some of them react, nearest first
  function glint(sprites, now, later, dist) {
    sprites.forEach(s => {
      const a = WHO[s.t] && WHO[s.t].on && WHO[s.t].on.knife; if (!a || s.s || Math.random() > 0.45) return;
      later(dist(s) * 0.07 + Math.random() * 0.12, () => { if (!s.act && !s.falling && !s.sw && s.shock <= 0) { s.actHeld = false; start(s, a, now()); s.actedAt = now(); } });
    });
  }

  // ---------- escapes and voices ----------
  const escape = t => (WHO[t] && WHO[t].escape) || null;
  const lastSaid = {};
  function say(t, what, S, now) { const v = WHO[t] && WHO[t].voice && WHO[t].voice[what]; if (!v || now - (lastSaid[t + what] || -9) < 0.12) return !!v; lastSaid[t + what] = now; v(S); return true; }

  return { WHO, add, Kit, face, drawFace, paint, direct, nerves, glint, escape, say };
})();
