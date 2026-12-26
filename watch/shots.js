/* ===== Where the cameras go while the game plays itself: the kitchen behind the board, the short glides that open a board,
   and the walks through the snowy garden. Only cameras and timing: everyone and everything in shot is the game's own. ===== */
const WatchShots = (() => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, lerp = (a, b, k) => a + (b - a) * k;
  const mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  // ---------- behind the board: [camera, looking at, metres of height in view there, how far it wanders] ----------
  const ROOM = {
    nap: [[0.1, 1.42, 0.55], [0.02, 1.14, -1.25], 1.16, 0.1],
    face: [[-0.2, 1.24, 0.1], [0.06, 1.06, -1.05], 0.62, 0.05],
    low: [[-0.75, 1.1, 0.42], [0.02, 1.12, -1.3], 1.05, 0.08],
    street: [[0.5, 1.4, 0.4], [-0.25, 1.42, -2.6], 1.75, 0.12],
    cat: [[0.35, 1.18, 0.55], [0.72, 1.06, -0.9], 0.86, 0.07],
    up: [[0.12, 1.3, 0.35], [0.04, 1.26, -1.25], 0.95, 0.04],
  };
  // a camera that eases from one of those to the next and never quite stands still
  function room(first = 'nap') {
    let from = ROOM[first], to = from, t0 = -99, d = 1, name = first, at = 0;
    const now = t => { const k = smooth((t - t0) / d); return [mix(from[0], to[0], k), mix(from[1], to[1], k), lerp(from[2], to[2], k), lerp(from[3], to[3], k)]; };
    const film = (cam, v, t) => {
      at = t; const [p, l, span, w] = now(t), asp = v.w / v.h, s = Math.max(span, span / Math.max(0.6, asp)) * (1 - 0.05 * Math.sin(t * 0.11));
      cam.position.set(p[0] + Math.sin(t * 0.16) * w, p[1] + Math.sin(t * 0.11 + 1) * w * 0.35, p[2] + Math.sin(t * 0.09 + 2) * w * 0.5);
      const dist = Math.hypot(cam.position.x - l[0], cam.position.y - l[1], cam.position.z - l[2]);
      cam.fov = clamp((2 * Math.atan((s * innerHeight) / v.h / 2 / dist) * 180) / Math.PI, 8, 95); cam.up.set(0, 1, 0);
      cam.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - (v.x + v.w / 2), innerHeight / 2 - (v.y + v.h / 2), innerWidth, innerHeight); cam.lookAt(l[0], l[1], l[2]);
    };
    film.go = (n, secs = 6) => { if (n === name || !ROOM[n]) return; from = now(at); to = ROOM[n]; t0 = at; d = secs; name = n; };
    Object.defineProperty(film, 'name', { get: () => name });
    return film;
  }

  // ---------- glides: the camera drifts over the scared veg and the sleeping chef, then comes down onto the board ----------
  const GLIDES = {
    over: { time: 'midnight', cam: [[0, [-0.62, 1.06, 0.42], [0.05, 1.0, -0.5], 40], [2.6, [-0.25, 1.12, 0.52], [0.02, 1.02, -0.75], 40], [5.2, [0.25, 1.32, 0.66], [0, 1.0, -0.72], 42]] },
    along: { time: 'dusk', cam: [[0, [0.95, 1.12, 0.1], [0.05, 1.02, -0.6], 38], [3.0, [0.55, 1.1, 0.42], [-0.05, 1.03, -0.8], 40], [5.2, [0.1, 1.36, 0.7], [0, 1.0, -0.7], 42]] },
    face: { time: 'midnight', cam: [[0, [0.18, 1.12, -0.42], [0.1, 1.07, -1.1], 34], [2.4, [0.1, 1.16, -0.1], [0.04, 1.05, -0.95], 38], [5.2, [0, 1.42, 0.66], [0, 1.0, -0.62], 44]] },
    crowd: { time: 'tea', cam: [[0, [-0.34, 1.0, 0.16], [0.12, 0.99, -0.3], 36], [2.8, [0.34, 1.09, 0.3], [-0.02, 0.99, -0.36], 40], [5.2, [0.12, 1.34, 0.72], [0, 1.0, -0.6], 44]] },
  };
  // Seen from straight above, a board on the left of the picture shows where the counter stops. This runs the wood on, only
  // while the camera is up there.
  function longCounter({ THREE, K }, scene) {
    const c = K.counter, w = 3.5, more = 2.6;
    for (const s of [-1, 1]) {
      const g = new THREE.BoxGeometry(more, 0.002, 1.54), m = c.material.clone(); m.map = c.material.map.clone(); m.map.repeat.set((2.4 * more) / w, 1); m.map.offset.set(s > 0 ? 2.4 : -(2.4 * more) / w, 0); m.map.needsUpdate = true; m.transparent = true;
      const x = new THREE.Mesh(g, m); x.position.copy(c.position); x.position.x += s * (w + more) / 2; x.position.y += 0.034; x.receiveShadow = true; scene.add(x);
      x.onBeforeRender = (r, sc, cam) => { m.opacity = smooth((cam.position.y - 1.95) / 0.5); };
    }
    // and the camera rises through the ceiling beams, so they melt away in front of it
    const beams = []; scene.traverse(o => { const p = o.geometry && o.geometry.parameters; if (p && p.depth === 6 && p.height === 0.18) beams.push(o); });
    beams.forEach(b => { const m = (b.material = b.material.clone()); m.transparent = true; b.onBeforeRender = (r, sc, cam) => { m.opacity = 1 - smooth((cam.position.y - 1.9) / 0.4); m.depthWrite = m.opacity > 0.5; }; });
  }
  let built = false;
  function addGlides(Scenes) {
    for (const [name, g] of Object.entries(GLIDES)) Scenes.add('glide-' + name, k => (built || (built = true, longCounter(k, Scenes.share().scene)), {
      time: g.time, dur: 7.6, topFrom: 4.9, cam: g.cam,
      start(st) { k.K.chef.root.position.copy(k.ROOM.nap); k.K.chef.root.rotation.set(0, 0, 0); k.K.crate.visible = false; },
      update(st, t, dt, snap) {
        const b = Math.floor((t + 1) / 1.8); if (b !== st.z) { st.z = b; k.snoreZ(k.headAt()); }
        // a hop of nerves runs through them, and one or two look round
        st.spr.forEach(v => { const u = (t * 0.9 - v.seed) % 5; if (u > 0 && u < 0.4 && t < 4.6) { v.land = t - 0.02; } st.setMood(v, t < 4.4 && Math.sin(t * 1.3 + v.seed * 3) > 0.82 ? 'shock' : 'scared'); });
        k.K.chef.pose(k.napPose(t + 4), t, dt, snap); return 0;
      },
    }));
  }

  // ---------- the garden. z runs from the back door (0) down the hill; every camera looks up at the lit window ----------
  const film = (f, fov) => Object.assign(f, { fov });
  const GARDEN = {
    // up the stepping stones, low between the beds
    walk: secs => film((t, g) => { const end = g.rowZ(Math.ceil(g.N / g.PER) - 1), u = smooth(t / secs), z = lerp(end + 1.7, Math.min(end, 2.6), u); g.P0.set(g.pathX(z) + 0.1 + Math.sin(t * 0.3) * 0.12, g.baseY(0, z) + lerp(0.62, 0.8, u), z + 1.2); g.L0.set(g.pathX(z - 2.2) + 0.05, g.baseY(0, z - 2.2) + 0.42 + u * 0.4, z - 2.6); return { rate: 14 }; }, 42),
    // from the newest faces back and up until the whole hill and the house are in view
    rise: secs => film((t, g) => { const end = g.rowZ(Math.ceil(g.N / g.PER) - 1), u = smooth(t / secs), k = clamp(g.N / 60, 0.12, 0.78), z = lerp(end + 1.6, end + 2.6 + k * 2.6, u); g.P0.set(lerp(-0.5, 1.25, u), g.baseY(0, end) + lerp(0.55, 1.5 + k * 3.1, u), z); g.L0.set(lerp(0.2, -0.1, u), g.baseY(0, end) + lerp(0.25, 0.5 + k * 0.6, u), lerp(end, end - 1.5 - k * 4, u)); return { rate: 14 }; }, 40),
    // sideways along the front bed, lanterns soft behind
    along: secs => film((t, g) => { const row = Math.max(0, Math.ceil(g.N / g.PER) - 1), z = g.rowZ(row), u = smooth(t / secs); g.P0.set(lerp(-1.75, 1.35, u), g.baseY(0, z) + 0.46, z + 1.5); g.L0.set(lerp(-1.15, 0.75, u), g.baseY(0, z) + 0.26, z - 0.3); return { rate: 14 }; }, 36),
    // at the back door, for the chef coming out to look
    door: () => film((t, g) => { if (g.check) return null; const z = 4.6 - smooth(t / 5) * 0.5; g.P0.set(0.75, 1.0 + smooth(t / 5) * 0.12, z); g.L0.set(0.1, 0.72, 0.4); return { rate: 14 }; }),
    // the game's own cameras (arrivals and the wide view)
    own: () => null,
  };
  return { room, addGlides, GLIDES, GARDEN };
})();
