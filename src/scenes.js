/* ===== What happens in the 3D kitchen: the story scenes, and the live view of the sleeping chef behind the board.
   Each story scene ends by gliding down onto the board, then play goes back to 2D. ===== */
const canvas = document.getElementById('three');
const sfx = (n, a) => { try { window.Sfx && window.Sfx[n] && window.Sfx[n](a); } catch (e) {} };

let R = null, scene, cam, K = null, assets = null, ready = false, failed = false;
let quality = Math.min(window.devicePixelRatio || 1, 1.75);
const loading = (async () => {
  try {
    R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    assets = await loadAssets();
    R.setPixelRatio(quality);
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
    scene = new THREE.Scene(); scene.background = new THREE.Color(0x120e10);
    cam = new THREE.PerspectiveCamera(45, 1, 0.05, 30);
    K = buildKitchen(R, scene, assets);
    K.setNight(true); K.chef.root.position.copy(ROOM.nap); K.chef.pose(napPose(8), 0, 0, true);
    if (R.compileAsync) await R.compileAsync(scene, cam);
    if (failed || R.getContext().isContextLost()) throw new Error('the graphics were taken away while loading');
    ready = true;
  } catch (e) { failed = true; console.warn('The 3D kitchen could not start, so the game plays without it.', e); }
  return ready;
})();

// ---------- the board and its veg, in 3D ----------
let P = null; // the story scene being shown
let O = null;
const keys = new Set();
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(); if ('ijkl'.includes(k) && Scenes.active) { keys.add(k); e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); drag = null; });
let drag = null;
canvas.addEventListener('pointerdown', e => { if (!drag) drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
addEventListener('pointermove', e => { if (!drag || !P || e.pointerId !== drag.id) return; P.yaw -= (e.clientX - drag.x) * 0.006; P.pitch = clamp(P.pitch + (e.clientY - drag.y) * 0.004, -0.5, 0.6); drag.x = e.clientX; drag.y = e.clientY; });
['pointerup', 'pointercancel'].forEach(n => addEventListener(n, e => { if (drag && drag.id === e.pointerId) drag = null; }));

function boardTexture(o) {
  // the 2D board picture, with its frost, so the hand-over is seamless
  const src = o.board, c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d'); x.fillStyle = '#c8955a'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0);
  const sc = src.width / o.rect.w; x.scale(sc, sc);
  (o.frost || []).forEach((f, i) => { if (f > 0) Art.frost(x, o.pad + (i % o.W) * o.cs, o.pad + Math.floor(i / o.W) * o.cs, o.cs, f, 0.5); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const texCache = new Map();
function pieceTex(t, s, mood) {
  const k = t + ':' + s + ':' + mood;
  if (!texCache.has(k)) { const tx = new THREE.CanvasTexture(O.pieceTex(t, s, mood)); tx.colorSpace = THREE.SRGBColorSpace; texCache.set(k, tx); }
  return texCache.get(k);
}
function roundedSlab(w, h, r, depth) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); return g;
}
function setupPlay(name, o) {
  O = o;
  const group = new THREE.Group(); scene.add(group);
  const bwW = BOARD.w, bhW = BOARD.w * (o.rect.h / o.rect.w), m2w = bwW / o.rect.w; // metres per screen px of the 2D board
  const tex = boardTexture(o), rad = o.cs * 0.45 * m2w, thick = 0.04;
  const slab = new THREE.Mesh(roundedSlab(bwW, bhW, rad, thick), new THREE.MeshStandardMaterial({ color: 0xb98550, roughness: 0.6 }));
  slab.position.set(BOARD.x, BOARD.top - thick, BOARD.z); slab.castShadow = slab.receiveShadow = true; group.add(slab);
  // two pictures of the top: one lit by the room, and one exactly as the 2D board looks, faded in as the camera comes down
  const topGeo = new THREE.PlaneGeometry(bwW, bhW); topGeo.rotateX(-Math.PI / 2);
  const cut = { map: tex, alphaMap: null, transparent: true };
  const mask = ctex(256, Math.round(256 * bhW / bwW), (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; Art.rr(x, 0, 0, w, h, (rad / bwW) * w); x.fill(); }); mask.colorSpace = THREE.NoColorSpace; cut.alphaMap = mask;
  const lit = new THREE.Mesh(topGeo, new THREE.MeshStandardMaterial({ ...cut, color: 0xd2b590, roughness: 0.6 })); lit.position.set(BOARD.x, BOARD.top + 0.0008, BOARD.z); lit.receiveShadow = true; group.add(lit);
  const flat = new THREE.Mesh(topGeo, new THREE.MeshBasicMaterial({ ...cut, toneMapped: false, opacity: 0 })); flat.position.set(BOARD.x, BOARD.top + 0.0016, BOARD.z); flat.renderOrder = 1; group.add(flat);
  const knife = K.makeKnife();
  const kx2d = o.rect.w - o.pad - o.cs * 1.25, ky2d = o.pad * 0.36;
  const knifeHome = V(BOARD.x - bwW / 2 + kx2d * m2w, BOARD.top + 0.012, BOARD.z - bhW / 2 + ky2d * m2w);
  knife.position.copy(knifeHome); knife.scale.setScalar(1.15); group.add(knife);
  const cellW = o.cs * m2w, n = o.pieces.length;
  const blobs = new THREE.InstancedMesh(new THREE.PlaneGeometry(cellW * 0.95, cellW * 0.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: K.soft, color: 0x2a1408, transparent: true, opacity: 0.6, depthWrite: false }), Math.max(1, n)); blobs.renderOrder = 2; blobs.frustumCulled = false; group.add(blobs);
  const spr = o.pieces.map((p, k) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: null, transparent: true, depthWrite: true, alphaTest: 0.08, toneMapped: false }));
    const home = V(BOARD.x - bwW / 2 + (o.pad + (p.x + 0.5) * o.cs) * m2w, BOARD.top + 0.004, BOARD.z - bhW / 2 + (o.pad + (p.y + 0.5) * o.cs) * m2w);
    const size = (128 / (128 * 0.33)) * (o.cs * 0.4) * m2w; // same size as the 2D piece
    s.scale.setScalar(size); s.center.set(0.5, 0.16); s.position.copy(home); s.renderOrder = 3; group.add(s);
    return { s, p, home, size, mood: '', seed: Math.random() * 10, k, fly: null, lift: 0 };
  });
  const setMood = (v, mood) => { if (v.mood !== mood) { v.mood = mood; v.s.material.map = pieceTex(v.p.t, v.p.s, mood); v.s.material.needsUpdate = true; } };
  spr.forEach(v => setMood(v, 'scared'));
  const st = { name, o, group, spr, setMood, knife, knifeHome, flat, blobs, tex, mask, t: 0, yaw: 0, pitch: 0, fired: new Set(), skipped: false, bwW, bhW, heading: 0, once(k, f) { if (!this.fired.has(k)) { this.fired.add(k); if (!(this.skipped && this.def.time)) f(); } } };
  tint(st, 0);
  return st;
}
// how the veg pictures sit in the room's light: 0 = in the room, 1 = exactly as in the 2D game
const roomTint = new THREE.Color();
function tint(st, k) { roomTint.set(K.vegTint); st.spr.forEach(v => { v.s.material.color.copy(roomTint).lerp(WHITE, k); }); st.flat.material.opacity = k; }
const WHITE = new THREE.Color(1, 1, 1), M4 = new THREE.Matrix4();
function shiver(st, t) {
  st.spr.forEach(v => {
    if (!v.fly && v.s.visible && !v.own) {
      // little bursts of shaking, blinks, and the odd nervous hop
      const burstK = Math.sin(t * 0.9 + v.seed * 7) > 0.75 ? 1 : 0.25, sh = reduced ? 0 : (v.mood === 'shock' ? 0.0035 : 0.0015 * burstK);
      v.s.position.x = v.home.x + Math.sin(t * 55 + v.seed) * sh; v.s.position.y = v.home.y; v.s.position.z = v.home.z;
      const land = v.land != null ? Math.max(0, 1 - (t - v.land) * 3.2) * Math.sin((t - v.land) * 22) : 0, br = Math.sin(t * 3 + v.seed) * 0.012;
      v.s.scale.set(v.size * (1 + land * 0.16 - br), v.size * (1 - land * 0.2 + br), 1);
    }
    const up = Math.max(0, v.s.position.y - v.home.y), k = v.s.visible ? Math.max(0, 1 - up * 4) : 0;
    M4.makeScale(k || 0.0001, 1, k || 0.0001).setPosition(v.s.position.x, BOARD.top + 0.003, v.s.position.z + 0.004); st.blobs.setMatrixAt(v.k, M4);
  });
  st.blobs.instanceMatrix.needsUpdate = true;
}

// ---------- camera ----------
// top-down pose that lines the board up with the 2D board on screen
function topPose(st) {
  const o = st.o, Wp = innerWidth, Hp = innerHeight, fov = 24, f = (fov * Math.PI) / 180;
  const s = o.rect.w / st.bwW, d = Hp / (2 * Math.tan(f / 2) * s);
  const dxp = o.rect.x + o.rect.w / 2 - Wp / 2, dyp = o.rect.y + o.rect.h / 2 - Hp / 2;
  const look = V(BOARD.x - dxp / s, BOARD.top, BOARD.z - dyp / s);
  return { pos: look.clone().add(V(0, d, 0.0001)), look, fov, up: V(0, 0, -1) };
}
// camera keys: [time, [pos], [look], fov]
function camAt(list, t) {
  let a = list[0], b = list[list.length - 1];
  for (let k = 0; k < list.length - 1; k++) if (t >= list[k][0] && t <= list[k + 1][0]) { a = list[k]; b = list[k + 1]; break; }
  if (t < list[0][0]) b = a; else if (t > list[list.length - 1][0]) a = b;
  const q = a === b ? 1 : smooth((t - a[0]) / (b[0] - a[0]));
  // keep about the same width of view on a tall phone screen
  const asp = innerWidth / innerHeight, f = lerp(a[3] || 45, b[3] || 45, q), kk = Math.pow(Math.max(1, 1.05 / asp), 0.7);
  const fov = Math.min(88, (2 * Math.atan(Math.tan((f * Math.PI) / 360) * kk) * 180) / Math.PI);
  return { pos: V(...a[1]).lerp(V(...b[1]), q), look: V(...a[2]).lerp(V(...b[2]), q), fov };
}

// ---------- chef helpers ----------
function walkTo(path, t) {
  // path: [[t, x, z], ...] returns where he is, which way he faces, and how far he has walked
  let far = 0;
  if (t <= path[0][0]) return { x: path[0][1], z: path[0][2], walking: false, far };
  for (let k = 0; k < path.length - 1; k++) {
    const [t0, x0, z0] = path[k], [t1, x1, z1] = path[k + 1], len = Math.hypot(x1 - x0, z1 - z0);
    if (t <= t1) { const q = (t - t0) / (t1 - t0), moving = len > 0.05; return { x: lerp(x0, x1, q), z: lerp(z0, z1, q), walking: moving, heading: moving ? Math.atan2(x1 - x0, z1 - z0) : null, far: far + len * q }; }
    far += len;
  }
  const l = path[path.length - 1]; return { x: l[1], z: l[2], walking: false, far };
}
function place(st, w, dt) {
  const r = K.chef.root; r.position.set(w.x, w.y || 0, w.z);
  let d = (w.heading == null ? 0 : w.heading) - r.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
  r.rotation.y += d * (1 - Math.exp(-dt * (w.walking ? 9 : 6)));
  const step = Math.floor((w.far / 0.57)); if (w.walking && step !== st.lastStep) { st.lastStep = step; sfx('step'); }
}
const stand = t => ({ clip: 'Confused_Scratch', time: 0.12 + Math.sin(t * 0.8) * 0.1, fade: 0.2 });
const walkPose = w => ({ clip: 'Casual_Walk', time: w.far / WALK_SPEED, fade: 0.13 });
// asleep at the counter. The recording lies still from 6 s to 16.5 s.
const NAP_HEAD = [-0.3, 0.4, -0.6]; // his cheek on his arm, face towards us
function napPose(t) { return { clip: 'Sleep_on_Desk', time: 11 + Math.sin(t * 0.21) * 4.5, fade: 0.3, face: 'sleep', sleep: true, sunk: true, head: NAP_HEAD }; }
const doze = q => ({ clip: 'Sleep_on_Desk', time: 2.8 + q * 3.6, fade: 0.28, face: q > 0.12 ? 'sleep' : 'awake', sleep: q > 0.6, sunk: true, head: NAP_HEAD.map(v => v * smooth((q - 0.3) / 0.7)) });

const tmp = V(0, 0, 0);
const crateGrip = s => K.crate.localToWorld(V(s * 0.265, 0.1, 0.0));
// the crate held in front of him while he walks
function carry(pose) {
  const r = K.chef.root; r.updateMatrixWorld(true);
  K.crate.visible = true; K.crate.position.copy(r.localToWorld(tmp.set(0, 0.98 + Math.sin(pose.time * 12) * 0.006, 0.4))); K.crate.rotation.set(0.06, r.rotation.y, 0, 'YXZ'); K.crate.updateMatrixWorld(true);
  pose.left = crateGrip(1); pose.right = crateGrip(-1); pose.hold = 1; pose.lean = -0.06;
}
function pour(pose, k) { // k: how far it's tipped
  K.crate.visible = true; K.crate.position.set(-0.05, 1.1 + k * 0.08, -0.87); K.crate.rotation.set(k * 1.05, 0, 0); K.crate.updateMatrixWorld(true);
  pose.left = crateGrip(1); pose.right = crateGrip(-1); pose.hold = 1; pose.lean = 0.16 + k * 0.14; pose.look = [0, 0.3, 0];
}
function restCrate(hide) { K.crate.position.set(-1.12, 0.922, -0.22); K.crate.rotation.set(0, 0.22, 0); K.crate.inside.visible = false; K.crate.visible = !hide; }
function fillCrate(n) {
  K.crate.inside.clear(); K.crate.inside.visible = true;
  for (let k = 0; k < n; k++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pieceTex((k * 3 + 1) % 7, 0, 'scared'), transparent: true, alphaTest: 0.08, toneMapped: false, color: 0xe8ccb0 }));
    s.scale.setScalar(0.14); s.center.set(0.5, 0.2); s.position.set(-0.16 + (k % 4) * 0.107, 0.11 + ((k / 4) | 0) * 0.012, 0.07 - ((k / 4) | 0) * 0.12);
    K.crate.inside.add(s);
  }
}
function fly(list, t0, gap, from) { list.forEach((v, j) => { v.fly = { t0: t0 + j * gap, from: from.clone().add(V((Math.random() - 0.5) * 0.3, 0, (Math.random() - 0.5) * 0.08)) }; v.s.visible = false; }); }
function tickFly(st, v, t) {
  if (!v.fly) return;
  const q = (t - v.fly.t0) / 0.55;
  if (q < 0) { v.s.visible = false; return; }
  v.s.visible = true;
  if (q >= 1) { v.s.position.copy(v.home); v.s.material.rotation = 0; v.fly = null; v.land = t; if (Math.random() < 0.35) sfx('land'); return; }
  v.s.position.lerpVectors(v.fly.from, v.home, q); v.s.position.y += Math.sin(q * Math.PI) * 0.16; v.s.material.rotation = (1 - q) * Math.sin(v.seed * 9) * 4;
}
function snoreZ(at, k = 1) { K.bubble('z', at, 2.6, 0.12 * k); }
function headAt(up = 0.3) { return K.chef.B.Head.getWorldPosition(V(0, 0, 0)).add(V(0.12, up, 0.06)); }

// ---------- the story scenes ----------
const { door: DX, noren: NX, stand: SZ } = ROOM;
const SCENES = {
  intro: {
    dur: 17, night: false, topFrom: 14.2,
    cam: [[0, [-1.25, 1.62, 1.0], [-2.3, 1.15, -2.6], 44], [1.5, [-0.9, 1.6, 0.9], [-2.2, 1.15, -2.0], 44], [3.4, [0.55, 1.5, 0.95], [-0.05, 1.12, -1.15], 44], [5.2, [0.45, 1.58, 0.72], [0, 1.05, -0.9], 44], [6.6, [-0.42, 1.28, 0.5], [0.02, 1.16, -1.1], 40], [9.4, [-0.3, 1.32, 0.42], [0.02, 1.16, -1.1], 38], [10.6, [0.35, 1.5, 0.85], [0, 1.08, -1.1], 42], [13.8, [0.2, 1.6, 0.8], [0, 1.0, -0.8], 42]],
    start(st) { st.spr.forEach(v => (v.s.visible = false)); fillCrate(8); st.rod = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xc9ced4, metalness: 1, roughness: 0.3 })); st.rod.visible = false; st.group.add(st.rod); },
    update(st, t, dt, snap) {
      const w = walkTo([[0.35, DX, -3.6], [1.7, DX, -1.75], [3.4, -0.05, SZ]], t);
      const cold = seg(t, 0, 0.6) - seg(t, 2.2, 3.1);
      let p = w.walking ? walkPose(w) : stand(t);
      st.once('door', () => { sfx('door'); sfx('cold'); });
      if (t < 3.6) { place(st, w, dt); carry(p); }
      else if (t < 5.7) { place(st, w, dt); pour(p, seg(t, 3.7, 4.3) - seg(t, 5.1, 5.6)); }
      else if (t < 6) { place(st, w, dt); restCrate(); }
      else if (t < 9.6) {
        // sharpening the knife
        place(st, w, dt); restCrate();
        const k = seg(t, 6, 6.5) - seg(t, 9.2, 9.6), s = Math.sin((t - 6.4) * 8), on = t > 6.4 && t < 9.2;
        p.left = V(0.17, 1.2, -1.02); p.right = V(-0.17 + s * 0.05, 1.2 + s * 0.05, -0.99); p.hold = k; p.look = [0, 0.18, 0]; p.face = 'happy';
        st.rod.visible = k > 0.6; st.rod.position.set(0.1, 1.33, -0.93); st.rod.rotation.set(0.1, 0, 0.5);
        if (k > 0.6) { st.knife.position.set(-0.035 + s * 0.05, 1.25 + s * 0.05, -0.905); st.knife.rotation.set(-Math.PI / 2 + 0.3, Math.PI, 0.35, 'ZYX'); }
        const stroke = Math.floor(((t - 6.4) * 8) / Math.PI); if (on && stroke !== st.lastStroke) { st.lastStroke = stroke; sfx('shing'); }
      } else {
        // a long day: he sits, and nods off
        st.rod.visible = false; restCrate(); const q = seg(t, 9.6, 10.5);
        K.chef.root.position.set(lerp(-0.05, ROOM.nap.x, q), lerp(0, ROOM.nap.y, q), lerp(SZ, ROOM.nap.z, q)); K.chef.root.rotation.y *= 0.8;
        p = doze(clamp((t - 10.5) / 2.4, 0, 1)); if (t < 10.5) { p.time = 1; }
        if (t > 12.6) p = napPose(t);
      }
      if (t > 9.4 || t < 6.4) { st.knife.position.copy(st.knifeHome); st.knife.rotation.set(0, 0, 0); }
      if (t > 3.95) st.once('fly', () => { K.crate.inside.visible = false; fly(st.spr, 3.95, 1.2 / Math.max(1, st.spr.length), V(-0.05, 1.12, -0.72)); });
      if (t > 6.7) st.once('panic', () => { st.spr.forEach(v => st.setMood(v, 'shock')); st.spr.filter((_, k) => k % 11 === 0).forEach(v => K.bubble('!', v.home.clone().add(V(0, 0.09, 0)), 1.6, 0.09)); sfx('eep'); });
      if (t > 12.5) { st.once('relief', () => { st.spr.forEach(v => st.setMood(v, 'scared')); }); const n = Math.floor((t - 12.5) / 1.1); if (n !== st.lastZ && t < 15) { st.lastZ = n; if (n % 2 === 0) sfx('snore'); snoreZ(headAt()); } }
      if (t > 13.2) st.once('hope', () => st.spr.filter((_, k) => k % 5 === 0).forEach(v => st.setMood(v, 'hope')));
      K.chef.pose(p, t, dt, snap); return cold;
    },
  },
  restock: {
    dur: 19, night: false, topFrom: 16.4,
    cam: [[0, [1.25, 1.6, 1.0], [2.3, 1.15, -2.4], 44], [1.4, [1.0, 1.6, 0.9], [1.9, 1.15, -1.9], 44], [3.0, [0.4, 1.48, 0.3], [0.02, 1.32, -1.3], 40], [5.4, [0.25, 1.45, 0.25], [0, 1.32, -1.3], 38], [7.0, [-0.6, 1.6, 0.7], [-1.9, 1.15, -2.0], 46], [9.0, [-0.5, 1.6, 0.7], [-2.1, 1.15, -2.2], 46], [11.4, [0.5, 1.5, 0.9], [0, 1.1, -1.15], 44], [13.6, [0.35, 1.55, 0.75], [0, 1.02, -0.8], 42], [16, [0.2, 1.6, 0.8], [0, 1.0, -0.8], 42]],
    start(st) { st.spr.forEach(v => { v.missing = Math.random() < 0.5; v.s.visible = !v.missing; }); fillCrate(8); }, // some veg have gone
    update(st, t, dt, snap) {
      const w = walkTo([[0, NX, -3.6], [1.2, NX - 0.1, -1.75], [3.0, 0.02, SZ], [5.6, 0.02, SZ], [7.2, DX, -1.75], [8.3, DX, -3.65], [8.7, DX, -3.65], [9.9, DX, -1.75], [11.6, -0.05, SZ]], t);
      let p = w.walking ? walkPose(w) : stand(t);
      const cold = seg(t, 6.6, 7.2) - seg(t, 10.2, 11.0);
      if (t > 6.6) st.once('door', () => { sfx('door'); sfx('cold'); });
      if (t < 13.9) place(st, w, dt);
      if (t < 8.4) K.crate.visible = false;
      if (t > 3.0 && t < 5.6) { // "weren't there more of you?"
        p = { clip: 'Confused_Scratch', time: 0.5 + (t - 3.0) * 1.15, fade: 0.2, look: [Math.sin(t * 2) * 0.12, 0.2, 0], face: t < 3.9 ? 'wide' : 'awake' };
        st.once('q', () => K.bubble('?', V(0.27, 1.5, -1.2), 1.8, 0.24));
        st.once('stare', () => st.spr.forEach(v => st.setMood(v, 'shock')));
      }
      if (t > 8.4 && t < 11.8) carry(p);
      else if (t >= 11.8 && t < 13.7) pour(p, seg(t, 11.9, 12.4) - seg(t, 13.1, 13.6));
      else if (t >= 13.7) {
        restCrate(); const q = seg(t, 13.9, 14.7);
        if (t > 13.9) { K.chef.root.position.set(lerp(-0.05, ROOM.nap.x, q), lerp(0, ROOM.nap.y, q), lerp(SZ, ROOM.nap.z, q)); K.chef.root.rotation.y *= 0.8; p = doze(clamp((t - 14.7) / 1.6, 0, 1)); if (t < 14.7) p.time = 1; if (t > 16.2) p = napPose(t); }
      }
      if (t > 12.1) st.once('fly', () => { K.crate.inside.visible = false; const gone = st.spr.filter(v => v.missing); fly(gone, 12.1, 1.0 / Math.max(1, gone.length), V(-0.05, 1.12, -0.72)); });
      if (t > 14) st.once('calm', () => st.spr.forEach(v => st.setMood(v, 'scared')));
      if (t > 16.2) st.once('z', () => { sfx('snore'); snoreZ(headAt()); });
      K.chef.pose(p, t, dt, snap); return cold;
    },
  },
  sleep: {
    dur: 14, night: true, topFrom: 11.4,
    cam: [[0, [-1.5, 1.75, 1.3], [0.4, 1.15, -1.6], 48], [4.2, [1.15, 1.5, 0.75], [0, 1.05, -1.1], 42], [5.4, [0.42, 1.2, 0.38], [0.1, 0.98, -0.5], 40], [7.0, [0.38, 1.2, 0.36], [0.1, 1.0, -0.6], 40], [7.6, [0.24, 1.32, 0.3], [0, 1.14, -1.1], 42], [9.6, [0.22, 1.34, 0.4], [0, 1.1, -1.1], 42], [11.2, [0.2, 1.6, 0.8], [0, 1.0, -0.8], 42]],
    start(st) { K.crate.visible = false; K.chef.root.position.copy(ROOM.nap); K.chef.root.rotation.set(0, 0, 0); st.brave = st.spr.slice().sort((a, b) => b.p.x - a.p.x || a.p.y - b.p.y)[3] || st.spr[0]; if (st.brave) st.brave.own = true; },
    update(st, t, dt, snap) {
      let p = napPose(t);
      if (t > 6.9 && t < 9.4) { // he half wakes, looks about, and drops off again
        const q = t - 6.9; p = q < 1.5 ? { clip: 'Sleep_on_Desk', time: 17 + Math.min(1.3, q * 2.6), fade: 0.1, face: q > 0.2 ? 'wide' : 'sleep', head: [-0.42, Math.sin(q * 4.2) * 0.45, 0] } : doze(clamp((q - 1.5) / 1.0, 0, 1)); if (q >= 1.5) p.time = 3.4 + (q - 1.5) * 2.8;
      }
      K.clockSpin = t * 0.45;
      const n = Math.floor(t / 2.2); if (n !== st.lastZ && (t < 6.4 || t > 9.8) && t < 12) { st.lastZ = n; snoreZ(headAt()); sfx('snore'); }
      const b = st.brave;
      if (b) { // one brave veg tries to sneak off
        let off = 0; if (t > 4.6 && t < 6.9) off = Math.min(4, Math.floor((t - 4.6) / 0.5) + 1) * 0.036; else if (t >= 6.9) off = lerp(0.144, 0, seg(t, 8.3, 8.8));
        b.s.position.copy(b.home); b.s.position.x += off; b.s.scale.setScalar(b.size); if (t > 4.6 && t < 6.6) b.s.position.y += Math.abs(Math.sin(((t - 4.6) / 0.5) * Math.PI)) * 0.03; if (t > 8.3 && t < 8.8) b.s.position.y += Math.sin(((t - 8.3) / 0.5) * Math.PI) * 0.07;
        st.setMood(b, t > 4.4 && t < 6.9 ? 'hope' : t >= 6.9 && t < 9 ? 'shock' : 'scared');
      }
      if (t > 6.9) st.once('snort', () => { sfx('snort'); st.spr.forEach(v => v !== b && st.setMood(v, 'shock')); if (b) K.bubble('!', b.home.clone().add(V(0.14, 0.1, 0)), 1.2, 0.1); });
      if (t > 9.4) st.once('calm', () => { st.spr.forEach(v => st.setMood(v, 'scared')); });
      K.chef.pose(p, t, dt, snap); return 0;
    },
    end() { K.clockSpin = 0; },
  },
  ending: {
    dur: 13.5, night: false, topFrom: 99,
    cam: [[0, [1.2, 1.6, 1.0], [2.2, 1.15, -2.2], 44], [3.0, [0.4, 1.48, 0.3], [0.02, 1.3, -1.3], 40], [6.6, [0.3, 1.45, 0.35], [0, 1.25, -1.2], 40], [9.6, [0.2, 1.5, 0.6], [0, 1.15, -1.2], 42], [13.5, [0.5, 2.0, 1.9], [0, 1.2, -1.6], 50]],
    start(st) { st.spr.forEach(v => (v.s.visible = false)); K.crate.visible = false; },
    update(st, t, dt, snap) {
      const w = walkTo([[0, NX, -3.6], [1.2, NX - 0.1, -1.75], [3.0, 0.02, SZ]], t); place(st, w, dt);
      let p = w.walking ? walkPose(w) : stand(t);
      if (t > 3.0 && t < 7.6) { p = { clip: 'Confused_Scratch', time: 0.4 + (t - 3.0) * 1.1, fade: 0.2, look: [Math.sin(t * 1.7) * 0.2, 0.18, 0], face: t < 4.4 ? 'wide' : 'awake' }; st.once('q', () => K.bubble('?', V(0.27, 1.5, -1.2), 2.2, 0.24)); }
      else if (t >= 7.6 && t < 9.5) { p = { clip: 'Shrug', time: Math.min(1.95, (t - 7.6) * 1.05), fade: 0.18, face: 'happy' }; st.once('n', () => K.bubble('\u266A', V(0.27, 1.5, -1.2), 2, 0.22)); }
      else if (t >= 9.5) p.face = 'happy';
      K.chef.pose(p, t, dt, snap); return 0;
    },
  },
};

function resize() { if (!R || !cam) return; R.setPixelRatio(quality); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', () => { resize(); if (L) L.dirty = true; });

// ---------- live view: the chef asleep behind the board while you play ----------
// L.view is the part of the screen the kitchen shows through, in px. noise fills up with loud matches and drains away.
let L = null;
const live = { state: 'nap', since: 0, noise: 0, lastBreath: -1, stirFrom: 0, hold: false };
function livePose(t, dt) {
  const q = t - live.since;
  live.noise = Math.max(0, live.noise - dt * 0.085);
  const go = s => { live.state = s; live.since = t; };
  if (live.state === 'nap') {
    if (live.noise > 1) { live.noise = 0.15; go('wake'); sfx('snort'); K.bubble('?', headAt(0.42), 1.7, 0.2); L.onWake && L.onWake(true); }
    else if (live.noise > 0.42 && t - live.stirFrom > 5) { live.stirFrom = t; go('stir'); sfx('mumble'); }
    const breath = Math.floor((t * 1.75) / (Math.PI * 2));
    if (breath !== live.lastBreath) { live.lastBreath = breath; if (!reduced || breath % 2) snoreZ(headAt(), L.zoom); if (breath % 2 === 0) sfx('snore', 0.5); }
    return napPose(t);
  }
  if (live.state === 'stir') { // shuffles, smacks his lips, settles
    if (q > 1.7) go('nap'); const k = Math.sin(clamp(q / 1.7, 0, 1) * Math.PI);
    return { clip: 'Sleep_on_Desk', time: 16.9 + k * 0.45, fade: 0.25, face: 'sleep', sleep: true, sunk: true, head: [NAP_HEAD[0] + k * 0.25, NAP_HEAD[1] + Math.sin(q * 5) * 0.2 * k, NAP_HEAD[2] + k * 0.3] };
  }
  if (live.state === 'wake') { // up he comes, looks around, sees nothing, and drops off again
    if (q > 2.7 && !live.hold) { go('doze'); L.onWake && L.onWake(false); }
    return { clip: 'Sleep_on_Desk', time: 17 + Math.min(1.35, q * 2.4) + (q > 1 ? Math.sin(q) * 0.1 : 0), fade: 0.12, face: q < 0.18 ? 'sleep' : q < 2 || live.hold ? 'wide' : 'awake', head: [-0.42, Math.sin(q * 2.9) * 0.5, 0] };
  }
  if (q > 2.3) go('nap'); const p = doze(clamp(q / 2.2, 0, 1)); p.time = 3.2 + clamp(q / 2.2, 0, 1) * 3; return p;
}
function liveCam(t) {
  const v = L.view, drift = reduced ? 0 : 1;
  // frame the sleeping chef inside L.view: the picture is shifted so its middle is the middle of that area
  const hero = L.title, sx = Math.sin(t * 0.13) * drift, sy = Math.sin(t * 0.09 + 1) * drift;
  const asp = v.w / v.h, wide = asp > 1.5;
  const pos = hero ? V(0.12 + sx * 0.28, 1.5 + sy * 0.05, asp > 1 ? 1.25 : 1.55) : V(0.1 + sx * 0.1, 1.42 + sy * 0.025, 0.55);
  const look = hero ? V(0.05, asp > 1 ? 1.12 : 1.1, -1.1) : V(0.02, 1.16, -1.25);
  const spanV = hero ? (asp > 1 ? 1.55 : 2.05) : Math.max(0.74, 1.12 / asp), dist = pos.distanceTo(look); // metres tall at the chef
  cam.fov = clamp((2 * Math.atan((spanV * innerHeight) / v.h / 2 / dist) * 180) / Math.PI, 8, 100); L.zoom = wide ? 0.8 : 1;
  cam.position.copy(pos); cam.up.set(0, 1, 0); cam.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - (v.x + v.w / 2), innerHeight / 2 - (v.y + v.h / 2), innerWidth, innerHeight); cam.lookAt(look);
}
// while his hand lies on the board, that arm is off the counter: he lets it drop out of sight, so he never shows three
let away = 0;
const ARM_DOWN = V(-0.34, 0.5, -1.3);
let liveRaf = 0, liveLast = 0, liveT = 0, slow = 0, fast = 0, step = 1 / 31;
function liveLoop(now) {
  if (!L) return; liveRaf = requestAnimationFrame(liveLoop);
  const el = (now - liveLast) / 1000; if (el < step || document.hidden) return; liveLast = now;
  const dt = Math.min(0.1, el); liveT += dt;
  if (L.still && live.state === 'nap') live.noise = Math.max(0, live.noise - dt * 0.085); // he forgets noise at the same speed when still
  if (L.still && !L.dirty && live.state === 'nap' && live.noise < 0.42) return; // "still kitchen": only draw when he stirs
  drawLive(dt); L.dirty = false;
  pace(el, step * 1.75);
}
// too slow for this device? draw fewer pixels first, then fewer pictures
function pace(el, limit) {
  if (el > limit) slow++; else fast++;
  if (slow + fast > 60) { if (slow > 32) { if (quality > 0.9) { quality = Math.max(0.85, quality * 0.75); resize(); } else if (L) step = Math.min(1 / 12, step * 1.5); } slow = fast = 0; }
}
let shade = 0;
function drawLive(dt) {
  K.tick(liveT, dt, 0); const p = livePose(liveT, dt); away = L.still ? +!!L.armAway : clamp(away + (L.armAway ? dt : -dt) * 1.6, 0, 1); if (away) { p.right = ARM_DOWN; p.hold = smooth(away); } K.chef.pose(p, liveT, dt); if (L.st) { shiver(L.st, liveT); }
  liveCam(liveT);
  R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = live.state !== 'nap' || L.dirty || !(shade++ % 2); // asleep, his shadow hardly moves
  const c = L.clip; if (c) { R.setScissorTest(true); R.setScissor(c.x, innerHeight - c.y - c.h, c.w, c.h); } else R.setScissorTest(false);
  R.render(scene, cam);
}

let raf = 0, lastT = 0;
const Scenes = {
  active: false, loading,
  get ready() { return ready; }, get failed() { return failed; },
  // show the kitchen behind the game. o: { view, clip, title, still, onWake, board? }
  live(o) {
    if (!ready) return false;
    Scenes.stopLive(); cancelAnimationFrame(raf); if (P) cleanup();
    L = { zoom: 1, dirty: true, ...o };
    K.setNight(true); K.crate.visible = false; K.chef.root.position.copy(ROOM.nap); K.chef.root.rotation.set(0, 0, 0); K.clearBubbles();
    if (o.board) { L.st = setupPlay('live', o.board); tint(L.st, 0); }
    if (!o.keep) { live.state = 'nap'; live.noise = 0; live.hold = false; }
    away = o.armAway ? 1 : 0; resize(); K.chef.pose(napPose(liveT), liveT, 0, true); drawLive(0);
    canvas.classList.add('cut', 'live', 'on'); canvas.offsetWidth; canvas.classList.remove('cut');
    liveLast = performance.now(); liveRaf = requestAnimationFrame(liveLoop); return true;
  },
  relive(o) { if (L) { Object.assign(L, o); L.dirty = true; } },
  stopLive() { if (!ready) return; cancelAnimationFrame(liveRaf); if (L && L.st) dispose(L.st); if (L) { K.clearBubbles(); cam.clearViewOffset(); R.setScissorTest(false); canvas.classList.add('cut'); canvas.classList.remove('live', 'on'); canvas.offsetWidth; canvas.classList.remove('cut'); } L = null; },
  get isLive() { return !!L; },
  // a match was made: 0.1 is a quiet one, 1 wakes him by itself
  noise(k) { if (L && live.state === 'nap') live.noise += k; },
  // someone poked him: first he only grumbles, the third poke wakes him
  poke() { if (!L || (live.state !== 'nap' && live.state !== 'stir')) return; live.noise += 0.45; live.stirFrom = -9; sfx('snort'); },
  wakeUp(hold) { if (!L) return; live.hold = !!hold; live.state = 'wake'; live.since = liveT; sfx('snort'); },
  settle() { live.hold = false; },
  has: name => ready && !!SCENES[name],
  play(name, o) {
    const def = SCENES[name];
    if (!def || !ready) return Promise.resolve();
    Scenes.stopLive(); resize();
    return new Promise(res => {
      if (P) cleanup();
      if (def.time) K.setTime(def.time); else K.setNight(def.night); K.chef.root.position.set(0, 0, -3.6); K.chef.root.rotation.set(0, name === 'intro' ? 0 : -0.1, 0); K.crate.visible = false;
      P = setupPlay(name, o); P.def = def; P.res = res; P.snap = true; def.start(P);
      Scenes.active = true; keys.clear(); drag = null;
      step3(0); canvas.classList.add('cut', 'on'); canvas.offsetWidth; canvas.classList.remove('cut');
      lastT = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    });
  },
  skip() {
    if (!P || P.skipped) return; P.skipped = true; const d = P.def;
    P.t = Math.max(P.t, Math.min(d.topFrom, d.dur)); P.quiet = true; P.snap = true;
    P.spr.forEach(v => { v.fly = null; if (P.name !== 'ending') { v.s.visible = true; v.s.position.copy(v.home); v.s.material.rotation = 0; } P.setMood(v, 'scared'); }); ['fly', 'panic', 'door', 'snort'].forEach(k => P.fired.add(k)); restCrate(true); K.clearBubbles();
    if (d.time) goHome(P);
  },
  // the screen changed shape: land on the board's new place
  reframe(rect) { if (P) P.o.rect = rect; },
  fadeOut() { if (!ready) return; canvas.classList.remove('on'); const st = P; setTimeout(() => { if (P === st && P && !Scenes.active) { cancelAnimationFrame(raf); cleanup(); } }, 620); },
  // for tests: jump a scene to a moment, or draw one live picture
  _at(t) { cancelAnimationFrame(raf); cancelAnimationFrame(liveRaf); if (P) { let k = P.t; while (k < t) { k = Math.min(t, k + 0.05); P.t = k; step3(0.05, k < t); } return P.t; } },
  _live(sec, st) { cancelAnimationFrame(liveRaf); if (st) { live.state = st; live.since = liveT; live.hold = st === 'wake'; } for (let k = 0; k < sec * 15; k++) { liveT += 1 / 15; K.tick(liveT, 1 / 15, 0); K.chef.pose(livePose(liveT, 1 / 15), liveT, 1 / 15); } drawLive(0.01); return live.state; },
  // the back garden (garden.js) is drawn with the same renderer, chef and props
  share: () => ({ R, K, scene, assets }),
  _K: () => K, _three: () => ({ R, scene, cam }),
};
function dispose(st) { scene.remove(st.group); st.group.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); }); st.tex.dispose(); st.mask.dispose(); }
// a chapter story hands over: everyone is back in their own square, and the props are gone
function goHome(st) { (st.props || []).forEach(o => (o.visible = false)); st.spr.forEach(v => { v.own = false; v.fly = null; v.s.visible = true; v.s.material.rotation = 0; v.s.position.copy(v.home); st.setMood(v, 'scared'); }); }
function cleanup() { if (!P) return; if (P.def.end) P.def.end(); dispose(P); K.clearBubbles(); P = null; }

// is this thing right in front of the camera? (up: how far its middle is from its origin)
const sight = new THREE.Line3(), near = new THREE.Vector3(), mid = new THREE.Vector3();
function inTheWay(o, up, c) {
  mid.copy(o.position); mid.y += up; sight.start.copy(c.pos); sight.end.copy(c.look).sub(c.pos).setLength(1.1).add(c.pos);
  return sight.closestPointToPoint(mid, true, near).distanceTo(mid) < 0.5;
}

// one moment of a story scene
function step3(dt, noDraw) {
  const st = P, t = st.t, def = st.def;
  if (keys.has('j')) st.yaw += dt * 1.3; if (keys.has('l')) st.yaw -= dt * 1.3;
  if (keys.has('i')) st.pitch = clamp(st.pitch + dt * 0.8, -0.5, 0.6); if (keys.has('k')) st.pitch = clamp(st.pitch - dt * 0.8, -0.5, 0.6);
  const cold = def.update(st, Math.min(t, def.dur), dt, st.snap) || 0; st.snap = false;
  st.spr.forEach(v => tickFly(st, v, t)); shiver(st, t); K.tick(t + 5, dt, cold);
  if (def.time && t > def.topFrom && !st.landed) { st.landed = true; goHome(st); }
  if (noDraw) return;
  const c = camAt(def.cam, t);
  // I J K L or a drag turn the camera around what it's looking at
  if (st.yaw || st.pitch) { const sph = new THREE.Spherical().setFromVector3(c.pos.clone().sub(c.look)); sph.theta += st.yaw; sph.phi = clamp(sph.phi - st.pitch, 0.15, 1.5); c.pos = c.look.clone().add(V(0, 0, 0).setFromSpherical(sph)); c.pos.x = clamp(c.pos.x, -3.3, 3.3); c.pos.z = Math.max(c.pos.z, -2.6); c.pos.y = Math.min(c.pos.y, 2.7); }
  const up = V(0, 1, 0), tf = def.topFrom;
  if (t > tf) {
    const top = topPose(st), q = smooth((t - tf) / (def.dur - tf)), qq = q * q * (3 - 2 * q);
    c.pos.lerp(top.pos, qq); c.look.lerp(top.look, qq); c.fov = lerp(c.fov, top.fov, qq);
    up.lerp(top.up, smooth((t - tf - (def.dur - tf) * 0.35) / ((def.dur - tf) * 0.6))).normalize();
    st.spr.forEach(v => { v.s.center.y = lerp(0.16, 0.5, q); }); tint(st, smooth((q - 0.4) / 0.6)); st.blobs.material.opacity = 0.6 * (1 - q * 0.7);
    st.yaw *= 0.92; st.pitch *= 0.92; const hang = qq > 0.02; K.lamps.forEach(h => (h.visible = !hang)); K.lanterns.forEach(h => (h.visible = !hang));
  } else { K.lamps.forEach(h => (h.visible = true)); K.lanterns.forEach(h => (h.visible = true)); }
  // a turned camera can end up behind the empty crate or in a lampshade: those step out of the way
  if (st.yaw || st.pitch) { if (K.crate.position.y < 0.95 && inTheWay(K.crate, 0.1, c)) K.crate.visible = false; K.lamps.forEach(h => { if (inTheWay(h, -0.22, c)) h.visible = false; }); }
  cam.position.copy(c.pos); cam.up.copy(up); cam.fov = c.fov; cam.updateProjectionMatrix(); cam.lookAt(c.look);
  R.shadowMap.autoUpdate = true; R.render(scene, cam);
}
function loop(now) {
  if (!P) return;
  const el = (now - lastT) / 1000, dt = Math.min(0.05, el); lastT = now; const st = P; st.t += dt * (st.skipped ? 1.9 : 1); // after Skip the camera hurries down to the board
  if (el > 0 && el < 1) pace(el, 1 / 22);
  step3(dt);
  if (st.t >= st.def.dur) { Scenes.active = false; const hold = () => { if (P !== st) return; R.render(scene, cam); raf = requestAnimationFrame(hold); }; K.lamps.forEach(h => (h.visible = true)); K.lanterns.forEach(h => (h.visible = true)); st.res(); return; }
  raf = requestAnimationFrame(loop);
}

// the phone can take the graphics away at any time: carry on without the kitchen
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault(); ready = false; failed = true; cancelAnimationFrame(raf); cancelAnimationFrame(liveRaf);
  const st = P; P = null; L = null; Scenes.active = false; canvas.classList.remove('on', 'live'); if (st && st.res) st.res(); dispatchEvent(new Event('kitchenlost'));
});

window.Scenes = Scenes;
dispatchEvent(new Event('kitchen'));
