/* Chapter 6, "Tucked in": it's midnight and it's snowing. Four veg tiptoe past his nose. He gets up without waking, and instead of
   catching them he tucks them in with a tea towel. */
SCENES.chapter6 = (() => {
  const T = { file: 0.9, stop: 3.95, rise: 3.9, walk: 5.1, there: 6.4, grab: 7.1, lift: 7.35, swing: 8.05, lay: 8.5, down: 9.15, pat: 9.55, leave: 10.45, back: 11.55, home: 12.15, top: 13.4 };
  const MID = 0.54, GAP = 0.094, BED = -0.85, CHIN = BED + 0.03; // the bed: its middle, how close they lie, and the line of their chins
  const W = 0.5, L = 0.226, NU = 40, NV = 24;                     // the towel, in metres and in threads
  const FOLDED = [MID, -1.01];
  const bedX = i => MID + (1.5 - i) * GAP;                       // carrot (0) leads, so he's furthest right; Shiitake (3) is last

  // ---- the line's path: along the board's back edge, down onto the counter, past his nose, to the towel ----
  const PATH = [[-0.36, -0.5, 1], [-0.1, -0.52, 1], [0.0, -0.69, 0], [0.2, -0.76, 0], [0.4, BED, 0], [bedX(0), BED, 0]];
  const LEN = PATH.slice(1).map((p, k) => Math.hypot(p[0] - PATH[k][0], p[1] - PATH[k][1])), ALL = LEN.reduce((a, b) => a + b, 0);
  function along(s) {
    s = clamp(s, 0, ALL); let k = 0; while (k < LEN.length - 1 && s > LEN[k]) s -= LEN[k++];
    const q = s / LEN[k], a = PATH[k], b = PATH[k + 1], h = a[2] === b[2] ? a[2] : 1 - smooth((q - 0.35) / 0.5);
    return [lerp(a[0], b[0], q), lerp(COUNTER + 0.002, BOARD.top + 0.004, h), lerp(a[1], b[1], q)];
  }
  // tiptoe: a step, a tiny wait, a step. The last step brings the carrot to the end of the path
  const STEP = 0.074, BEAT = 0.29;
  function tiptoe(t, i) {
    const n = (t - T.stop - i * 0.05) / BEAT, k = Math.min(0, Math.floor(n)), f = n >= 0 ? 0 : clamp((n - k) / 0.72, 0, 1);
    return { s: ALL - i * GAP + (n >= 0 ? 0 : k + smooth(f)) * STEP, up: Math.sin(f * Math.PI), foot: k % 2 ? 1 : -1 };
  }

  // ---- the towel ----
  const weave = () => ctex(512, 256, (x, w, h) => {
    x.fillStyle = '#3c549c'; x.fillRect(0, 0, w, h);
    for (let k = 0; k < w; k += 2) { x.fillStyle = k % 4 ? 'rgba(255,255,255,0.05)' : 'rgba(5,10,50,0.10)'; x.fillRect(k, 0, 1, h); }
    for (let k = 0; k < h; k += 2) { x.fillStyle = k % 4 ? 'rgba(255,255,255,0.05)' : 'rgba(5,10,50,0.10)'; x.fillRect(0, k, w, 1); }
    x.fillStyle = '#efe6d2'; // rows of little stitched crosses, and a stripe at each end
    for (let r = 0; r < 5; r++) for (let c = 0; c < 13; c++) { const cx = 20 + c * 39.3, cy = 52 + r * 38; x.fillRect(cx - 9, cy - 2, 18, 4); x.fillRect(cx - 2, cy - 9, 4, 18); }
    [12, 22, h - 26, h - 16].forEach((y, k) => x.fillRect(0, y, w, k % 3 ? 3 : 6));
  });
  function makeTowel() {
    const g = new THREE.PlaneGeometry(1, 1, NU, NV);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: weave(), roughness: 0.95, side: THREE.DoubleSide, envMapIntensity: 0.5 })); m.frustumCulled = false; return m;
  }
  const bump = (x, w) => { let b = 0; for (let i = 0; i < 4; i++) { const d = (x - bedX(i)) / 0.047; b = Math.max(b, Math.exp(-d * d) * w[i] * (i === 3 ? 0.85 : 1)); } return b; };
  // how high it lies at a distance s from their chins
  const belly = s => (s < 0.035 ? lerp(0.034, 0.047, smooth(s / 0.035)) : lerp(0.047, 0, smooth((s - 0.035) / 0.1)));
  // where every thread is. a, b: the corners he holds (his right, his left); open: unfolded 0..1; swing: hanging 0 to level 1; fall: 0..1; w: who's under it
  function shape(m, { a, b, open, swing, fall, w, t }) {
    const p = m.geometry.attributes.position, ds = L / NV;
    for (let i = 0; i <= NU; i++) {
      const u = i / NU, ex = Math.abs(u - 0.5) * 2;
      let hy = lerp(a.y, b.y, u) - Math.sin(u * Math.PI) * 0.022 * open, hz = lerp(a.z, b.z, u);
      const hx = lerp(a.x, b.x, u), fx = MID + (u - 0.5) * W;
      for (let j = 0; j <= NV; j++) {
        const v = j / NV, s = v * L;
        if (j) { const q = smooth(clamp(swing * 1.7 - v * 0.7, 0, 1)), an = lerp(-1.5, 0.25 - v * 0.5, q); hy += Math.sin(an) * ds; hz += Math.cos(an) * ds; }
        let x = hx, y = hy, z = hz + Math.sin(u * 17 + 1) * 0.009 * v * (1 - swing * 0.4);
        if (open < 1) { // folded in three one way and in half the other: six layers
          const pa = Math.min(2, Math.floor(v * 3)), f = v * 3 - pa, half = u > 0.5, layer = half ? 5 - pa : pa, k = smooth(clamp(open * 1.25 - (1 - v) * 0.1, 0, 1));
          const e = Math.min(f, 1 - f), round = e < 0.1 ? (0.1 - e) * 0.03 : 0;
          x = lerp((a.x + b.x) / 2 + ((half ? 2 - 2 * u : 2 * u) - 0.5) * 0.24, x, k);
          y = lerp(lerp(a.y, b.y, u) + 0.004 + layer * 0.0062 - 0.018 + round, y, k); z = lerp((a.z + b.z) / 2 + ((pa % 2 ? 1 - f : f) - 0.5) * 0.105, z, k);
        }
        if (fall > 0) {
          const k = clamp(fall * 1.45 - v * 0.2 - (1 - ex) * 0.25, 0, 1), e = k * k * (2.2 - 1.2 * k), B = bump(fx, w), flat = 1 - B;
          const crease = (Math.sin(fx * 74 + v * 2.2) * 0.5 + 0.5) * 0.006 * v + (Math.sin(fx * 31 - v * 5) * 0.5 + 0.5) * 0.005 * flat;
          const wy = COUNTER + 0.004 + B * belly(s) + crease, wz = CHIN + s + Math.sin(u * 7 + 0.6) * 0.006 - flat * 0.008 * (1 - v);
          x = lerp(x, fx + Math.sin(v * 5 + 1) * 0.004, e); y = lerp(y, wy, e); z = lerp(z, wz, e);
        }
        p.setXYZ(j * (NU + 1) + i, x, Math.max(y, COUNTER + 0.003), z);
      }
    }
    p.needsUpdate = true; m.geometry.computeVertexNormals();
  }
  // the two corners he holds, as he lifts it, throws it out over them and lowers it
  function corners(t) {
    const up = seg(t, T.lift, T.swing), out = seg(t, T.swing, T.lay), dn = seg(t, T.lay, T.down), half = lerp(0.12, W / 2, seg(t, T.lift + 0.1, T.swing));
    const y = lerp(lerp(lerp(COUNTER + 0.018, 1.24, up), 1.17, out), COUNTER + 0.02, dn), z = lerp(lerp(lerp(FOLDED[1], -1.0, up), -0.87, out), CHIN, dn);
    return [V(MID - half, y, z), V(MID + half, y, z)];
  }

  // a phone held upright shows him above and them below; a wide screen has to stand further back for the same
  const TALL = [
    [0, [1.18, 2.2, -1.75], [1.36, 2.42, -2.9], 34], [0.85, [1.16, 2.18, -1.7], [1.34, 2.4, -2.9], 34],
    [1.9, [0.24, 1.24, 0.06], [0.08, 1.03, -0.85], 38], [3.7, [0.5, 1.26, 0.1], [0.34, 1.06, -0.9], 40],
    [4.5, [0.5, 1.36, 0.26], [0.27, 1.22, -1.15], 44], [5.2, [0.52, 1.36, 0.24], [0.3, 1.22, -1.15], 44], [6.4, [0.6, 1.36, 0.02], [0.53, 1.23, -1.1], 40], [7.3, [0.58, 1.36, -0.08], [0.54, 1.2, -1.1], 39], [9.1, [0.57, 1.38, -0.06], [0.54, 1.15, -1.05], 39],
    [10.0, [0.57, 1.36, 0.0], [0.54, 1.1, -0.95], 37], [10.9, [0.55, 1.23, -0.24], [0.535, 1.06, -0.88], 38], [12.1, [0.55, 1.23, -0.22], [0.535, 1.06, -0.88], 38],
    [13.4, [0.25, 1.6, 0.7], [0.08, 1.0, -0.75], 42], [16, [0.2, 1.6, 0.8], [0, 1.0, -0.8], 42]];
  const WIDE = [
    [0, [1.18, 2.2, -1.75], [1.36, 2.42, -2.9], 34], [0.85, [1.16, 2.18, -1.7], [1.34, 2.4, -2.9], 34],
    [1.9, [0.24, 1.24, 0.06], [0.08, 1.03, -0.85], 38], [3.7, [0.5, 1.26, 0.1], [0.34, 1.06, -0.9], 40],
    [4.5, [0.5, 1.36, 0.26], [0.27, 1.22, -1.15], 44], [5.2, [0.52, 1.36, 0.24], [0.3, 1.22, -1.15], 44], [6.4, [0.58, 1.4, 0.3], [0.5, 1.25, -1.1], 40], [9.1, [0.56, 1.42, 0.24], [0.52, 1.22, -1.1], 39],
    [10.2, [0.56, 1.4, 0.2], [0.52, 1.19, -1.08], 39], [10.9, [0.55, 1.23, -0.24], [0.535, 1.0, -0.88], 38], [12.1, [0.55, 1.23, -0.22], [0.535, 1.0, -0.88], 38],
    [13.4, [0.25, 1.6, 0.7], [0.08, 1.0, -0.75], 42], [16, [0.2, 1.6, 0.8], [0, 1.0, -0.8], 42]];

  return {
    time: 'midnight', dur: 16, topFrom: T.top,
    get cam() { return innerWidth > innerHeight ? WIDE : TALL; },
    start(st) {
      K.crate.visible = false; seated();
      st.line = [cast(st, VEG.carrot, 6, 0), cast(st, VEG.cucumber, 5, 0), cast(st, VEG.lemon, 5, 1), cast(st, VEG.shiitake, 4, 0)];
      // it isn't a prop(): it stays on the counter, off to the side, while the camera goes down to the board
      st.towel = makeTowel(); st.towel.castShadow = st.towel.receiveShadow = true; st.group.add(st.towel);
      const [a, b] = corners(0); shape(st.towel, { a, b, open: 0, swing: 0, fall: 0, w: [0, 0, 0, 0], t: 0 });
      // their shadows on the counter, which is lower than the board
      const g = new THREE.PlaneGeometry(CELL(st) * 0.95, CELL(st) * 0.6).rotateX(-Math.PI / 2), m = new THREE.MeshBasicMaterial({ map: K.soft, color: 0x1a0c06, transparent: true, opacity: 0.65, depthWrite: false });
      st.under = st.line.map(() => { const s = prop(st, new THREE.Mesh(g, m)); s.castShadow = s.receiveShadow = false; s.renderOrder = 2; return s; });
      st.slot = st.line.map(v => v.k);
    },
    update(st, t, dt, snap) {
      const r = K.chef.root, line = st.line, carrot = line[0], shy = line[3];
      // ---- the clock comes to midnight ----
      const real = -K.hHand.rotation.z - (K.clockSpin || 0), hour = 12 - 0.42 * (1 - seg(t, 0.0, 0.95));
      K.clockSpin = (hour / 12) * Math.PI * 2 - real;
      if (t > 0.9) st.once('twelve', () => { if (window.Sfx) [0, 0.75, 1.5].forEach(d => { Sfx.tone(523, 521, 1.1, 'sine', 0.09, d); Sfx.tone(1047, 1044, 0.6, 'sine', 0.03, d); }); });

      // ---- the chef ----
      let p;
      if (t < T.rise) { p = napPose(t); snores(st, t); }
      else if (t < T.walk) { snores(st, t); // up he comes, eyes shut
        const q = seg(t, T.rise + 0.45, T.walk - 0.15), n = ROOM.nap; r.position.set(lerp(n.x, -0.05, q), lerp(n.y, 0, q), lerp(n.z, SZ, q)); r.rotation.y = 0;
        p = q < 0.12 ? sitUp(t, seg(t, T.rise, T.rise + 0.45), 0, 'sleep') : { ...stand(t), face: 'sleep' }; p.sleep = true;
      } else if (t < T.leave) {
        const w = walkTo([[T.walk, -0.05, SZ], [T.there, MID, SZ]], t); if (t > T.there - 0.1) w.heading = 0;
        place(st, w, dt); r.position.z = lerp(SZ, -1.33, seg(t, T.there, T.grab)); p = w.walking ? walkPose(w) : stand(t);
      } else if (t < T.back) { const w = walkTo([[T.leave, MID, -1.33], [T.leave + 0.15, MID, SZ], [T.back, -0.05, SZ]], t); place(st, w, dt); p = walkPose(w); }
      else p = dropOff(t, T.back, [-0.05, SZ], 0.9);
      if (t >= T.rise && t < T.back) {
        if (t > T.walk) snores(st, t);
        p.face = 'sleep'; r.updateMatrixWorld(true);
        // arms held out in front, swaying
        const sway = Math.sin(t * 2.6), out = seg(t, T.rise + 0.4, T.walk - 0.2) * (1 - seg(t, T.there + 0.1, T.grab - 0.05)) + seg(t, T.leave, T.leave + 0.4) * (1 - seg(t, T.back - 0.35, T.back));
        const ahead = s => r.localToWorld(V(s * 0.17 + sway * 0.02, 1.27 + s * sway * 0.02, 0.5));
        const [a, b] = corners(t), high = seg(t, T.lift, T.swing) * (1 - seg(t, T.lay, T.down)), grip = (c, side) => c.clone().add(V(side * 0.012, lerp(0.05, -0.01, high), lerp(-0.05, -0.085, high))), tend = seg(t, T.there + 0.1, T.grab) * (1 - seg(t, T.down + 0.05, T.down + 0.4));
        const PAT = shy.s.position.clone().add(V(-0.035, 0.135 + Math.abs(Math.cos((clamp(t, T.pat, T.pat + 0.7) - T.pat) / 0.35 * Math.PI)) * 0.035, -0.095));
        const pat = seg(t, T.down + 0.05, T.pat) * (1 - seg(t, T.pat + 0.62, T.leave));
        p.left = ahead(1).lerp(grip(b, 1), t < T.leave ? seg(t, T.there + 0.1, T.grab) : 0);
        p.right = ahead(-1).lerp(grip(a, -1), t < T.leave ? seg(t, T.there + 0.1, T.grab) : 0).lerp(PAT, t < T.leave ? seg(t, T.down + 0.05, T.pat) : 0);
        p.hold = Math.max(out, tend, pat);
        p.lean = 0.3 * Math.max(seg(t, T.there + 0.1, T.grab) * (1 - seg(t, T.lift, T.swing)), seg(t, T.lay - 0.1, T.down) * (1 - seg(t, T.pat + 0.6, T.leave)));
        p.look = [sway * 0.05, 0.1 + p.lean * 0.6, sway * 0.09];
      }

      // ---- the towel ----
      const w = line.map((_, i) => 1 - seg(t, T.home + i * 0.13 + 0.05, T.home + i * 0.13 + 0.45));
      if (st.skipped) st.towel.visible = false;
      else if (t > T.grab - 0.1) {
        const [a, b] = corners(t), breath = w.map((k, i) => k * (1 + Math.sin(t * 2.4 + i * 1.3) * 0.045));
        shape(st.towel, { a, b, open: clamp((t - T.lift - 0.05) / (T.swing - T.lift - 0.05), 0, 1), swing: clamp((t - T.swing + 0.1) / (T.lay - T.swing + 0.15), 0, 1), fall: clamp((t - T.lay) / (T.down + 0.1 - T.lay), 0, 1), w: breath, t });
      }

      // ---- the four ----
      if (t < T.top) {
        line.forEach((v, i) => {
          const q = tiptoe(t, i), at = along(q.s), H = v.home; let a = { x: at[0] - H.x, y: at[1] - H.y, z: at[2] - H.z };
          const t0 = T.home + i * 0.13, bed = { ...a, y: a.y + (v === shy ? 0.014 : 0) }; // Shiitake's face is low down, so he sits up a little in bed
          a.y += q.up * 0.022; a.rot = q.up * q.foot * -0.09; a.sy = 1 + q.up * 0.07; a.sx = 1 - q.up * 0.04;
          if (t > T.stop + 0.3) { // frozen, then trembling, then tucked in
            const fear = seg(t, 4.3, 4.6) * (1 - seg(t, T.down - 0.2, T.down + 0.2)); a.x += reduced ? 0 : Math.sin(t * 52 + i * 2) * 0.0016 * fear;
            const duck = seg(t, T.there + 0.1, T.grab) * (1 - seg(t, T.lift + 0.1, T.swing)) + seg(t, T.lay, T.lay + 0.25) * (1 - seg(t, T.down, T.down + 0.3)); a.sy = 1 - duck * 0.13; a.sx = 1 + duck * 0.08;
          }
          if (v === shy) { a.y += 0.014 * seg(t, T.lay, T.down); const pt = clamp((t - T.pat) / 0.7, 0, 1), press = pt > 0 && pt < 1 ? Math.pow(Math.sin(pt * 2 * Math.PI), 2) : 0; a.sy = (a.sy || 1) - press * 0.12; a.sx = (a.sx || 1) + press * 0.07; }
          // they look at each other: the outer ones lean in, then one after another they settle
          const warm = seg(t, T.leave + 0.1 + i * 0.12, T.leave + 0.5 + i * 0.12) * (1 - seg(t, t0 - 0.2, t0)); if (warm) a.rot += [0.24, -0.2, 0.2, -0.24][i] * warm, a.x += [-0.008, 0.008, -0.004, -0.004][i] * warm;
          if (t > t0) { const j = hops(t, t0, t0 + 0.8, [bed.x, bed.y, bed.z], [0, 0, 0], 2, 0.1); a = { ...j, rot: 0 }; }
          act(st, v, a);
          // the board's own shadow for them would float above the counter, so they get one that lies on it
          const off = v.s.position.z < -0.6 || at[1] < BOARD.top - 0.003 && t < t0 + 0.4, sh = st.under[i];
          v.k = off ? 1e6 : st.slot[i]; if (off) { M4.makeScale(0.0001, 1, 0.0001); st.blobs.setMatrixAt(st.slot[i], M4); }
          const lift = Math.max(0, v.s.position.y - COUNTER - 0.002); sh.visible = off && t < T.down - 0.2; sh.position.set(v.s.position.x, COUNTER + 0.0015, v.s.position.z + 0.004); sh.scale.setScalar(Math.max(0.01, 1 - lift * 6));
        });
      } else line.forEach((v, i) => { v.k = st.slot[i]; });
      const step = Math.floor((t - T.stop) / BEAT); if (t > 1.2 && t < T.stop && step !== st.lastTip) { st.lastTip = step; if (!st.skipped && window.Sfx) Sfx.tone(step % 2 ? 392 : 440, 330, 0.06, 'triangle', 0.04); }

      // ---- how everyone feels about it ----
      st.once('off we go', () => { line.forEach(v => st.setMood(v, 'scared')); st.setMood(carrot, 'hope'); });
      if (t > 4.25) st.once('he is up', () => { mood(st, 'shock'); sfx('eep'); K.bubble('!', over(line[1], 0.1), 1.2, 0.14); });
      if (t > T.there + 0.35) st.once('this is it', () => line.forEach(v => st.setMood(v, 'squeeze')));
      if (t > T.lift) st.once('cloth', () => { if (window.Sfx) Sfx.noise(0.3, 900, 500, 0.05, 0, 0.7); });
      if (t > T.swing) st.once('whoosh', () => { if (window.Sfx) Sfx.noise(0.7, 500, 1100, 0.07, 0, 0.6); });
      if (t > T.down + 0.12) st.once('oh', () => { [carrot, line[1], line[2]].forEach(v => st.setMood(v, 'shock')); });
      if (t > T.pat) st.once('pat', () => { if (window.Sfx) [0.17, 0.52].forEach(d => Sfx.tone(220, 165, 0.09, 'sine', 0.09, d)); });
      if (t > T.pat + 0.5) st.once('touched', () => { st.setMood(shy, 'hope'); });
      if (t > T.leave) st.once('all touched', () => { mood(st, 'hope'); if (window.Sfx) [523, 659, 784].forEach((f, k) => Sfx.tone(f, f, 0.5, 'sine', 0.05, k * 0.13)); });
      if (t > T.leave + 0.75) st.once('sleepy', () => { st.setMood(shy, 'squeeze'); K.bubble('z', over(shy, 0.09), 1.5, 0.07); });
      if (t > T.home - 0.1) st.once('bedtime', () => st.setMood(shy, 'hope'));
      line.forEach((v, i) => { if (t > T.home + i * 0.13 + 0.78) st.once('home' + i, () => sfx('land')); });
      if (t > T.back + 1.7) snores(st, t);
      K.chef.pose(p, t, dt, snap); return 0;
    },
    end() { K.clockSpin = 0; },
  };
})();
