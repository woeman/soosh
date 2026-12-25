/* ===== Chapter 1, "Early morning": he tips the veg out of the crate, but one carrot won't let go. ===== */
SCENES.chapter1 = (() => {
  const X = -0.05, KINDS = [VEG.carrot, VEG.cucumber, VEG.shiitake, VEG.avocado, VEG.radish];
  // when things happen
  const POUR = 2.75, PEEK = 4.35, SEEN = 5.35, TIP = 6.25, SLIP = 7.45, POP = 8.05, LAND = 8.6, SHING = 9.55, DOWN = 11.45, SIT = 12, ASLEEP = 13.5;
  const RIM = { y: 0.2, z: 0.17 }; // the crate's front edge, in its own space
  // the camera. `at` measures from the carrot's own square; a wide screen shows less height, so it stands further back for the crate and the ending
  const shots = (home, wide) => {
    const at = (x, y, z) => [home.x + x, home.y + y, home.z + z], f = wide ? 52 : 40, back = wide ? 0.32 : 0, ex = home.x * (wide ? 0.2 : 0.6);
    return [
      [0, [-1.25, 1.62, 0.9], [-2.35, 1.15, -2.6], 44], [1.1, [-0.9, 1.6, 0.85], [-2.1, 1.15, -2.0], 44], [2.8, [0.3, 1.55, 0.75], [-0.04, 1.12, -1.0], 44], [4.0, [0.26, 1.55, 0.6], [-0.04, 1.12, -0.95], 44],
      [4.6, [0.08, 1.52, -0.2], [-0.02, 1.27, -1.0], f], [6.2, [0.08, 1.52, -0.2], [-0.02, 1.27, -1.0], f], [6.8, [0.1, 1.5, -0.12], [-0.02, 1.2, -1.0], f], [8.0, [0.1, 1.48, -0.14], [-0.02, 1.2, -1.0], f],
      [8.6, at(0.03, 0.44, 0.27), at(0, 0.05, -0.06), 40], [9.65, at(0.03, 0.41, 0.25), at(0, 0.05, -0.06), 40],
      [10.2, [-0.2, 1.42, 0.6], [0.02, 1.16, -1.05], 40], [11.6, [-0.16, 1.42, 0.56], [0.02, 1.15, -1.05], 40], [13.0, [ex + 0.06, 1.4 + back, 0.64 + back], [ex, 1.02, -0.6], 40], [14.4, [ex + 0.06, 1.4 + back, 0.6 + back], [ex, 1.01, -0.6], 40],
    ];
  };
  const tmpA = V(0, 0, 0), tmpB = V(0, 0, 0), up = V(0, 1, 0);

  // the crate in his hands: height, distance, tip, and a shake
  function hold(p, y, z, tip, x = X, roll = 0) {
    const c = K.crate; c.visible = true; c.position.set(x, y, z); c.rotation.set(tip, 0, roll); c.updateMatrixWorld(true);
    p.left = crateGrip(1); p.right = crateGrip(-1); p.hold = 1;
  }
  const inCrate = (x, y, z) => K.crate.localToWorld(V(x, y, z));
  // put an actor at a point in the room
  const actAt = (st, v, w, o = {}) => act(st, v, { ...o, x: w.x - v.home.x, y: w.y - v.home.y, z: w.z - v.home.z });
  function stick(m, a, b) { m.position.copy(a).lerp(b, 0.5); m.scale.set(1, a.distanceTo(b), 1); m.quaternion.setFromUnitVectors(up, tmpB.copy(b).sub(a).normalize()); }

  // three shakes, each with a wind-up; 0 when still
  const shake = t => { let s = 0; [TIP + 0.75, SLIP - 0.05, POP - 0.3].forEach((t0, k) => { const q = (t - t0) / 0.36; if (q > 0 && q < 1) s += Math.sin(q * Math.PI * 4) * Math.sin(q * Math.PI) * (0.7 + k * 0.25); }); return s; };

  return {
    time: 'dawn', dur: 17, topFrom: 14.4, cam: [],
    start(st) {
      const h = st.hero = cast(st, VEG.carrot, 4, 14); h.own = true; this.cam = shots(h.home, innerWidth > innerHeight);
      st.pal = cast(st, VEG.shiitake, h.p.x > 3 ? h.p.x - 1 : h.p.x + 1, 14);
      st.near = st.spr.filter(v => v !== h && v !== st.pal && v.home.distanceTo(h.home) < CELL(st) * 1.6);
      st.rest = st.spr.filter(v => v !== h);
      st.spr.forEach(v => (v.s.visible = false));
      fillCrate(8); K.crate.inside.children.forEach((s, k) => { s.material.map = pieceTex(KINDS[k % 5], 0, 'scared'); });
      // the steel he sharpens on, with a wooden handle
      const std = o => new THREE.MeshStandardMaterial(o);
      st.rod = new THREE.Group(); st.rod.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.006, 0.24, 12), std({ color: 0xc9ced4, metalness: 1, roughness: 0.3 })));
      const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.013, 0.09, 4, 12), std({ color: 0x4a2c1a, roughness: 0.55 })); grip.position.y = -0.17; st.rod.add(grip);
      prop(st, st.rod); st.rod.visible = false;
      // the carrot's arms: two sticks and two mittens
      const ink = std({ color: 0x3b2418, roughness: 0.8 }), mit = std({ color: 0xf08a2c, roughness: 0.6 });
      st.arms = [-1, 1].map(side => ({ side, arm: prop(st, new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, 1, 8), ink)), hand: prop(st, new THREE.Mesh(new THREE.SphereGeometry(0.0095, 14, 10), mit)) }));
      st.arms.forEach(a => { a.arm.visible = a.hand.visible = false; });
      const star = x => { x.translate(64, 64); x.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 24 : 54, a = (k * Math.PI) / 5 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.lineJoin = 'round'; x.lineWidth = 12; x.strokeStyle = '#3b2418'; x.stroke(); x.fillStyle = '#ffd34d'; x.fill(); };
      st.stars = [0, 1, 2].map(() => picture(st, star, 0.024, 0, 0, 0)); st.stars.forEach(s => (s.visible = false));
    },
    update(st, t, dt, snap) {
      const h = st.hero, w = walkTo([[0.1, DX, -3.4], [1.15, DX, -1.75], [POUR, X, SZ]], t), cold = seg(t, -0.4, 0.4) - seg(t, 1.7, 2.6);
      st.once('door', () => { sfx('door'); sfx('cold'); });
      if (t >= this.topFrom) { K.crate.visible = false; st.knife.position.copy(st.knifeHome); st.knife.rotation.set(0, 0, 0); const p = napPose(t); seated(); snores(st, t); K.chef.pose(p, t, dt, snap); return 0; }

      if (t > POUR - 0.45) w.heading = 0; // he turns to the board as he gets there, and the crate comes round with him
      let p = w.walking ? walkPose(w) : stand(t);
      if (t < SIT) place(st, w, dt);
      const sh = shake(t);
      // ---- the crate
      if (t < POUR) carry(p);
      else if (t < 9.2) {
        const a = seg(t, POUR, POUR + 0.35), tip1 = seg(t, POUR + 0.1, POUR + 0.6) - seg(t, 3.85, 4.3), tip2 = seg(t, TIP, TIP + 0.5) - seg(t, 8.35, 8.7), peer = seg(t, SEEN + 0.35, SEEN + 0.7) - seg(t, TIP, TIP + 0.3), off = seg(t, 8.5, 9.1);
        hold(p, lerp(0.98, 1.1, a) + tip1 * 0.08 + tip2 * 0.03 + sh * 0.03 - off * 0.55, lerp(-1.0, -0.87, a) - tip2 * 0.1 - off * 0.3, lerp(0.06, 0, a) + tip1 * 1.05 + tip2 * 0.9 + peer * -0.12 + sh * 0.1, X - off * 0.5, sh * 0.05);
        p.lean = 0.1 * a + tip1 * 0.14 + peer * 0.16; p.hold = 1 - seg(t, 9, 9.2);
        p.look = [0, 0.25 + peer * 0.3 + tip2 * 0.1, tip2 * 0.16];
        p.face = t > SEEN + 0.1 && t < TIP + 0.2 ? 'wide' : t > 4 && t < SEEN ? 'happy' : 'awake';
      } else { K.crate.visible = false; }

      // ---- everyone else tumbles out
      if (t > POUR + 0.4) st.once('fly', () => { K.crate.inside.visible = false; fly(st.rest, POUR + 0.4, 0.95 / st.rest.length, V(X, 1.12, -0.72)); });

      // ---- the carrot that stayed
      let arms = false;
      if (t < POUR + 0.4) h.s.visible = false;
      else if (t < TIP + 0.15) {
        // tucked away in the crate; then up over the edge for a look: is it over?
        const pk = seg(t, PEEK, PEEK + 0.3) - seg(t, SEEN + 0.45, SEEN + 0.6), turn = Math.sin((t - PEEK) * 5) * pk;
        actAt(st, h, inCrate(0.07 + turn * 0.012, 0.03 + pk * 0.122, 0.09), { rot: -turn * 0.1, sy: 1 + (1 - pk) * -0.1, mood: t < PEEK ? 'squeeze' : t < SEEN + 0.1 ? 'hope' : 'shock' });
        const grab = seg(t, PEEK + 0.12, PEEK + 0.3) - seg(t, SEEN + 0.35, SEEN + 0.5);
        if (grab > 0.25) arms = true;
        st.arms.forEach(a => { const g = inCrate(0.07 + a.side * 0.04, RIM.y - 0.03 + grab * 0.036, RIM.z + 0.004); a.hand.position.copy(g); a.hand.scale.setScalar(Math.max(0.01, grab)); stick(a.arm, inCrate(0.07 + a.side * 0.03, RIM.y - 0.03, 0.1), g); });
      } else if (t < POP) {
        // hanging from the edge by both mittens, then by one
        const slip = seg(t, SLIP + 0.1, SLIP + 0.3), slide = seg(t, TIP + 0.15, TIP + 0.45), out = seg(t, TIP + 0.38, TIP + 0.7), e = inCrate(0.07, lerp(0.03, RIM.y, slide), lerp(0.09, RIM.z, out)), swing = Math.sin((t - TIP) * 7) * 0.1 + sh * 0.25 - slip * 0.32, long = 1.02 + Math.max(0, sh) * 0.22;
        arms = out > 0.02; e.z += 0.02 * out; e.y -= out * 0.125; e.x += swing * 0.05 + slip * 0.012;
        actAt(st, h, e, { rot: swing, sy: long, sx: 2 - long, mood: sh ? 'squeeze' : slip ? 'shock' : 'scared' });
        st.arms.forEach(a => {
          const g = inCrate(0.07 + a.side * 0.036, RIM.y, RIM.z); g.z += 0.012;
          const s = tmpA.copy(h.s.position).add(V(a.side * 0.024 - swing * 0.05, 0.05 * long, -0.002)).clone();
          g.lerp(s, 1 - Math.min(1, out * 2.5));
          if (a.side === -1 && slip) g.lerp(s.clone().add(V(-0.045, 0.01 + Math.sin(t * 22) * 0.014, 0.01)), slip);
          a.hand.position.copy(g); a.hand.scale.setScalar(1); stick(a.arm, s, g);
        });
      } else if (t < LAND) {
        const q = (t - POP) / (LAND - POP), from = st.popFrom || (st.popFrom = h.s.position.clone().sub(h.home));
        act(st, h, { x: from.x * (1 - q), y: from.y * (1 - q) + Math.sin(q * Math.PI) * 0.2, z: from.z * (1 - q), rot: -q * Math.PI * 2, sy: 1.1, sx: 0.94, mood: 'shock' });
      } else if (t < SIT + 0.9) {
        // plop: flat as a pancake, one bounce, then round and round
        const q = t - LAND, b = clamp((q - 0.12) / 0.4, 0, 1), b2 = clamp((q - 0.52) / 0.24, 0, 1), flat = q < 0.12 ? 1 : Math.max(0, 1 - Math.abs(q - 0.55) * 9) * 0.6, daze = seg(q, 0.6, 0.8) * (1 - seg(t, SHING, SHING + 0.12)), jolt = Math.sin(seg(t, SHING, SHING + 0.3) * Math.PI);
        act(st, h, { y: Math.sin(b * Math.PI) * 0.055 + Math.sin(b2 * Math.PI) * 0.012 + jolt * 0.03, rot: daze * Math.sin(q * 7) * 0.2, sx: 1 + flat * 0.36, sy: 1 - flat * 0.38, x: t > SHING + 0.3 ? Math.sin(t * 55) * 0.0018 : 0, mood: t < SHING ? 'squeeze' : t < DOWN + 0.3 ? 'shock' : 'scared' });
      }
      st.arms.forEach(a => { a.arm.visible = a.hand.visible = arms; });
      st.stars.forEach((s, k) => { const on = seg(t, LAND + 0.4, LAND + 0.6) - seg(t, SHING - 0.05, SHING + 0.1), a = t * 5 + (k * Math.PI * 2) / 3; s.visible = on > 0; s.position.copy(h.s.position).add(V(Math.cos(a) * 0.045, 0.118 + Math.sin(a) * 0.006, Math.sin(a) * 0.045)); s.scale.setScalar(0.024 * on + 0.0001); });
      // the neighbours are bounced by the landing
      if (t > LAND && t < LAND + 0.5) st.near.forEach(v => { const q = clamp((t - LAND) / 0.4, 0, 1), dx = v.home.x - h.home.x; act(st, v, { x: dx * 0.06 * Math.sin(q * Math.PI), y: Math.sin(q * Math.PI) * 0.03, rot: -Math.sign(dx) * 0.16 * Math.sin(q * Math.PI), mood: 'shock' }); });
      else if (t >= LAND + 0.5) st.once('nearHome', () => st.near.forEach(rest));

      // ---- the knife is sharpened, and laid back down
      const on = t > 9.4 && t < SIT;
      if (on) {
        const s = Math.sin((t - 9.4) * 8), work = 1 - seg(t, DOWN - 0.15, DOWN), lay = seg(t, DOWN - 0.1, DOWN + 0.35), go = seg(t, DOWN + 0.35, SIT);
        const kx = 0.05 + s * 0.05 * work, ky = 1.25 + s * 0.03 * work, kp = V(kx, ky, -0.93).lerp(st.knifeHome, lay);
        st.knife.position.copy(kp); st.knife.rotation.set((Math.PI / 2 - 0.3) * (1 - lay), 0, -0.3 * (1 - lay), 'ZYX');
        const handle = V(0.09, 0.0, -0.045).applyEuler(st.knife.rotation).add(kp);
        p.left = handle; p.right = V(-0.17, 1.17 - lay * 0.15, -1.02); p.hold = seg(t, 9.4, 9.5) * (1 - go); p.lean = lay * (1 - go) * 0.6; p.look = [lay * 0.2, 0.18, 0]; p.face = 'happy';
        st.rod.visible = lay < 0.9; st.rod.position.set(-0.05, 1.29 - lay * 0.5, -0.95 - lay * 0.2); st.rod.rotation.set(0.15, 0, -0.7);
        const n = Math.floor(((t - 9.4) * 8) / Math.PI); if (work === 1 && n !== st.stroke) { st.stroke = n; st.once('shing' + n, () => sfx('shing')); }
      } else { st.rod.visible = false; st.knife.position.copy(st.knifeHome); st.knife.rotation.set(0, 0, 0); }
      if (t >= SIT) { p = dropOff(t, SIT, [X, SZ], 0.7); if (t > ASLEEP - 0.2) snores(st, t); }

      // ---- moods, bubbles and sounds
      if (t > PEEK) st.once('peek', () => window.Sfx && Sfx.tone(587, 784, 0.12, 'triangle', 0.06));
      if (t > SEEN) st.once('seen', () => K.bubble('?', V(X + 0.15, 1.49, -1.2), 1.2, 0.15));
      [TIP + 0.75, SLIP - 0.05, POP - 0.3].forEach((t0, k) => { if (t > t0) st.once('rattle' + k, () => [0, 0.09, 0.18, 0.27].forEach(d => window.Sfx && Sfx.noise(0.05, 900, 500, 0.12, d, 2))); });
      if (t > POP) st.once('pop', () => window.Sfx && Sfx.tone(392, 1047, 0.22, 'triangle', 0.12));
      if (t > LAND) st.once('plop', () => { if (window.Sfx) { Sfx.tone(262, 131, 0.16, 'sine', 0.22); Sfx.tone(196, 147, 0.09, 'sine', 0.1, 0.52); } });
      if (t > LAND + 0.7) st.once('settle', () => mood(st, 'scared', [h]));
      if (t > SHING) st.once('panic1', () => { mood(st, 'shock'); K.bubble('!', over(h, 0.11), 1.0, 0.08); sfx('eep'); });
      if (t > SHING + 0.5) st.once('panic2', () => st.rest.filter((_, k) => k % 13 === 0).forEach(v => K.bubble('!', over(v, 0.09), 1.3, 0.08)));
      if (t > SIT + 0.6) st.once('calm', () => mood(st, 'scared'));
      // ---- is he asleep? the carrot and a shy shiitake stretch for a look
      if (t > SIT + 0.9) [[h, ASLEEP - 0.35, 1], [st.pal, ASLEEP - 0.1, -1]].forEach(([v, t0, side]) => {
        const k = seg(t, t0, t0 + 0.25) - seg(t, 14.15, 14.38); act(st, v, { y: Math.abs(Math.sin(k * Math.PI)) * 0.015 + k * 0.012, z: -k * 0.02, rot: k * side * 0.16, sy: 1 + k * 0.3, sx: 1 - k * 0.08, mood: t > t0 ? 'hope' : 'scared' });
      });
      K.chef.pose(p, t, dt, snap); return cold;
    },
    end() { K.crate.visible = false; },
  };
})();
