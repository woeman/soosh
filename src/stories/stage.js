/* ===== The stage for the chapter stories: what every chapter's scene is built from. One file per chapter follows. See STAGE.md. ===== */
const COUNTER = ROOM.counterTop, CELL = st => (st.o.cs / st.o.rect.w) * st.bwW; // one square of the board, in metres
const VEG = { cucumber: 0, carrot: 1, avocado: 2, radish: 3, shiitake: 4, lemon: 5, eggplant: 6 };

// the veg of this kind closest to a square (column, row); not one that already has a part
function cast(st, kind, x, y) {
  const free = st.spr.filter(v => !v.part), kin = free.filter(v => v.p.t === kind && !v.p.s), from = kin.length ? kin : free;
  const v = from.sort((a, b) => Math.hypot(a.p.x - x, a.p.y - y) - Math.hypot(b.p.x - x, b.p.y - y))[0] || st.spr[0];
  v.part = true; return v;
}
// an actor's whole picture for this moment. x, y, z are metres from home; rot in radians; sx, sy squash about the feet
function act(st, v, { x = 0, y = 0, z = 0, rot = 0, sx = 1, sy = 1, mood, size = 1 }) {
  v.own = true; v.s.visible = true; v.s.position.set(v.home.x + x, v.home.y + y, v.home.z + z); v.s.material.rotation = rot; v.s.scale.set(v.size * sx * size, v.size * sy * size, 1); if (mood) st.setMood(v, mood);
}
const rest = v => { v.own = false; v.s.material.rotation = 0; }; // back to shivering in their own square
// n little hops from a to b (offsets [x, y, z] from home) between t0 and t1, landing with a squash. Hand the answer to act().
function hops(t, t0, t1, a, b, n = 3, high = 0.05) {
  const q = clamp((t - t0) / (t1 - t0), 0, 1), s = q * n, k = Math.min(n - 1, Math.floor(s)), f = q >= 1 ? 1 : s - k, go = (k + smooth(f)) / n, up = Math.sin(f * Math.PI);
  const sq = q > 0 && q < 1 ? Math.max(0, 1 - Math.min(f, 1 - f) * 7) : 0;
  return { x: lerp(a[0], b[0], go), y: lerp(a[1], b[1], go) + up * high, z: lerp(a[2], b[2], go), sx: 1 + sq * 0.14 - up * 0.05, sy: 1 - sq * 0.17 + up * 0.07 };
}
const mood = (st, m, but = []) => st.spr.forEach(v => { if (!but.includes(v)) st.setMood(v, m); });
// a prop: any three.js object. It leaves with the scene, and disappears when the player skips
function prop(st, o, x = 0, y = 0, z = 0) { o.position.set(x, y, z); o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); st.group.add(o); (st.props = st.props || []).push(o); return o; }
// a small flat picture drawn in code (draw gets a 128 px canvas), always facing the camera. size in metres
function picture(st, draw, size, x, y, z) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ctex(128, 128, draw), transparent: true, depthWrite: false, toneMapped: false })); s.scale.setScalar(size); s.renderOrder = 4; return prop(st, s, x, y, z);
}
// a bubble with a picture in it instead of a sign. Same name, same picture: it's only drawn once
function think(name, draw, at, life = 1.8, size = 0.24) {
  if (!K.bubbleTex[name]) K.bubbleTex[name] = texBubble(' ', x => { x.save(); x.translate(128, 110); draw(x); x.restore(); });
  K.bubble(name, at, life, size);
}
const thinkVeg = (st, kind, m, at, life, size) => think('veg' + kind + m, x => x.drawImage(st.o.pieceTex(kind, 0, m), -66, -70, 132, 132), at, life, size);
const over = (v, up = 0.1) => v.s.position.clone().add(V(0, up, 0)); // just above an actor, for bubbles
const byChef = (up = 1.5) => V(K.chef.root.position.x + 0.27, up, K.chef.root.position.z + 0.2); // beside his head when he stands

// He sits down on his stool and drops off: 0.8 s to sit, `slow` s to nod off, then asleep for good. Returns his pose.
function dropOff(t, t0, from = [-0.05, SZ], slow = 1.8) {
  const q = seg(t, t0, t0 + 0.8), r = K.chef.root, n = ROOM.nap;
  r.position.set(lerp(from[0], n.x, q), lerp(0, n.y, q), lerp(from[1], n.z, q)); r.rotation.y *= 0.8;
  if (t > t0 + 0.8 + slow) return napPose(t);
  const p = doze(clamp((t - t0 - 0.8) / slow, 0, 1)); if (t < t0 + 0.8) p.time = 1; return p;
}
const seated = () => { K.chef.root.position.copy(ROOM.nap); K.chef.root.rotation.set(0, 0, 0); };
// awake at the counter, sitting: how = 0 drowsy to 1 bolt upright, turn = where his head points (-1..1)
const sitUp = (t, how = 1, turn = 0, face = 'awake') => ({ clip: 'Sleep_on_Desk', time: 17 + how * 1.35, fade: 0.15, face, head: [-0.42, turn * 0.5, 0] });
// snores while asleep, one breath every 2.2 s
function snores(st, t) { const n = Math.floor(t / 2.2); if (n !== st.lastZ) { st.lastZ = n; if (!st.skipped) { snoreZ(headAt()); if (n % 2 === 0) sfx('snore', 0.7); } } }
