/* Chapter 4, "Tea time": the bath. Somebody grand takes the chef's tea bowl for a hot spring. */
SCENES.chapter4 = (() => {
  const CX = 0.3, BX = 0.4, BZ = -0.87, TOP = ROOM.counterTop, RIM = 0.088, TEA = 0.066; // where he stands, where the bowl stands, and its rim and tea above its foot
  const REST = V(BX, TOP, BZ), HIGH = V(CX - 0.005, 1.35, -1.03);
  const T = { down: 0.95, see: 1.3, go: 1.95, over: 2.5, by: 3.2, rim: 3.7, dip: 4.1, soak: 4.75, reach: 5.6, lift: 6.15, stop: 7.4, lower: 9.3, set: 10.15, sit: 10.5, out: 11.4, home: 13.15 };

  // ----- the tea bowl: turned on a wheel, dipped in a pale glaze that ran a little -----
  function glaze(inside) {
    return ctex(512, 256, (x, w, h) => { // left to right goes round the bowl, bottom to top goes up the wall
      const wave = (u, k) => Math.sin(u * 6.283 * 2 + k) * 0.5 + Math.sin(u * 6.283 * 5 + k * 2.3) * 0.3 + Math.sin(u * 6.283 * 9 + k * 4.1) * 0.2;
      const im = x.createImageData(w, h), d = im.data; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), CLAY = [150, 104, 70], CREAM = [236, 226, 204], POOL = [126, 164, 158], IRON = [122, 76, 44];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        const u = i / w, v = 1 - j / h, n = rnd();
        let c = mix(CREAM, POOL, clamp(0.2 + wave(u, 1 + v * 2) * 0.16 + (inside ? 0.35 * (1 - v) : 0), 0, 1));
        if (!inside) { const edge = 0.3 + wave(u, 3) * 0.055, k = v - edge; c = mix(c, POOL, 0.85 * Math.exp(-Math.max(0, k) * 13)); c = mix(CLAY, c, smooth(k * 40 + 0.5)); }
        c = mix(c, IRON, smooth((v - 0.93 - wave(u, 5) * 0.012) * 22) * 0.85); // the glaze runs thin at the rim, and the clay shows
        const speck = n > 0.9965 ? 0.55 : 1, g = (n - 0.5) * 7, o = (j * w + i) * 4; for (let q = 0; q < 3; q++) d[o + q] = c[q] * speck + g; d[o + 3] = 255;
      }
      x.putImageData(im, 0, 0);
    });
  }
  function teaBowl(st) {
    const g = new THREE.Group(), tex = st.glazes = [glaze(false), glaze(true)];
    const lathe = (pts, map, side) => {
      const c = new THREE.CatmullRomCurve3(pts.map(([r, y]) => V(r, y, 0)), false, 'centripetal').getPoints(40).map(p => new THREE.Vector2(Math.max(0.0001, p.x), p.y));
      const geo = new THREE.LatheGeometry(c, 64), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + Math.sin(a * 2 + 0.6) * 0.012 * (y / RIM) + Math.sin(y * 420) * 0.0035; p.setXYZ(i, p.getX(i) * k, y + Math.sin(a * 3 + 1) * 0.0012 * (y / RIM), p.getZ(i) * k); } // no two sides quite the same
      geo.computeVertexNormals(); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, roughness: 0.27, envMapIntensity: 1.3, side })); g.add(m); return m;
    };
    lathe([[0.031, 0], [0.034, 0.001], [0.034, 0.009], [0.037, 0.013], [0.056, 0.023], [0.069, 0.042], [0.074, 0.064], [0.0765, 0.083], [0.0755, RIM], [0.073, RIM - 0.001]], tex[0], THREE.DoubleSide);
    lathe([[0.001, 0.018], [0.03, 0.02], [0.052, 0.031], [0.064, 0.047], [0.069, 0.066], [0.0715, 0.082], [0.073, RIM - 0.001]], tex[1], THREE.DoubleSide);
    const tea = new THREE.Mesh(new THREE.CircleGeometry(0.0695, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x7d8a34, roughness: 0.12, envMapIntensity: 0.9 })); tea.position.y = TEA; g.add(tea);
    st.rings = [0, 1].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf0f4c0, transparent: true, opacity: 0, depthWrite: false })); r.position.y = TEA + 0.0008; g.add(r); return r; });
    return g;
  }

  // what Eggplant sees: a hot spring among rocks
  const spring = x => {
    x.lineCap = 'round'; x.fillStyle = '#8d8478'; [[-52, 30, 24], [-28, 44, 22], [6, 48, 24], [40, 40, 24], [58, 22, 18]].forEach(([a, b, r]) => { x.beginPath(); x.ellipse(a, b, r, r * 0.72, 0, 0, 7); x.fill(); });
    x.fillStyle = '#7cc6cf'; x.beginPath(); x.ellipse(2, 22, 54, 20, 0, 0, 7); x.fill(); x.fillStyle = '#b5e6e6'; x.beginPath(); x.ellipse(-8, 17, 30, 7, 0, 0, 7); x.fill();
    x.strokeStyle = '#e0815a'; x.lineWidth = 9; [-28, 2, 32].forEach((a, k) => { const y = k === 1 ? -58 : -46; x.beginPath(); x.moveTo(a, 2); x.bezierCurveTo(a - 16, -14, a + 16, y + 18, a, y); x.stroke(); });
  };

  const bowlAt = t => { // where the bowl is, and how far it is tipped towards him
    if (t < T.down) { const q = seg(t, 0.1, T.down); return { p: V(lerp(CX, BX, q), lerp(1.13, TOP, q), lerp(-1.0, BZ, q)), tip: 0 }; }
    const up = seg(t, T.lift, T.stop) * (1 - seg(t, T.lower, T.set)), p = REST.clone().lerp(HIGH, up); return { p, tip: 0.16 * (seg(t, T.stop - 0.5, T.stop) - seg(t, T.stop + 0.1, T.stop + 0.6)) };
  };

  // the camera goes to wherever Eggplant lives today, and follows it to the bath
  const shots = h => [
    [0, [0.62, 1.47, 0.1], [0.3, 1.24, -1.1], 45], [0.75, [0.6, 1.45, 0.05], [0.3, 1.2, -1.05], 45],
    [1.45, [h.x + 0.2, 1.24, h.z + 0.62], [h.x + 0.07, 1.0, h.z - 0.06], 40], [2.0, [h.x + 0.21, 1.24, h.z + 0.62], [h.x + 0.08, 1.0, h.z - 0.06], 40],
    [3.2, [0.45, 1.2, -0.2], [0.34, 1.0, -0.8], 38], [4.7, [0.47, 1.16, -0.38], [0.39, 1.0, -0.87], 35], [6.15, [0.48, 1.18, -0.36], [0.38, 1.01, -0.88], 36],
    [7.4, [CX + 0.4, 1.54, -0.55], [CX + 0.015, 1.44, -1.13], 35], [9.35, [CX + 0.38, 1.535, -0.58], [CX + 0.015, 1.44, -1.13], 34],
    [9.85, [0.6, 1.47, -0.22], [0.33, 1.18, -1.04], 44], [10.4, [0.5, 1.42, 0.0], [0.3, 1.1, -1.0], 43], [11.4, [0.36, 1.32, -0.08], [0.23, 1.03, -0.93], 41], [12.1, [0.35, 1.32, -0.08], [0.22, 1.03, -0.9], 41],
    [13.35, [Math.min(h.x, 0.04), 1.7, h.z + 0.45], [Math.min(h.x, 0.04), 0.95, h.z + 0.14], 30], // close over the board, so the bowl can go while nobody sees
  ];

  return {
    time: 'tea', dur: 16, topFrom: 13.4,
    cam: [],
    start(st) {
      K.crate.visible = false; K.chef.root.position.set(CX, 0, SZ); K.chef.root.rotation.set(0, 0, 0);
      st.egg = cast(st, VEG.eggplant, 5.5, 0); this.cam = shots(st.egg.home);
      st.bowl = prop(st, teaBowl(st), 0, 0, 0);
      const mist = () => new THREE.SpriteMaterial({ map: K.soft, color: 0xfff4e4, transparent: true, opacity: 0, depthWrite: false });
      st.steam = Array.from({ length: 6 }, () => { const s = prop(st, new THREE.Sprite(mist())); s.renderOrder = 5; return s; });
      st.drops = Array.from({ length: 6 }, () => { const s = prop(st, new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 6), new THREE.MeshStandardMaterial({ color: 0xb9c25a, roughness: 0.1 }))); s.visible = false; return s; });
    },
    update(st, t, dt, snap) {
      if (t >= this.topFrom || st.skipped) { K.chef.root.rotation.y = 0; const p = dropOff(t, 0); snores(st, t); K.chef.pose(p, t, dt, snap); return 0; }
      const e = st.egg, b = bowlAt(t), B = b.p;
      // ----- bowl, tea and steam -----
      st.bowl.position.copy(B); st.bowl.rotation.set(-b.tip, 0, 0);
      st.rings.forEach((r, k) => { const t0 = t > T.out ? T.out + 0.1 : T.dip + 0.35, q = clamp((t - t0 - k * 0.3) / 1.1, 0, 1); r.scale.setScalar(0.03 + q * 0.038); r.material.opacity = q > 0 && q < 1 ? (1 - q) * 0.6 : 0; });
      st.steam.forEach((s, k) => { const l = (t * 0.42 + k / 6) % 1, a = k * 2.4; s.position.set(B.x + Math.cos(a) * 0.035 + Math.sin(l * 6 + k) * 0.012, B.y + TEA + 0.02 + l * 0.2, B.z + Math.sin(a) * 0.035); s.scale.set(0.05 + l * 0.05, 0.09 + l * 0.09, 1); s.material.opacity = Math.sin(l * Math.PI) * 0.5; });

      // ----- Eggplant -----
      const h = e.home, go = (p, more) => act(st, e, { x: p.x - h.x, y: p.y - h.y, z: p.z - h.z, ...more });
      const A = V(0.25, h.y, clamp(h.z, -0.55, -0.36)), A2 = V(0.345, h.y, -0.6), onRim = V(BX - 0.035, TOP + RIM, BZ + 0.064), arc = (a, c, q, high) => { const p = a.clone().lerp(c, smooth(q)); p.y += Math.sin(q * Math.PI) * high; return p; };
      const peep = seg(t, T.stop + 1.35, T.lower - 0.1) * (1 - seg(t, T.lower + 0.2, T.set)), sunk = V(B.x, B.y + (t < T.stop ? 0.06 : 0.054) - peep * 0.026, B.z), q = (a, c) => clamp((t - a) / (c - a), 0, 1);
      const land = t0 => { const k = t - t0; return k > 0 && k < 0.35 ? Math.sin((k / 0.35) * Math.PI) * 0.14 : 0; };
      if (t < T.see) { act(st, e, {}); }
      else if (t < T.go) { const k = seg(t, T.see, T.see + 0.3), c = seg(t, T.go - 0.25, T.go); act(st, e, { sy: 1 + 0.12 * k - 0.24 * c, sx: 1 - 0.06 * k + 0.12 * c, mood: 'hope' }); }
      else if (t < T.over) go(arc(h, A, q(T.go, T.over), 0.17), { rot: -0.1 * Math.sin(q(T.go, T.over) * Math.PI), sy: 1.04 });
      else if (t < T.by) { const k = q(T.over, T.by); go(A.clone().lerp(A2, smooth(k)), { rot: -0.14 * Math.sin(k * Math.PI), sy: 1 - land(T.over), sx: 1 + land(T.over) }); }
      else if (t < T.rim) { const k = q(T.by + 0.15, T.rim), c = seg(t, T.by, T.by + 0.15) * (k > 0 ? 0 : 1); go(arc(A2, onRim, k, 0.1), { sy: 1 - c * 0.15 + (k > 0 && k < 1 ? 0.06 : 0), sx: 1 + c * 0.1 }); }
      else if (t < T.dip) go(onRim, { sy: 1 - land(T.rim), sx: 1 + land(T.rim), rot: Math.sin((t - T.rim) * 14) * 0.08 * (1 - q(T.rim, T.dip)) });
      else if (t < T.soak) { const k = q(T.dip, T.soak); go(arc(onRim, sunk, k, 0.035), { rot: -0.12 * Math.sin(k * Math.PI), mood: 'hope' }); }
      else if (t < T.out) {
        const br = Math.sin((t - T.soak) * 2.2), calm = t < T.stop, fr = t > T.stop && t < T.lower;
        go(sunk.clone().add(V(0, calm ? br * 0.002 - 0.004 * (1 - q(T.soak, T.soak + 0.5)) : 0.004, 0)), { rot: calm ? 0.05 * Math.sin((t - T.soak) * 1.1) : fr ? Math.sin(t * 60) * 0.008 * seg(t, T.stop + 1, T.stop + 1.4) : 0, sy: calm ? 1 + br * 0.012 : 1 + 0.08 * seg(t, T.stop + 0.05, T.stop + 0.15) * (1 - seg(t, T.lower, T.set)), mood: calm ? 'hope' : t < T.sit ? 'shock' : 'hope' });
      } else if (t < T.home) { // out, and home, as if nothing had happened
        const o1 = T.out + 0.4, o2 = T.out + 0.75, o3 = T.home - 0.4;
        if (t < o1) go(arc(sunk, onRim, q(T.out, o1), 0.05), { mood: 'hope' }); else if (t < o2) go(arc(onRim, A2, q(o1, o2), 0.05), {}); else if (t < o3) go(A2.clone().lerp(A, smooth(q(o2, o3))), { rot: 0.1 * Math.sin(q(o2, o3) * Math.PI) }); else go(arc(A, h, q(o3, T.home), 0.17), {});
      } else act(st, e, { sy: 1 - land(T.home), sx: 1 + land(T.home), mood: 'happy' });
      st.drops.forEach((d, k) => { const t0 = T.out + 0.25 + k * 0.17, l = (t - t0) / 0.26; d.visible = l > 0 && l < 1; if (d.visible) { if (d.t0 == null) { d.t0 = 1; d.from = e.s.position.clone().add(V((k % 2 ? 1 : -1) * 0.03, 0.016, 0.004)); } d.position.copy(d.from); d.position.y = lerp(d.from.y, TOP + 0.004, l * l); } });

      // ----- the chef -----
      let p = stand(t); K.chef.root.position.set(CX, 0, SZ); K.chef.root.rotation.y = 0;
      const away = seg(t, 1.2, 1.9) * (1 - seg(t, T.stop - 0.35, T.stop)); // towards the clock, over his shoulder
      const hold = (1 - seg(t, T.down + 0.05, T.down + 0.55)) + seg(t, T.reach, T.lift - 0.05) * (1 - seg(t, T.set + 0.05, T.set + 0.4));
      const up = clamp((B.y - TOP) / (HIGH.y - TOP), 0, 1), wide = Math.sin(up * Math.PI) * 0.014, clear = Math.max(0, 1 - hold) * 0.3, // his hands come from above, clear of the counter's edge, and turn under the bowl as it rises
        no = t > T.set && t < T.sit + 0.4 ? Math.sin((t - T.set) * 13) * 0.16 : 0;
      p.look = [away * 1.25 + no, lerp(0.3, 0.02, up) * (1 - away) - away * 0.12, 0]; p.hold = hold; p.lean = 0.16 - up * 0.14;
      p.left = B.clone().add(V(lerp(0.122, 0.1, up) + wide, lerp(0.1, -0.07, up) + clear, lerp(-0.07, -0.03, up))); p.right = B.clone().add(V(lerp(-0.128, -0.1, up) - wide, lerp(0.1, -0.07, up) + clear, lerp(-0.07, -0.03, up)));
      if (t > T.stop && t < T.lower + 0.4) p.face = 'wide';
      if (t > T.sit) { p = dropOff(t, T.sit, [CX, SZ], 1.3); }

      // ----- signs and sounds -----
      if (t > T.down - 0.05) st.once('set', () => sfx('tok'));
      if (t > T.see) st.once('spring', () => think('spring', spring, over(e, 0.11), 1.5, 0.13));
      if (t > T.stop + 0.7) st.once('q', () => K.bubble('?', innerWidth > innerHeight ? V(CX + 0.13, 1.5, -1.38) : V(CX + 0.04, 1.62, -1.2), 1.5, 0.13));
      const S = window.Sfx, tone = (...a) => S && S.tone && S.tone(...a), noise = (...a) => S && S.noise && S.noise(...a);
      if (t > T.go) st.once('leap', () => tone(330, 392, 0.3, 'sine', 0.07));
      if (t > T.over) st.once('glide', () => noise(0.5, 500, 900, 0.04));
      if (t > T.rim) st.once('perch', () => tone(1047, 1040, 0.25, 'sine', 0.06));
      if (t > T.dip + 0.35) st.once('dip', () => { noise(0.3, 900, 400, 0.08); tone(392, 262, 0.9, 'sine', 0.08, 0.35); });
      if (t > T.stop + 0.05) st.once('gulp', () => tone(262, 523, 0.14, 'sine', 0.08));
      if (t > T.set) st.once('back', () => sfx('tok'));
      if (t > T.sit) st.once('nap', () => sfx('mumble'));
      if (t > T.out) st.once('out', () => { noise(0.25, 500, 1100, 0.06); [0.4, 0.65, 0.9].forEach((d, k) => tone([784, 880, 659][k], 1175, 0.07, 'sine', 0.05, d)); });
      if (t > T.home) st.once('home', () => sfx('land'));
      K.chef.pose(p, t, dt, snap); return 0;
    },
    end() { const st = P; if (st && st.glazes) st.glazes.forEach(x => x.dispose()); },
  };
})();
