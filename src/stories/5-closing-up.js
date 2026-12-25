/* Chapter 5, "Closing up": he leaves, the lights go low, and it's a party. Then he comes back for his seat, and everybody freezes. */
SCENES.chapter5 = (() => {
  const BEAT = 60 / 112, T0 = 3.3, FREEZE = T0 + 8 * BEAT; // eight beats of party, then dead still
  const STOP = 9.65, NOD = 10.45, SHRUG = 11.05, SIT = 11.95, SETTLE = 12.45, TOP = 13.8;
  const calm = reduced ? 0.5 : 1, bump = (x, w) => Math.exp(-((x / w) ** 2)), mix = (a, b, q) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], q); return o; };
  const STILL = { x: 0, y: 0, z: 0, rot: 0, sx: 1, sy: 1, size: 1 };
  const FLOOR = [0.03, -0.07]; // the middle of the dance floor
  const SIDE = [0.8, -0.6]; // "to the right" on the counter, as the party camera sees it
  const BIG = 1.28; // the stars grow a little in their spotlight, so a phone can see them
  const Z_AXIS = V(0, 0, 1), QZ = new THREE.Quaternion();
  let kept = null;

  // turn a modelled thing about its holder's own origin; the kitchen's clock keeps rewriting the holder itself
  const turnIn = (k, a) => { QZ.setFromAxisAngle(Z_AXIS, a); k.o.quaternion.copy(k.q).premultiply(QZ); k.o.position.copy(k.p).applyQuaternion(QZ); };
  const inside = h => { const o = h.children[0]; return { o, q: o.quaternion.clone(), p: o.position.clone() }; };
  function keep() {
    const mats = []; K.lanterns.forEach(h => h.traverse(m => m.isMesh && mats.push([m.material, m.material.emissiveIntensity])));
    const cold = []; K.props.fridge.traverse(m => m.isMesh && cold.push([m.material, m.material.emissiveIntensity]));
    kept = { hemi: K.hemi.intensity, hemiC: K.hemi.color.clone(), key: K.key.intensity, keyC: K.key.color.clone(), angle: K.key.angle, aim: K.key.target.position.clone(), lamp: K.lampL.intensity, lampC: K.lampL.color.clone(), rim: K.rim.intensity, rimC: K.rim.color.clone(), env: scene.environmentIntensity, mats, cold, fridge: K.fridgeL.intensity, cat: inside(K.cat), catS: K.cat.scale.clone(), catR: K.cat.rotation.clone(), lan: K.lanterns.map(inside) };
  }
  const WARM = new THREE.Color(0xff9a58), ROSE = new THREE.Color(0xff6a80), GLOW = new THREE.Color(0xffc890), DIM = new THREE.Color(0x8a5a58);
  function lights(st, k, pulse, door = 0) { // k: how much of a party. door: a little light on him as he comes through the curtain
    const o = kept;
    K.hemi.intensity = lerp(o.hemi, 0.16, k); K.hemi.color.copy(o.hemiC).lerp(WARM, k);
    K.key.intensity = lerp(o.key, 15 + pulse * 6, k); K.key.color.copy(o.keyC).lerp(WARM, k * 0.7); K.key.angle = lerp(o.angle, 0.62, k); K.key.target.position.copy(o.aim).lerp(AIM, k);
    K.lampL.intensity = lerp(o.lamp, 1.7 + pulse * 0.8, k); K.lampL.color.copy(o.lampC).lerp(ROSE, k * 0.6); K.lampL.intensity += door * 2.5; K.lampL.position.copy(LAMP).lerp(BY_DOOR, door);
    const c = K.chef.root.position; K.fridgeL.intensity = lerp(o.fridge, 0.25, k) * (st ? clamp((Math.hypot(c.x - 1.42, c.z + 1.95) - 0.25) / 0.9, 0.08, 1) : 1); K.rim.intensity = lerp(o.rim, 5, k) * (st ? clamp((Math.hypot(c.x - 1, c.z + 2.75) - 0.6) / 0.9, 0.12, 1) : 1); // he walks close past it K.rim.color.copy(o.rimC).lerp(ROSE, k);
    scene.environmentIntensity = lerp(o.env, 0.2, k);  o.cold.forEach(([m, e]) => (m.emissiveIntensity = lerp(e, 0.07, k))); o.mats.forEach(([m, e]) => (m.emissiveIntensity = lerp(e, 2.2 + pulse * 1.6, k)));
    // the veg are flat pictures that no lamp reaches, so the pool of light is painted onto them
    if (st) st.spr.forEach(v => { const d = Math.hypot(v.s.position.x - BOARD.x, v.s.position.z - BOARD.z), c = v.s.material.color.set(K.vegTint); if (k > 0) c.lerp(tmpC.copy(GLOW).lerp(DIM, clamp((d - 0.16) / 0.42, 0, 1) * (1 - pulse * 0.25)), k); });
  }
  const AIM = V(0.2, BOARD.top, -0.35), LAMP = V(0, 2.05, -1.15), BY_DOOR = V(1.9, 1.95, -1.6), tmpC = new THREE.Color();
  function swing(t, lantern, catLean, catDip) {
    const s = t + 5, on = reduced ? 0 : 1;
    kept.lan.forEach((k, i) => turnIn(k, lantern ? lantern.a * (i ? -1 : 1) - on * lantern.k * Math.sin(s * 0.8 + i) * 0.03 : 0));
    turnIn(kept.cat, catLean.a - on * catLean.k * Math.sin(s * 1.9) * 0.045);
    K.cat.scale.set(kept.catS.x * (1 + catDip * 0.1), kept.catS.y * (1 - catDip * 0.16), kept.catS.z * (1 + catDip * 0.1)); K.cat.rotation.x = kept.catR.x + catDip * 0.3;
  }

  // ---------- the dance: where everyone is on beat b ----------
  // turned about its middle: a is the angle, up how high the middle is above the board
  const spun = (v, a, up, sx = 1) => { const c = v.size * BIG * 0.33; return { x: Math.sin(a) * c * SIDE[0], z: Math.sin(a) * c * SIDE[1], y: up - Math.cos(a) * c, rot: a, sx, sy: 1, size: 1 }; };
  const plus = (o, v, q) => ({ ...o, x: o.x + v.spot[0] * q, z: o.z + v.spot[1] * q, size: v.star ? lerp(1, BIG, q) : 1 });
  const dance = (st, v, b) => plus(steps(st, v, b), v, seg(b, 1.5, 2.9)), caught = (st, v) => plus(pose(st, v), v, 1);
  function steps(st, v, b) {
    const go = clamp((b - v.joins) / 0.7, 0, 1), kind = v.p.t, f = ((b % 1) + 1) % 1, up = Math.sin(f * Math.PI), land = bump(Math.min(f, 1 - f), 0.13), s = Math.cos(b * Math.PI), row = v.p.y % 2 ? 1 : -1;
    if (go <= 0) return STILL;
    if (v === st.star) { // hops, then cartwheels, then spins on his head
      const c = v.size * BIG * 0.33, w = seg(b, 3, 4.2), a = -w * Math.PI * 3, q = seg(b, 3, 3.6);
      const o = spun(v, a, c + up * 0.05 * (1 - seg(b, 4, 4.4)) + Math.sin(w * Math.PI) * 0.09, 1); if (b > 4.1) o.sx = 0.42 + 0.58 * Math.abs(Math.cos((b - 4.1) * Math.PI * 1.5)); // twirling: a flat picture gets thin and wide again
      return mix({ ...STILL, y: up * 0.05 * go }, o, q);
    }
    if (v === st.diva) { const k = Math.sin(b * Math.PI / 2); return { x: k * 0.035 * go * SIDE[0], z: k * 0.035 * go * SIDE[1], y: Math.abs(k) * 0.012, rot: -k * 0.52 * go, sx: 1 + 0.05 * land, sy: 1.06 }; }
    if (v === st.rider) { // up on a friend's head
      const m = st.mount, q = seg(b, 2.6, 3.4), M = steps(st, m, b), h = m.size * BIG * 0.6 * M.sy;
      const on = { x: M.x - Math.sin(M.rot) * h * SIDE[0], z: M.z - Math.sin(M.rot) * h * SIDE[1], y: M.y + Math.cos(M.rot) * h, rot: M.rot * 1.6, sx: 1, sy: 1, size: 1 }, o = mix({ ...STILL, y: up * 0.05 * go }, on, q); o.y += Math.sin(q * Math.PI) * 0.09; return o;
    }
    const front = -1.5 + (b - 3.6) * 3, wave = bump(v.p.x - front, 1.1); // the wave runs left to right
    let high = 0.045, lean = 0.3, slide = 0.018;
    if (kind === VEG.radish) { high = 0.065; lean = 0.16; } else if (kind === VEG.cucumber) { high = 0.02; lean = 0.42; } else if (kind === VEG.eggplant) { high = 0.02; lean = 0.36; } else if (kind === VEG.lemon) { high = 0.055; lean = 0.24; }
    const y = Math.max(up * high * calm, wave * 0.16 * calm) * go, side = s * row * slide * go;
    return { x: side * SIDE[0], y, z: side * SIDE[1], rot: -s * row * lean * go * calm * (1 - wave * 0.8), sx: 1 + land * 0.12 * go - wave * 0.1, sy: 1 - land * 0.16 * go + wave * 0.16 };
  }
  // ---------- and where they're caught ----------
  function pose(st, v) {
    if (v === st.star) { const c = v.size * BIG * 0.33; return { ...spun(v, Math.PI + 0.2, c * 1.12), sx: 1 }; }
    if (v === st.diva) return { ...STILL, y: 0.042, rot: 1.05, sy: 1.05 };
    if (v === st.mount) return { ...STILL, rot: 0.16, sx: 1.12, sy: 0.86 };
    if (v === st.rider) { const m = st.mount, h = m.size * BIG * 0.55; return { x: -Math.sin(0.16) * h * SIDE[0], z: -Math.sin(0.16) * h * SIDE[1], y: Math.cos(0.16) * h, rot: -0.42, sx: 1, sy: 1 }; }
    const n = (v.p.x * 5 + v.p.y * 3) % 8, sgn = v.p.y % 2 ? 1 : -1, o = STILL;
    if (n === 1) return { ...o, sx: 1.24, sy: 0.66 }; // squatting
    if (n === 4) return { ...o, sx: 0.84, sy: 1.24, rot: sgn * 0.12 }; // on tiptoe
    if (n === 6) return { ...o, rot: -sgn * 0.62 }; // hopelessly off balance
    return { ...o, rot: sgn * (0.3 + (n % 3) * 0.07) };
  }

  // the little band: a soft drum, a shaker and five notes. Each beat is booked a moment ahead, so it stays in time, and none after the freeze
  const TUNE = [[523], [659], [784, 880], [659], [523, 659], [784], [880, 1047], [784, 659]], BASS = [131, 131, 196, 131, 165, 131, 196, 131];
  function band(st, t) {
    const S = window.Sfx; if (!S || !S.tone) return;
    for (let n = 0; n < 8; n++) { const at = T0 + n * BEAT; if (t > at - 0.09 && t < at + 0.2) st.once('beat' + n, () => {
      const d = Math.max(0, at - t); S.tone(BASS[n], BASS[n] * 0.7, 0.16, 'sine', 0.2, d); if (n > 1 && n < 7.5) S.noise(0.04, 5000, 6500, 0.04, d + BEAT / 2, 1);
      if (n > 1) TUNE[n].forEach((f, k) => S.tone(f, f, 0.15, 'triangle', 0.08, d + (k * BEAT) / 2));
    }); }
  }

  return {
    time: 'dusk', dur: 16.4, topFrom: TOP,
    get cam() { // a wide screen is short: step back a little so his head and the bubble fit
      const w = innerWidth > innerHeight ? 1 : 0, him = [[-0.35, 1.42 + w * 0.06, 0.62 + w * 0.2], [0.38 - w * 0.13, 1.08 + w * 0.1, -0.7], 37 + w * 7];
      return [
        [0, [-0.3, 1.5, 0.75], [0.22, 1.1 + w * 0.14, -1.0], 38 + w * 6], [0.8, [-0.3, 1.5, 0.75], [0.26, 1.1 + w * 0.14, -1.0], 38 + w * 6], [2.5, [0.0, 1.32, 0.32], [0.86, 1.08, -0.9], 36],
        [4.0, [0.0, 1.32, 0.32], [0.86, 1.07, -0.9], 36], [5.2, [-0.26, 1.48, 0.5], [0.03, 0.97, -0.22], 36], [6.7, [-0.26, 1.48, 0.5], [0.03, 0.97, -0.22], 36], [7.4, [-0.5, 1.45, 0.56], [0.42, 1.04, -0.7], 37],
        [8.3, [-0.5, 1.45, 0.56], [0.42, 1.04, -0.7], 37], [9.6, ...him], [11.9, ...him], [13.4, [0.1, 1.5, 0.75], [0, 1.02, -0.8], 42], [TOP, [0.1, 1.5, 0.75], [0, 1.02, -0.8], 42]];
    },
    start(st) {
      keep(); K.chef.root.position.set(0.35, 0, SZ); K.chef.root.rotation.set(0, 0, 0);
      st.star = cast(st, VEG.carrot, 3.5, 4); st.diva = cast(st, VEG.eggplant, 2, 4); st.mount = cast(st, VEG.lemon, 5, 4); st.rider = cast(st, VEG.radish, st.mount.p.x, st.mount.p.y);
      // the stars dance in the middle; the others make room around them
      [[st.star, 0, 0.0], [st.diva, -0.115, 0.02], [st.mount, 0.135, 0.02], [st.rider, 0.135, 0.026]].forEach(([v, x, z]) => { v.star = true; v.spot = [FLOOR[0] + x - v.home.x, FLOOR[1] + z - v.home.z]; });
      st.spr.forEach(v => {
        const dx = v.home.x - FLOOR[0], dz = v.home.z - FLOOR[1], rx = 0.24, rz = dz > 0 ? 0.14 : 0.13, e = Math.max(0.05, Math.hypot(dx / rx, dz / rz)), k = e < 2 ? (1 + e / 2) / e - 1 : 0;
        if (!v.spot) v.spot = [dx * k, dz * k];
        v.joins = v === st.star ? 1 : 1.9 + e * 0.35;
      });
    },
    update(st, t, dt, snap) {
      if (t >= TOP) { swing(t, null, { a: 0, k: 0 }, 0); if (!st.dark) { st.dark = true; lights(null, 0, 0); } seated(); K.chef.pose(napPose(t), t, dt, snap); snores(st, t); return 0; }
      // ---- him
      const w = walkTo([[0.85, 0.35, SZ], [2.1, NX - 0.1, -1.75], [3.2, NX, -3.7], [FREEZE - 0.4, NX, -3.7], [FREEZE + 0.15, NX, -2.75], [FREEZE + 0.6, NX, -2.75], [STOP, 0.42, SZ]], t);
      let p = w.walking ? walkPose(w) : stand(t);
      if (t < SIT) place(st, w, dt);
      if (t < 0.9) { p.look = [-0.25 + seg(t, 0.1, 0.7) * 0.4, 0.32, 0]; p.face = 'happy'; }
      if (t > FREEZE - 0.2 && t < SHRUG) p.face = 'wide';
      if (t > STOP && t < SHRUG) { const c = seg(t, NOD + 0.12, NOD + 0.35); p.look = [lerp(Math.sin((t - STOP) * 3) * -0.2 - 0.15, 0.6, c), 0.3 - c * 0.1, 0.12 * seg(t, STOP, STOP + 0.3) * (1 - c)]; }
      if (t >= SHRUG && t < SIT) p = { clip: 'Shrug', time: Math.min(1.95, (t - SHRUG) * 2.1), fade: 0.14, face: 'awake' };
      if (t >= SIT) p = dropOff(t, SIT, [0.42, SZ], 1.0);
      if (t > STOP) st.once('what', () => { K.bubble('?', byChef(), 1.5, 0.24); sfx('mumble'); });
      if (t > SIT + 1.5) snores(st, t);
      // ---- the lights and everything that beats time
      const b = (t - T0) / BEAT, fz = t >= FREEZE, party = seg(t, T0, T0 + 0.9) * (1 - seg(t, FREEZE, FREEZE + 0.25)), f = ((b % 1) + 1) % 1, pulse = bump(Math.min(f, 1 - f), 0.2);
      band(st, t);
      const B8 = Math.min(b, 8), swingK = seg(t, T0, T0 + 1) * (1 - seg(t, SETTLE, SETTLE + 1.1)), held = Math.sin((B8 * Math.PI) / 2 + 1.2) * 0.42;
      const nod = bump(t - NOD - 0.15, 0.14), cb = b > 0 ? 1 : 0;
      swing(t, { a: held * swingK * calm, k: swingK }, { a: (fz ? 0.2 : Math.cos(b * Math.PI) * 0.2 * cb * clamp(b * 2, 0, 1)) * swingK * calm, k: swingK }, fz ? nod * 1.35 : cb * pulse * calm);
      if (t > NOD) st.once('nod', () => window.Sfx && Sfx.tone && Sfx.tone(523, 523, 0.18, 'triangle', 0.08, 0.1));
      // ---- the veg
      if (t > 2.9) st.once('gone', () => st.setMood(st.star, 'hope'));
      if (b > 1.6) st.once('joy', () => { mood(st, 'happy'); sfx('yay'); });
      if (b > 0.1) st.once('note1', () => K.bubble('\u266A', K.cat.position.clone().add(V(0.02, 0.24, 0)), 1.3, 0.11));
      if (b > 3.2) st.once('note2', () => K.bubble('\u266A', V(-0.34, 1.1, -0.35), 1.3, 0.07));
      if (b > 5) st.once('note3', () => K.bubble('\u266A', V(0.36, 1.12, -0.4), 1.2, 0.07));
      if (fz) st.once('freeze', () => mood(st, 'shock'));
      if (t > SETTLE) st.once('phew', () => mood(st, 'hope'));
      if (t > T0) {
        const q = 1 - (1 - clamp((t - FREEZE) / 0.11, 0, 1)) ** 2;
        st.spr.forEach((v, k) => {
          const from = SETTLE + (v.part ? 0.25 : ((k * 7) % 11) * 0.05), back = seg(t, from, from + (v.part ? 0.75 : 0.35));
          if (t < FREEZE) act(st, v, dance(st, v, b));
          else if (back >= 1) act(st, v, STILL);
          else if (back > 0) { const o = mix(caught(st, v), STILL, back); o.y += Math.sin(back * Math.PI) * (v.part ? 0.05 : 0.012); act(st, v, o); }
          else act(st, v, q < 1 ? mix(dance(st, v, 7.999), caught(st, v), q) : caught(st, v));
        });
      }
      lights(st, party, fz ? 0 : pulse, seg(t, FREEZE - 0.15, FREEZE + 0.2) * (1 - seg(t, FREEZE + 0.6, STOP - 0.5)));
      K.chef.pose(p, t, dt, snap); return 0;
    },
    end() {
      if (!kept) return; lights(null, 0, 0); turnIn(kept.cat, 0); kept.lan.forEach(k => turnIn(k, 0)); K.cat.scale.copy(kept.catS); K.cat.rotation.copy(kept.catR); kept = null;
    },
  };
})();
