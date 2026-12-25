/* ===== Eggplant: a faded star of the stage. Slow, grand and heavy-lidded, faints beautifully, and always checks that it was admired. ===== */
(() => {
  const K = Cast.Kit, { TAU, INK, smooth, part } = K;
  const GLOVE = '#b27fe0', LILAC = '#dcbcf4'; // a mitten, and the eyeshadow that makes ink readable on dark purple
  const EX = 0.25, EY = -0.04, SHOULDER = 0.62;
  const mix = (a, b, q) => a + (b - a) * q;
  const bump = (q, a, b, c, d) => smooth(part(q, a, b)) * (1 - smooth(part(q, c, d))); // up between a and b, down between c and d

  // ---------- the face ----------
  // Painted lids: pale shadow behind the eye, and a flick of lash at the outer corner.
  function shadow(c, k, o = {}) {
    const m = o.size || 1;
    c.fillStyle = LILAC;
    [-1, 1].forEach(s => {
      if (o.side && o.side !== s) return;
      c.beginPath(); c.ellipse((s * EX + (o.dx || 0)) * k, (EY - 0.03 + (o.dy || 0)) * k, 0.2 * k * m, 0.215 * k * m, 0, 0, TAU); c.fill();
    });
  }
  // y: where the lash leaves the eye, up: how far it flicks (minus droops)
  function lash(c, k, y = 0, up = 0.07, o = {}) {
    c.strokeStyle = INK; c.lineWidth = 0.055 * k; c.lineCap = 'round';
    [-1, 1].forEach(s => {
      if (o.side && o.side !== s) return;
      const x = s * (EX + 0.16) + (o.dx || 0), yy = EY + y + (o.dy || 0);
      c.beginPath(); c.moveTo((x - s * 0.02) * k, yy * k); c.quadraticCurveTo((x + s * 0.06) * k, yy * k, (x + s * 0.1) * k, (yy - up) * k); c.stroke();
    });
  }
  // brows with a pale edge
  function brows(c, k, inn, out, o = {}) {
    c.save(); c.translate(0, -0.045 * k); // a touch higher than most, to clear the eyeshadow
    c.strokeStyle = 'rgba(220,188,244,0.6)'; c.lineWidth = 0.11 * k; c.lineCap = 'round';
    [-1, 1].forEach(s => {
      if (o.side && o.side !== s) return;
      c.beginPath(); c.moveTo(s * (EX + 0.13) * k, (EY - out) * k); c.quadraticCurveTo(s * EX * k, (EY - (inn + out) / 2 - (o.arch || 0)) * k, s * (EX - 0.1) * k, (EY - inn) * k); c.stroke();
    });
    K.brows(c, k, inn, out, { weight: 1.1, ...o }); c.restore();
  }
  const lidded = (c, k, f, o = {}) => { // the usual look: glossy eyes under heavy lids
    shadow(c, k, o); K.eyes(c, k, { lx: f.lx, ly: f.ly, blink: f.blink, lid: 0.3, slant: -0.25, ...o });
    if ((f.blink || 0) < 0.5) lash(c, k, -0.195 + (o.lid == null ? 0.3 : o.lid) * 0.39 + 0.03, 0.04, o);
  };
  const closed = (c, k, o = {}) => { shadow(c, k, o); K.shut(c, k, 'rest', { dy: 0.03, ...o }); lash(c, k, 0.06, -0.03, o); };
  const staring = (c, k, o = {}) => { shadow(c, k, { size: 1.12, ...o }); K.wide(c, k, o); };
  const tears = (c, k, f) => {
    if (f.tear) { const p = (f.t * 0.4) % 1; K.drop(c, -0.4 * k, (0.08 + p * 0.3) * k, 0.055 * k, 1 - p * 0.6); }
    if (f.sweat) K.drop(c, 0.55 * k, -0.24 * k, 0.065 * k, 0.95);
  };

  const faces = {
    // at rest: weary lids, tragic brows, a trembling lip
    scared(c, k, f) {
      const j = (f.wob || 0) * Math.sin(f.t * 47) * 0.012 * k;
      K.blush(c, k, 6); c.save(); c.translate(j, 0); lidded(c, k, f, { water: 1, size: 1.08, lid: 0.26 }); c.restore();
      brows(c, k, 0.4, 0.24); K.mouth(c, k, 'wavy', { t: f.t, w: 0.85, dy: 0.02 }); tears(c, k, f);
    },
    shock(c, k, f) {
      K.blush(c, k, 6); staring(c, k, { lx: (f.lx || 0) * 0.4, ly: (f.ly || 0) * 0.4, size: 1.08 }); lash(c, k, -0.12, 0.07);
      brows(c, k, 0.36, 0.28, { arch: 0.06 }); K.mouth(c, k, 'o', { open: 1.15, dy: 0.04 });
    },
    squeeze(c, k, f) { K.blush(c, k, 6); shadow(c, k); K.shut(c, k, 'tight'); brows(c, k, 0.36, 0.25); K.mouth(c, k, 'wavy', { t: f.t, dy: 0.02 }); },
    // playing dead, with one peek now and then in case anyone is watching
    freeze(c, k, f) {
      const peek = (f.t * 0.45 + (f.seed || 0)) % 1 > 0.78;
      K.blush(c, k, 6);
      if (peek) { closed(c, k, { side: -1 }); staring(c, k, { side: 1, squint: 0.25, lx: Math.sin(f.t * 5) }); brows(c, k, 0.3, 0.3, { side: 1, arch: 0.06 }); }
      else closed(c, k);
      K.mouth(c, k, 'pout', { dy: 0.02 });
    },
    phew(c, k) { K.blush(c, k, 6); closed(c, k); brows(c, k, 0.36, 0.26); K.mouth(c, k, 'o', { open: 0.65, w: 0.8 }); },
    hope(c, k, f) {
      K.blush(c, k, 6, 1.15); shadow(c, k, { size: 1.08 }); K.eyes(c, k, { star: 1, size: 1.08, lx: f.lx, ly: -0.7, blink: f.blink }); lash(c, k, -0.1, 0.07);
      brows(c, k, 0.4, 0.28, { arch: 0.03 }); K.mouth(c, k, 'smile', { dy: 0.02 });
    },
    happy(c, k) { K.blush(c, k, 6, 1.25); shadow(c, k); K.shut(c, k, 'happy'); lash(c, k, 0.03, 0.05); K.mouth(c, k, 'grin', { open: 1 }); },
    sleep(c, k) { K.blush(c, k, 6); closed(c, k); K.mouth(c, k, 'o', { open: 0.45, w: 0.7 }); },
    // slips into this now and then: a sideways glance down the nose. Did anyone see that?
    hide(c, k, f) {
      const look = Math.sin(f.t * 0.9 + (f.seed || 0)) > 0 ? 1 : -1;
      K.blush(c, k, 6); staring(c, k, { lx: look, ly: 0.2, squint: 0.3, pupil: 1.25 }); lash(c, k, -0.06, 0.05);
      brows(c, k, 0.36, 0.26); K.mouth(c, k, 'pout', { dx: look * 0.03, dy: 0.02 });
    },
  };

  // ---------- arms and props ----------
  // An arm from the side of the body (s: -1 left, 1 right) to a hand at x, y. It grows out of the body with w, and has a pale edge so it shows on purple.
  function arm(c, r, f, s, x, y, bend = 0, y0 = 0.3) {
    const w = f.w; if (w < 0.04) return;
    const x0 = s * SHOULDER, x1 = mix(x0, x, w), y1 = mix(y0, y, w);
    const mx = (x0 + x1) / 2 - (y1 - y0) * bend, my = (y0 + y1) / 2 + (x1 - x0) * bend;
    c.save(); c.globalAlpha *= Math.min(1, w * 2.5);
    c.strokeStyle = LILAC; c.lineCap = 'round'; c.lineWidth = 0.22 * r; c.beginPath(); c.moveTo(x0 * r, y0 * r); c.quadraticCurveTo(mx * r, my * r, x1 * r, y1 * r); c.stroke();
    K.arm(c, r, x0, y0, x1, y1, GLOVE, bend); c.restore();
  }
  function twinkle(c, r, x, y, s, turn = 0) {
    if (s < 0.02) return;
    c.save(); c.translate(x * r, y * r); c.rotate(turn); c.fillStyle = '#fffbe2'; Art.star(c, 0, 0, s * r, s * r * 0.2); c.restore();
  }
  // one flat leaf pointing up from 0,0 (Art.leaf without the shading, which is slow to draw while it flutters)
  function leaf(c, len, wid) {
    c.lineJoin = c.lineCap = 'round'; c.fillStyle = '#84c955'; c.strokeStyle = '#2f5a22'; c.lineWidth = len * 0.08;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(wid, -len * 0.5, 0, -len); c.quadraticCurveTo(-wid, -len * 0.5, 0, 0); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = len * 0.045; c.beginPath(); c.moveTo(0, -len * 0.12); c.lineTo(0, -len * 0.8); c.stroke();
  }
  // a pale flower
  function lily(c, r, x, y, s) {
    if (s < 0.02) return;
    c.save(); c.translate(x * r, y * r); c.scale(s * r, s * r); c.fillStyle = '#fff'; c.strokeStyle = '#b79ac9'; c.lineWidth = 0.16;
    for (let i = 0; i < 5; i++) { c.rotate(TAU / 5); c.beginPath(); c.ellipse(0, -0.6, 0.36, 0.55, 0, 0, TAU); c.stroke(); c.fill(); }
    c.fillStyle = '#ffd24d'; c.beginPath(); c.arc(0, 0, 0.32, 0, TAU); c.fill(); c.restore();
  }

  // ---------- idles ----------
  // The swoon: hand to brow, a slow topple, then one eye opens to see how it went.
  const swoon = {
    dur: 2.8,
    lean: q => bump(q, 0.16, 0.42, 0.84, 0.97),
    pose(f) { const l = swoon.lean(f.q), up = bump(f.q, 0, 0.12, 0.16, 0.3); return { rot: -0.42 * l + 0.07 * up, x: 0.3 * l, sy: 1 + 0.05 * up, sx: 1 - 0.03 * up }; },
    face(c, k, f) {
      const q = f.q; if (q < 0.1 || q > 0.94) return false;
      K.blush(c, k, 6, 1.1);
      if (q > 0.58 && q < 0.86) { closed(c, k, { side: -1 }); staring(c, k, { side: 1, size: 1.1, lx: q < 0.72 ? 1 : -1, ly: 0.1, pupil: 1.3 }); brows(c, k, 0.32, 0.32, { side: 1, arch: 0.08 }); K.mouth(c, k, 'smirk', { dy: 0.01 }); }
      else { closed(c, k); brows(c, k, 0.4, 0.24, { side: 1 }); K.mouth(c, k, 'o', { open: 0.9, dy: 0.02 }); }
    },
    front(c, r, f) {
      const up = smooth(part(f.q, 0, 0.16)) * (1 - smooth(part(f.q, 0.88, 1))), l = swoon.lean(f.q);
      arm(c, r, f, 1, mix(0.8, 0.98, l), mix(0.45, 0.02, l), -0.15);
      arm(c, r, f, -1, mix(-0.8, -0.16, up), mix(0.4, -0.06, up), 0.45);
    },
  };

  // The fan: a leaf from its own cap, plucked, fluttered and put back.
  const fan = {
    dur: 2.6,
    out: q => bump(q, 0.1, 0.26, 0.8, 0.94),
    pose(f) { const o = fan.out(f.q); return { rot: -0.09 * o + Math.sin(f.a * 3) * 0.02 * o, sy: 1 + 0.02 * Math.sin(f.a * 5) }; },
    face(c, k, f) {
      K.blush(c, k, 6, 1.35); lidded(c, k, { lx: 0.4, ly: -0.6 }, { lid: 0.5, slant: -0.15 });
      brows(c, k, 0.4, 0.25); K.mouth(c, k, 'o', { open: 0.7 + 0.2 * Math.sin(f.a * 5), dy: 0.02 });
    },
    front(c, r, f) {
      const o = fan.out(f.q), flap = Math.sin(f.a * 15) * o, x = mix(0.3, 0.84, o), y = mix(-0.5, 0.42, o);
      c.save(); c.translate(x * r, y * r); c.rotate(mix(0.5, 0.05, o) + flap * 0.34); leaf(c, r * mix(0.3, 0.95, o) * f.w, r * mix(0.12, 0.52, o)); c.restore();
      arm(c, r, f, 1, x, y, -0.3);
    },
  };

  // The buff: polishes its cheek till it gleams, admires it, then meets its own worried eyes in the shine.
  const buff = {
    dur: 2.8,
    pose(f) { const rub = bump(f.q, 0.05, 0.12, 0.36, 0.42), o = bump(f.q, 0.62, 0.68, 0.9, 1); return { rot: Math.sin(f.a * 16) * 0.03 * rub + 0.12 * o, sy: 1 + 0.04 * bump(f.q, 0.4, 0.48, 0.6, 0.66) }; },
    face(c, k, f) {
      const q = f.q; K.blush(c, k, 6);
      if (q < 0.4) { lidded(c, k, { lx: -1, ly: 0.8 }, { lid: 0.42, slant: 0 }); brows(c, k, 0.28, 0.28); K.mouth(c, k, 'pout', { dx: -0.03 }); }
      else if (q < 0.64) { closed(c, k); brows(c, k, 0.3, 0.32, { arch: 0.07 }); K.mouth(c, k, 'smirk', { w: 1.2 }); }
      else { c.translate(0.2 * k * bump(q, 0.64, 0.7, 0.92, 1), 0); staring(c, k, { lx: -1, ly: 0.3, size: 1.08 }); brows(c, k, 0.42, 0.26); K.mouth(c, k, 'wavy', { t: f.t * 2, dy: 0.02 }); }
    },
    front(c, r, f) {
      const rub = 1 - smooth(part(f.q, 0.36, 0.44)), g = bump(f.q, 0.38, 0.46, 0.6, 0.7), a = f.a * 16;
      const x = mix(-0.86, -0.6 + Math.cos(a) * 0.12, rub), y = mix(0.62, 0.4 + Math.sin(a) * 0.2, rub);
      if (rub > 0.02) { // a silk handkerchief
        c.save(); c.translate(x * r, y * r); c.rotate(Math.sin(a) * 0.35); c.scale(rub * f.w * r, rub * f.w * r);
        c.fillStyle = '#fff6e6'; c.strokeStyle = '#c9a98c'; c.lineWidth = 0.05; Art.rr(c, -0.24, -0.2, 0.48, 0.46, 0.1); c.fill(); c.stroke(); c.restore();
      }
      const m = bump(f.q, 0.62, 0.7, 0.92, 1) * f.w;
      if (m > 0.02) { // the shine, with a small worried face looking back
        c.save(); c.translate(-0.5 * r, 0.32 * r); c.rotate(0.18); c.scale(m, m);
        c.fillStyle = '#d6b0f3'; c.beginPath(); c.ellipse(0, 0, 0.24 * r, 0.36 * r, 0, 0, TAU); c.fill();
        staring(c, 0.4 * r, { lx: 1, size: 1.25, pupil: 1.6 }); K.mouth(c, 0.42 * r, 'frown', { dy: 0.1 }); c.restore();
      }
      arm(c, r, f, -1, mix(x, -1.05, m), mix(y, 0.5, m), mix(0.3, 0.1, m), mix(0.3, 0.72, m));
      twinkle(c, r, -0.52, 0.06, 0.52 * g, f.a * 0.8); twinkle(c, r, 0.5, -0.1, 0.26 * bump(f.q, 0.44, 0.52, 0.58, 0.66), -f.a);
    },
  };

  // ---------- reactions ----------
  const on = {
    // the knife glints: arms flung up, then clutched to the heart as it sinks
    knife: {
      dur: 1.9,
      pose(f) { const up = bump(f.q, 0, 0.12, 0.3, 0.45), low = bump(f.q, 0.32, 0.5, 0.85, 1); return { rot: -0.14 * up + 0.05 * low * Math.sin(f.a * 30), sy: 1 + 0.07 * up - 0.14 * low, sx: 1 - 0.04 * up + 0.07 * low }; },
      face(c, k, f) { if (f.q < 0.36) return faces.shock(c, k, f); K.blush(c, k, 6); shadow(c, k); K.shut(c, k, 'tight'); brows(c, k, 0.42, 0.24); K.mouth(c, k, 'frown', { dy: -0.02 }); },
      front(c, r, f) {
        const up = smooth(part(f.q, 0, 0.12)), to = smooth(part(f.q, 0.3, 0.45));
        [-1, 1].forEach(s => arm(c, r, f, s, mix(s * mix(0.8, 1.0, up), s * 0.13, to), mix(mix(0.4, -0.42, up), 0.88, to), s * mix(-0.15, 0.1, to), mix(0.3, 0.68, to)));
      },
    },
    // picked out by a finger: the spotlight at last, and terrible stage fright
    picked: {
      dur: 0.5,
      pose(f) { const p = smooth(f.q); return { sy: 1 + 0.06 * p, sx: 1 - 0.03 * p, rot: 0.05 * Math.sin(f.a * 2.2) * p }; },
      face(c, k, f) { K.blush(c, k, 6, 1.2); staring(c, k, { size: 1.12, lx: Math.sin(f.a * 3.2), ly: 0.1 }); lash(c, k, -0.1, 0.07); brows(c, k, 0.42, 0.28); K.mouth(c, k, 'teeth', { t: f.t * 0.6, w: 0.95, dy: 0.03 }); },
      back(c, r, f) {
        const g = f.w; c.globalAlpha *= 0.75 * g; c.fillStyle = '#fff3b8'; c.beginPath(); c.moveTo(-0.3 * r, -1.35 * r); c.lineTo(0.3 * r, -1.35 * r); c.lineTo(1.1 * r, 0.9 * r); c.lineTo(-1.1 * r, 0.9 * r); c.closePath(); c.fill();
        c.beginPath(); c.ellipse(0, 0.9 * r, 1.1 * r, 0.24 * r, 0, 0, TAU); c.fill();
      },
      front(c, r, f) { const p = smooth(f.q), j = Math.sin(f.a * 34) * 0.012; arm(c, r, f, 1, mix(0.8, 1.02, p), mix(0.4, -0.38, p) + j, -0.2); arm(c, r, f, -1, mix(-0.8, -1.02, p), mix(0.4, -0.38, p) - j, 0.2); },
    },
    // a neighbour has gone: a gasp behind the hand
    bumped: {
      dur: 0.22,
      pose(f) { const p = smooth(f.q); return { rot: 0.13 * p, sy: 1 + 0.04 * p }; },
      face(c, k, f) { K.blush(c, k, 6); staring(c, k, { size: 1.12, lx: -0.8, ly: 0 }); brows(c, k, 0.36, 0.3, { arch: 0.07 }); K.mouth(c, k, 'o', { open: 1.2, dy: 0.05 }); },
      front(c, r, f) { const p = smooth(f.q); arm(c, r, f, 1, mix(0.8, 0.06, p), mix(0.5, 0.7, p), 0.1, 0.62); },
    },
    // the chef is awake: laid out in state, holding one flower. One peek now and then.
    hush: {
      dur: 0.7,
      pose(f) { const p = smooth(f.q); return { rot: -1.12 * p, x: 0.8 * p, y: -0.22 * p }; },
      mood: 'freeze',
      front(c, r, f) {
        const p = smooth(f.q), x = mix(0.8, 0.6, p), y = mix(0.4, 0.66, p), g = smooth(part(f.q, 0.45, 1)) * f.w;
        if (g > 0.02) { // the stalk is tilted against the lean, so the flower stands straight up from its chest
          const fx = x + 0.62 * g, fy = y - 0.3 * g;
          c.strokeStyle = '#3e7a2a'; c.lineWidth = 0.09 * r; c.lineCap = 'round'; c.beginPath(); c.moveTo(x * r, y * r); c.lineTo(fx * r, fy * r); c.stroke();
          lily(c, r, fx, fy, 0.27 * g);
        }
        arm(c, r, f, 1, x, y, -0.5, 0.25);
      },
    },
    // asleep again: the back of the hand across the brow, and a long sigh
    phew: {
      dur: 0.6,
      pose(f) { const p = smooth(f.q); return { sy: 1 + 0.05 * bump(f.q, 0, 0.3, 0.35, 0.8) - 0.07 * p, sx: 1 + 0.04 * p, rot: 0.06 * p }; },
      mood: 'phew',
      front(c, r, f) {
        const p = smooth(part(f.q, 0.25, 1)); arm(c, r, f, 1, mix(-0.2, 0.66, p), mix(-0.04, -0.2, p), -0.45); 
        K.drop(c, 0.95 * r, (-0.3 + 0.2 * p) * r, 0.13 * r * p);
        K.puff(c, (-0.2 - 0.65 * p) * r, (0.68 - 0.05 * p) * r, 0.24 * r * p, 1.1 - p * 0.3);
      },
    },
    // could this be its cue? A hand to the heart, the other reaching for the lights
    hope: {
      dur: 0.5,
      pose(f) { const p = smooth(f.q); return { rot: Math.sin(f.a * 2.6) * 0.1 * p, sy: 1 + 0.03 * p }; },
      mood: 'hope',
      front(c, r, f) { const p = smooth(f.q); arm(c, r, f, -1, mix(-0.8, -0.1, p), mix(0.5, 0.88, p), -0.1, 0.62); arm(c, r, f, 1, mix(0.85, 0.98, p), mix(0.5, -0.4, p), -0.2); },
    },
  };

  // ---------- the escape: a deep bow, then a waltz off into the wings ----------
  const BOW = 0.75, TURN = 0.92; // seconds for the bow, and for one turn of the waltz
  // which way it is facing: 0 is towards us. It turns its back quickly and lingers on the audience.
  const waltz = f => { const th = (f.fly ? smooth(f.q) : Math.max(0, f.tt - BOW) / TURN) * TAU; return th - 0.6 * Math.sin(th); };
  const bow = f => (f.fly ? 0 : bump(f.tt, 0.05, 0.3, 0.5, BOW));
  // in the bow one arm sweeps across the waist and the other out behind; in the waltz both are held out, rising and falling
  function hands(c, r, f, front) {
    if (front !== (!f.fly && f.tt < BOW)) return;
    const b = bow(f), open = f.fly ? 1 : smooth(part(f.tt, BOW - 0.2, BOW + 0.15)), sway = Math.sin(waltz(f)) * 0.22;
    arm(c, r, f, -1, mix(mix(-0.85, -1.05, b), -1.08, open), mix(mix(0.4, -0.3, b), 0.05 + sway, open), 0.2);
    arm(c, r, f, 1, mix(mix(0.85, -0.05, b), 1.04, open), mix(mix(0.4, 0.84, b), -0.25 - sway, open), -0.15, mix(0.3, 0.6, b));
  }
  const escape = {
    dur: 2.6,
    run(f) {
      const g = Math.max(0, f.tt - BOW), b = bow(f), go = smooth(g / 0.5), th = g / TURN * TAU; // rise and fall once a turn
      return { x: 0.12 * b + go * g * 4.6, y: 0.05 * b - Math.abs(Math.sin(th / 2)) * 0.28 * go, rot: 0.55 * b + Math.sin(th) * 0.13 * go, sy: 1 - 0.1 * b, sx: 1 + 0.04 * b, shadow: true };
    },
    fly: f => ({ rot: Math.sin(f.q * Math.PI) * 0.3 }),
    trail: { kind: 'spark', every: 0.09, x: -0.5, y: 0.7, col: null },
    back(c, r, f) { 
      hands(c, r, f, false); if (f.fly) return;
      c.rotate(-0.55 * bow(f)); K.legs(c, r, f.tt * 9, GLOVE, { stride: 0.3 * smooth(part(f.tt, BOW, BOW + 0.3)) }); // feet stay put in the bow
    },
    // it is round, so the face slides across the front as it turns, and is out of sight behind
    face(c, k, f) {
      const th = waltz(f), side = Math.cos(th); if (side < 0.15) return;
      c.globalAlpha *= smooth(part(side, 0.15, 0.55));
      c.translate(Math.sin(th) * 0.55 * k, 0); c.scale(side, 1);
      if (bow(f) > 0.4) { K.blush(c, k, 6, 1.25); closed(c, k); K.mouth(c, k, 'smile', { w: 1.2 }); } else faces.happy(c, k, f);
    },
    front(c, r, f) { hands(c, r, f, true); },
  };

  Cast.add(6, {
    fear: 'hide', faces, idles: [swoon, fan, buff], on, escape,
    voice: {
      eep: S => { S.tone(392, 262, 0.3, 'sine', 0.075); }, // a sinking "ohh"
      yay: S => { S.tone(262, 330, 0.17, 'sine', 0.07); S.tone(330, 392, 0.28, 'sine', 0.08, 0.15); }, // "la-laaa"
    },
  });
})();
