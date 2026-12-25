/* Chapter 3, "The hand": no customers at lunch. He drops off, his hand flops onto the board, and a tiny furious radish takes it on. */
SCENES.chapter3 = (() => {
  // [[t, a, b, ...], ...]: ease from one row to the next
  const track = (keys, t) => {
    let k = 0; while (k < keys.length - 2 && t > keys[k + 1][0]) k++;
    const a = keys[k], b = keys[k + 1], q = seg(t, a[0], b[0]); return a.slice(1).map((v, i) => lerp(v, b[i + 1], q));
  };
  const FLOP = 3.75, HIT = 8.15, PAT = 10.2, TOP = 13.6;
  // his right wrist (x, y, z), and how far the hand hangs down from it
  const HAND = [
    [2.5, -0.3, 0.985, -0.9, 0.1], [3.1, -0.14, 0.99, -0.86, 0.1], [3.5, -0.02, 1.09, -0.74, 0.6], [FLOP, 0, 0.978, -0.665, 0.1], [3.87, 0, 0.99, -0.665, -0.2], [4.0, 0, 0.978, -0.665, 0.1],
    [9.5, 0, 0.978, -0.665, 0.1], [9.92, 0.005, 1.12, -0.66, 0.2], [PAT, 0.005, 1.112, -0.652, 0.08], [12.1, 0.005, 1.112, -0.652, 0.08], [12.5, 0, 1.09, -0.7, 0.3], [13.1, -0.05, 0.965, -0.87, 0.1], [20, -0.05, 0.965, -0.87, 0.1],
  ];
  const PATS = [PAT, PAT + 0.55, PAT + 1.1]; // each pat comes down at this moment, then lifts
  const press = t => (t < PAT - 0.2 || t > 12.2 ? 0 : t > 11.75 ? 1 - seg(t, 11.75, 12.1) : t > PATS[2] ? 1 : PATS.reduce((m, p) => Math.max(m, 1 - Math.abs(t - p) / 0.26), 0));
  // point his hand from the wrist, palm down: `hang` radians below level, blended in by k (a bone is only rewritten when it moves, so the old turn is put back first)
  const HM = new THREE.Matrix4();
  function wrist(st, hang, side, k) {
    const H = K.chef.B.RightHand, w = H.parent.getWorldQuaternion(new THREE.Quaternion()), y = V(side, -Math.sin(hang), Math.cos(hang)).normalize(), z = V(0, 1, 0).cross(y).normalize();
    st.wrist = H.quaternion.clone(); H.quaternion.slerp(w.invert().multiply(new THREE.Quaternion().setFromRotationMatrix(HM.makeBasis(y.clone().cross(z), y, z))), k); H.updateMatrixWorld(true);
  }
  // the radish's cross face: the scared picture with a frown painted on
  function crossFace(st) {
    const src = st.o.pieceTex(VEG.radish, 0, 'scared'), c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'); x.drawImage(src, 0, 0, 256, 256);
    [-1, 1].forEach(s => {
      x.save(); x.translate(128, 0); x.scale(s, 1);
      x.fillStyle = '#cf2145'; x.beginPath(); x.ellipse(20, 107, 15, 7, 0.3, 0, 7); x.fill();
      x.fillStyle = '#d32a4c'; x.beginPath(); x.moveTo(2, 124); x.lineTo(36, 108); x.lineTo(34, 100); x.lineTo(4, 106); x.fill();
      x.strokeStyle = '#3a0d14'; x.lineWidth = 7.5; x.lineCap = 'round'; x.beginPath(); x.moveTo(7, 121); x.quadraticCurveTo(20, 116, 36, 106); x.stroke(); x.restore();
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // smiling with his eyes shut: the closed eyes laid over the smiling face, for this scene only
  function dreamFace(tex) {
    const im = tex.image, W = im.width, H = im.height, c = document.createElement('canvas'), e = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(im, 0, 0);
    const w = e.width = W / 2, h = e.height = H / 2, x = e.getContext('2d'); x.drawImage(im, w, 0, w, h, 0, 0, w, h);
    x.globalCompositeOperation = 'destination-in'; x.translate(w / 2, h * 0.45); x.scale(w * 0.34, h * 0.075);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, '#000'); g.addColorStop(0.75, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-9, -9, 18, 18);
    c.getContext('2d').drawImage(e, w, h); return c;
  }
  // room between the hand and the crowd: columns squeeze outwards near the far edge
  const parted = v => { const a = Math.abs(v.home.x), k = 1 - smooth((v.home.z + 0.04) / 0.2); return (v.home.x < 0 ? -1 : 1) * lerp(a, 0.155 + a * 0.62, k) - v.home.x; };
  const FRONT = -0.445; // where the radish stands to push, at his fingertips

  return {
    time: 'noon', dur: 16, topFrom: TOP,
    cam: [
      [0, [0.12, 1.5, 0.3], [0.0, 1.13, -1.0], 42], [2.4, [0.1, 1.48, 0.26], [0.0, 1.1, -0.95], 42], [3.4, [-0.2, 1.5, 0.12], [0, 1.0, -0.75], 42], [4.8, [-0.2, 1.48, 0.1], [0, 1.0, -0.72], 42],
      [5.8, [-0.22, 1.33, 0.07], [0.02, 0.975, -0.52], 38], [9.3, [-0.22, 1.33, 0.07], [0.02, 0.975, -0.52], 38], [10.0, [-0.2, 1.33, -0.03], [0.05, 1.0, -0.6], 31], [12.1, [-0.2, 1.33, -0.03], [0.05, 1.0, -0.6], 31], [13.4, [0.05, 1.6, 0.5], [0, 1.0, -0.7], 42],
    ],
    start(st) {
      seated(); K.crate.visible = false; st.rad = cast(st, VEG.radish, 3, 3); st.cross = crossFace(st);
      const F = assets.T['chef-face']; st.face = F.image; F.image = dreamFace(F); F.needsUpdate = true;
      const cloud = x => { [['#b08a78', 5], ['#fffaf2', 0]].forEach(([c, w]) => { x.fillStyle = c; [[44, 74, 24], [70, 54, 28], [92, 76, 20], [66, 80, 22]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r + w, 0, 7); x.fill(); }); }); };
      st.puffs = [-1, 1].map(() => { const s = picture(st, cloud, 0.03, 0, 0, 0); s.material.opacity = 0; s.renderOrder = 5; return s; });
    },
    update(st, t, dt, snap) {
      if (st.wrist) K.chef.B.RightHand.quaternion.copy(st.wrist);
      const r = K.chef.root, slump = seg(t, 2.7, FLOP) - seg(t, 12.3, 13.2);
      r.position.set(ROOM.nap.x, ROOM.nap.y, ROOM.nap.z + slump * 0.125); r.rotation.set(0, slump * 0.25, 0);
      // his chin sinks, he catches himself once, and then he's gone
      let p; const nod = seg(t, 0.1, 0.95) * 0.6 - seg(t, 1.0, 1.15) * 0.55;
      if (t < 1.55) p = { ...doze(0), face: t > 0.7 && t < 1.02 ? 'sleep' : 'awake', head: [-0.1 + nod, 0, 0], sunk: false };
      else if (t < 2.9) p = doze(clamp((t - 1.55) / 1.35, 0, 1)); else p = napPose(t);
      if (t > 9.4 && t < TOP - 0.3) p.face = 'happy'; // a lovely dream about a cat
      const [hx, hy, hz, hang] = track(HAND, t), pr = press(t), tw = t > 8.75 && t < 9.4 ? Math.sin((t - 8.75) * 29) * Math.sin(((t - 8.75) / 0.65) * Math.PI) : 0;
      const rub = t > PATS[2] ? Math.sin((t - PATS[2]) * 7) * seg(t, PATS[2], PATS[2] + 0.2) * (1 - seg(t, 11.8, 12.1)) : 0;
      p.right = V(hx + rub * 0.012, hy - pr * 0.04, hz); p.hold = seg(t, 2.45, 3.0);

      const S = st.rad, away = t >= TOP;
      if (!away) {
        // ---- everyone else: scoot aside, jump when it lands, watch, and go home ----
        st.spr.forEach(v => {
          if (v === S) return;
          const early = v.p.y < 2, d = (v.seed % 1) * 0.12, px = parted(v), t0 = early ? 3.1 + d : FLOP + 0.06 + d, t1 = early ? 3.55 + d : FLOP + 0.5 + d, b0 = 12.75 + d;
          let a = t < b0 ? hops(t, t0, t1, [0, 0, 0], [px, 0, 0], 1, early ? 0.05 : 0.085) : hops(t, b0, b0 + 0.6, [px, 0, 0], [0, 0, 0], 2, 0.035);
          const j = t - FLOP - 0.04 - d; if (early && j > 0 && j < 0.42) a.y += Math.sin((j / 0.42) * Math.PI) * 0.09;
          if (t > 3.0 && t < 13.4) a.x += Math.sin(t * 50 + v.seed) * 0.0012; act(st, v, a);
        });
        // ---- the radish ----
        const X = 0.015, hx0 = S.home.x, z0 = S.home.z, back = -0.265, bx = -0.05, A = (x, z) => [x - hx0, 0, z - z0], P0 = A(X, FRONT);
        let a = { x: 0 }, heat = 0;
        if (t < 5.0) { a = hops(t, FLOP + 0.08, FLOP + 0.5, [0, 0, 0], [0, 0, 0], 1, 0.085); if (t > 4.55) { const k = Math.sin(clamp((t - 4.55) / 0.4, 0, 1) * Math.PI); a.sy = 1 - k * 0.12; a.sx = 1 + k * 0.12; } }
        else if (t < 5.95) { a = hops(t, 5.0, 5.9, [0, 0, 0], P0, 4, 0.022); a.rot = Math.sin((t - 5.0) * 14) * 0.1; }
        else if (t < 7.0) { // heave... heave!
          const k = seg(t, 6.0, 6.2) - seg(t, 6.5, 6.6) + seg(t, 6.62, 6.75) - seg(t, 6.95, 7.0), sh = k > 0.6 ? Math.sin(t * 70) * 0.0018 : 0;
          a = { x: P0[0] + sh, z: P0[2] - k * 0.012, rot: k * 0.34, sx: 1 + k * 0.08, sy: 1 - k * 0.08 }; heat = k;
        } else if (t < 7.75) { a = hops(t, 7.0, 7.6, P0, A(bx, back), 3, 0.025); heat = 0.5; }
        else if (t < 8.0) { const k = seg(t, 7.72, 7.95); a = { x: bx - hx0, z: back - z0 + k * 0.02, rot: -k * 0.28, sx: 1 + k * 0.16, sy: 1 - k * 0.2 }; heat = 1; }
        else if (t < HIT) { const k = clamp((t - 8.0) / (HIT - 8.0), 0, 1); a = { x: lerp(bx, X, k) - hx0, z: lerp(back + 0.02, FRONT, k) - z0, y: Math.sin(k * Math.PI) * 0.012, rot: 0.4, sx: 0.92, sy: 1.1 }; }
        else if (t < 9.35) { // boing
          const k = clamp((t - HIT) / 0.5, 0, 1), sq = Math.max(0, 1 - (t - HIT) / 0.09), ld = t - HIT - 0.5, w = ld > 0 ? Math.exp(-ld * 5) * Math.sin(ld * 26) : 0;
          a = { x: P0[0] - k * 0.03, z: lerp(FRONT, -0.3, k) - z0, y: Math.sin(k * Math.PI) * 0.1, rot: -k * Math.PI * 2 + w * 0.22, sx: 1 - sq * 0.3 + w * 0.12, sy: 1 + sq * 0.12 - w * 0.14 };
        } else {
          const under = A(0.036, -0.468), from = A(X - 0.03, -0.3);
          if (t < 12.65) {
            a = hops(t, 9.35, 9.8, from, under, 2, 0.02); a.sy *= 1 - pr * 0.17; a.sx *= 1 + pr * 0.12;
            const like = seg(t, 11.15, 11.6); a.rot = like * Math.sin((t - 11.1) * 5) * 0.13; if (t > PATS[0] && t < 11.1) { a.x += Math.sin(t * 75) * 0.0016; } heat = seg(t, PATS[0], PATS[0] + 0.15) - seg(t, 10.7, 10.95);
          } else a = hops(t, 12.65, 13.4, under, [0, 0, 0], 3, 0.045);
        }
        act(st, S, a);
        if (t < FLOP) st.setMood(S, 'scared'); else if (t < 4.5) st.setMood(S, 'shock'); else if ((t > 6.0 && t < 6.98) || (t > HIT && t < 8.9)) st.setMood(S, 'squeeze'); else if (t > 11.25) st.setMood(S, 'happy'); else if (t > 10.9) st.setMood(S, 'shock'); // cross, then... oh
        else if (S.mood !== 'cross') { S.mood = 'cross'; S.s.material.map = st.cross; S.s.material.needsUpdate = true; }
        // steam from its ears
        st.puffs.forEach((s, k) => { const q = ((t * 1.9 + k * 0.5) % 1), sd = k ? 1 : -1; s.material.opacity = Math.min(1, heat * Math.sin(q * Math.PI) * 1.6); s.scale.setScalar(0.016 + q * 0.026); s.position.copy(S.s.position).add(V(sd * (0.034 + q * 0.035), 0.07 + q * 0.045, 0.01)); });

        if (t > 3.0) st.once('eek', () => { st.spr.forEach(v => v !== S && v.p.y < 3 && st.setMood(v, 'shock')); sfx('eep'); });
        if (t > FLOP) st.once('flop', () => { mood(st, 'shock', [S]); if (window.Sfx && Sfx.tone) { Sfx.tone(130, 65, 0.22, 'sine', 0.35); Sfx.noise(0.14, 500, 180, 0.2, 0, 0.7); } });
        if (t > 4.7) st.once('hush', () => mood(st, 'scared', [S]));
        [5.23, 5.45, 5.68, 5.9].forEach((s, k) => t > s && st.once('march' + k, () => sfx('step')));
        if (t > 6.05) st.once('push', () => sfx('mumble'));
        if (t > HIT) st.once('boing', () => { if (window.Sfx && Sfx.tone) { Sfx.tone(196, 523, 0.28, 'triangle', 0.2); } mood(st, 'shock', [S]); });
        PATS.forEach((s, k) => t > s && st.once('pat' + k, () => window.Sfx && Sfx.tone && Sfx.tone(262, 196, 0.09, 'sine', 0.2)));
        if (t > 11.3) st.once('like', () => { K.bubble('\u266A', over(S, 0.1).add(V(0.03, -0.02, 0.02)), 1.4, 0.065); sfx('yay'); mood(st, 'hope', [S]); });
        if (t > 13.35) st.once('back', () => mood(st, 'scared'));
      } else if (S.part) S.part = false;
      if (t > 3 && !(t > 5.6 && t < 13.25)) snores(st, t);
      st.knife.position.x = st.knifeHome.x + 0.2 * (1 - seg(t, 12.75, 13.5));
      K.chef.pose(p, t, dt, snap); wrist(st, hang + tw * 0.13 + pr * 0.2, 0.14 + tw * 0.08, p.hold); return 0;
    },
    end() { const st = P; if (st && st.wrist) K.chef.B.RightHand.quaternion.copy(st.wrist); if (st && st.cross) st.cross.dispose();
      if (st && st.face) { const F = assets.T['chef-face']; F.image = st.face; F.needsUpdate = true; }  },
  };
})();
