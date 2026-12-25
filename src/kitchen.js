/* ===== The 3D kitchen and the chef (three.js). Builds the room, the lights, the props and the chef's movements. ===== */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => smooth((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Where things are, in metres. x runs left to right, z comes towards the player.
const BOARD = { x: 0, z: -0.2, top: 0.945, w: 0.92 };
const ROOM = { w: 3.6, back: -3.0, h: 3.0, counterTop: 0.92, stand: -1.4, nap: V(-0.06, 0.12, -1.36), door: -2.55, noren: 2.75 };

// ---------- loading ----------
const tl = new THREE.TextureLoader();
// a dropped connection gets a second and a third chance
const again = async (load, tries = 3) => { for (let k = 1; ; k++) try { return await load(); } catch (e) { if (k >= tries) throw e; await new Promise(r => setTimeout(r, k * 1200)); } };
const loadTex = (name, repeat) => again(() => tl.loadAsync('models/' + name + '.webp')).then(t => {
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
});
async function loadAssets() {
  if (MeshoptDecoder.useWorkers) MeshoptDecoder.useWorkers(2); // unpack the models without holding up the game
  const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const names = { tile: [7, 2.1], walnut: [2, 1], floor: [5, 5], plaster: [5, 1], night: null, day: null, dining: null, 'chef-face': null };
  const keys = Object.keys(names);
  const [chef, props, ...tex] = await Promise.all([again(() => gl.loadAsync('models/chef.glb')), again(() => gl.loadAsync('models/kitchen.glb')), ...keys.map(k => loadTex(k, names[k]))]);
  const T = {}; keys.forEach((k, i) => (T[k] = tex[i]));
  T['chef-face'].generateMipmaps = false; T['chef-face'].minFilter = THREE.LinearFilter;
  return { chef, props, T };
}

// ---------- small textures drawn in code ----------
function ctex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const texSoft = () => ctex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.4, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
const texBeam = () => ctex(64, 128, (x, w, h) => { for (let i = 0; i < w; i++) { const e = Math.sin((i / (w - 1)) * Math.PI); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(255,214,150,${0.55 * e * e})`); g.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = g; x.fillRect(i, 0, 1, h); } });
const texClock = () => ctex(256, 256, (x, w) => {
  x.fillStyle = '#efe3c8'; x.beginPath(); x.arc(w / 2, w / 2, w / 2, 0, 7); x.fill();
  const g = x.createRadialGradient(w / 2, w / 2, 60, w / 2, w / 2, 128); g.addColorStop(0, 'rgba(120,80,30,0)'); g.addColorStop(1, 'rgba(90,55,20,0.45)'); x.fillStyle = g; x.fill();
  x.strokeStyle = '#2a1a10'; for (let k = 0; k < 60; k++) { const a = (k / 60) * Math.PI * 2, r0 = k % 5 ? 108 : 94; x.lineWidth = k % 5 ? 2 : 7; x.beginPath(); x.moveTo(w / 2 + Math.cos(a) * r0, w / 2 + Math.sin(a) * r0); x.lineTo(w / 2 + Math.cos(a) * 114, w / 2 + Math.sin(a) * 114); x.stroke(); }
});
const texNoren = () => ctex(384, 384, (x, w, h) => {
  x.fillStyle = '#1f2c55'; x.fillRect(0, 0, w, h);
  for (let k = 0; k < 2600; k++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,20'},${Math.random() * 0.07})`; if (k % 2) x.fillRect(Math.random() * w, 0, 1, h); else x.fillRect(0, Math.random() * h, w, 1); }
  x.strokeStyle = 'rgba(238,230,212,0.85)'; x.lineWidth = 5;
  for (let r = 0; r < 4; r++) for (let c = -1; c < 7; c++) for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(c * 64 + (r % 2) * 32, 262 + r * 34, 28 - k * 9, Math.PI, Math.PI * 2); x.stroke(); }
  // a white carrot crest, since this is a kitchen of escaping vegetables
  x.fillStyle = '#eee6d4'; x.beginPath(); x.moveTo(w / 2 - 34, 96); x.quadraticCurveTo(w / 2, 74, w / 2 + 34, 96); x.quadraticCurveTo(w / 2 + 18, 170, w / 2, 204); x.quadraticCurveTo(w / 2 - 18, 170, w / 2 - 34, 96); x.fill();
  [-0.5, 0, 0.5].forEach(a => { x.save(); x.translate(w / 2, 90); x.rotate(a); x.beginPath(); x.ellipse(0, -30, 9, 30, 0, 0, 7); x.fill(); x.restore(); });
});
function texBubble(sym, draw) {
  return ctex(256, 256, x => {
    x.fillStyle = '#fff'; x.strokeStyle = '#3b2418'; x.lineWidth = 8;
    x.beginPath(); x.ellipse(128, 110, 100, 84, 0, 0, 7); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(100, 185); x.lineTo(84, 236); x.lineTo(140, 190); x.fill();
    x.beginPath(); x.moveTo(100, 188); x.lineTo(84, 236); x.lineTo(140, 192); x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(128, 110, 96, 80, 0, 0, 7); x.fill();
    x.fillStyle = sym === '!' ? '#f2563f' : sym === '?' ? '#2d3a6e' : '#4a5fa8';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (sym === 'bell') {
      x.fillStyle = '#f2b400'; x.beginPath(); x.moveTo(78, 140); x.quadraticCurveTo(84, 54, 128, 52); x.quadraticCurveTo(172, 54, 178, 140); x.closePath(); x.fill();
      x.fillRect(70, 136, 116, 14); x.beginPath(); x.arc(128, 162, 14, 0, 7); x.fill(); x.beginPath(); x.arc(128, 46, 9, 0, 7); x.fill();
      x.strokeStyle = '#f2b400'; x.lineWidth = 7; [[40, 70, 28, 96], [216, 70, 228, 96]].forEach(([a, b, c, d]) => { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); });
    } else if (draw) draw(x); else { x.font = '700 130px Fredoka, sans-serif'; x.fillText(sym, 128, 116); }
  });
}
const texZ = () => ctex(128, 128, x => { x.font = '700 110px Fredoka, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.lineJoin = 'round'; x.strokeStyle = 'rgba(38,30,60,0.85)'; x.strokeText('z', 64, 58); x.fillStyle = '#fff3d6'; x.fillText('z', 64, 58); });

// ---------- the chef ----------
// The model has a skeleton and recorded movements. On top of those this adds: changing faces,
// breathing, looking at things, and arms that reach for a point (to hold the crate or the knife).
const FACES = { awake: 0, sleep: 1, wide: 2, happy: 3 };
const WALK_SPEED = 1.1; // metres per second at which the recorded walk was made
function makeChef(gltf, faceTex) {
  const root = new THREE.Group(); root.add(gltf.scene);
  const B = {}; let skin = null;
  gltf.scene.traverse(o => { if (o.isBone) B[o.name] = o; if (o.isSkinnedMesh) skin = o; });
  skin.castShadow = true; skin.receiveShadow = true; skin.frustumCulled = false;
  const u = { faceTex: { value: faceTex }, faceA: { value: 0 }, faceB: { value: 0 }, faceMix: { value: 0 } };
  const mat = skin.material; mat.envMapIntensity = 0.6;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
    // the face is a flat picture laid on the front of the head, so expressions can cross-fade
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vRest; uniform sampler2D faceTex; uniform float faceA, faceB, faceMix;
      vec3 facePic(vec2 p, float k) { vec2 o = vec2(mod(k, 2.0), 1.0 - floor(k * 0.5)); return texture2D(faceTex, (clamp(p, 0.004, 0.996) + o) * 0.5).rgb; }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 fp = vec2(vRest.x / 0.24 + 0.5, (vRest.y - 0.81) / 0.24 + 0.5);
        vec2 e = (fp - vec2(0.5, 0.44)) / vec2(0.31, 0.34);
        float m = (1.0 - smoothstep(0.72, 1.0, length(e))) * smoothstep(0.02, 0.05, vRest.z);
        if (m > 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, mix(facePic(fp, faceA), facePic(fp, faceB), faceMix), m); }`);
  };
  // keep the walk on the spot: the scene moves him, not the recording
  const clips = {};
  gltf.animations.forEach(c => {
    const hips = c.tracks.find(t => /Hips\.position$/.test(t.name));
    if (hips && c.name === 'Casual_Walk') { const v = hips.values, at = hips.times, n = at.length; for (let a = 0; a < 3; a++) { const d = v[(n - 1) * 3 + a] - v[a]; for (let i = 0; i < n; i++) v[i * 3 + a] -= (d * (at[i] - at[0])) / (at[n - 1] - at[0]); } }
    clips[c.name] = c;
  });
  const mixer = new THREE.AnimationMixer(gltf.scene), acts = {};
  for (const n in clips) { const a = mixer.clipAction(clips[n]); a.play(); a.setEffectiveWeight(0); a.paused = true; acts[n] = { a, w: 0, want: 0, t: 0, dur: clips[n].duration }; }

  const q = new THREE.Quaternion(), pq = new THREE.Quaternion(), a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0), d = V(0, 0, 0), e = V(0, 0, 0), g = V(0, 0, 0);
  function turnWorld(bone, by) { bone.parent.getWorldQuaternion(pq); const inv = pq.clone().invert(); bone.quaternion.premultiply(inv.multiply(by).multiply(pq)); bone.updateMatrixWorld(true); }
  // bend one arm so the wrist reaches a point in the room; k blends it in
  function reach(side, target, k) {
    if (k <= 0) return;
    const S = B[side + 'Arm'], E = B[side + 'ForeArm'], H = B[side + 'Hand'];
    S.getWorldPosition(a); E.getWorldPosition(b); H.getWorldPosition(c);
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
    d.copy(c).lerp(target, k).sub(a); const len = clamp(d.length(), Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.004); d.normalize();
    // elbows point down, outwards and a little back
    const out = (side === 'Left' ? 1 : -1);
    e.set(out * 0.55, -1, -0.35).applyQuaternion(root.getWorldQuaternion(q)); e.addScaledVector(d, -e.dot(d)).normalize();
    const x = (l1 * l1 - l2 * l2 + len * len) / (2 * len), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    g.copy(a).addScaledVector(d, x).addScaledVector(e, y);
    turnWorld(S, new THREE.Quaternion().setFromUnitVectors(b.sub(a).normalize(), g.clone().sub(a).normalize()));
    E.getWorldPosition(b); H.getWorldPosition(c);
    turnWorld(E, new THREE.Quaternion().setFromUnitVectors(c.sub(b).normalize(), a.addScaledVector(d, len).sub(b).normalize()));
  }
  // The recording only rewrites a bone when it moves, so put back what was added on top last time, or it piles up while he holds still.
  const extra = ['Spine01', 'Spine02', 'neck', 'Head', 'LeftArm', 'LeftForeArm', 'RightArm', 'RightForeArm'].map(n => [B[n], B[n].quaternion.clone()]);
  const grip = { Left: { k: 0, at: V(0, 0, 0) }, Right: { k: 0, at: V(0, 0, 0) } };
  let faceNow = 'awake', blinkAt = 2;
  const chef = {
    root, B, skin, acts, mixer,
    face(name) { if (name === faceNow) return; u.faceA.value = u.faceMix.value > 0.5 ? u.faceB.value : u.faceA.value; u.faceB.value = FACES[name]; u.faceMix.value = 0; faceNow = name; },
    // p: { clip, time, fade, face, look: [yaw, pitch, roll], head: [pitch, yaw, roll] in room directions, sunk (the head turn counts twice, so his cheek lies on his arm), lean, left, right (world points), hold (0..1), sleep }
    pose(p, t, dt, snap) {
      for (const n in acts) { const x = acts[n]; x.want = n === p.clip ? 1 : 0; if (n === p.clip) x.t = p.time; const k = snap ? 1 : 1 - Math.exp(-dt / (p.fade || 0.14)); x.w += (x.want - x.w) * k; if (x.w < 0.002) x.w = 0; x.a.time = ((x.t % x.dur) + x.dur) % x.dur; x.a.setEffectiveWeight(x.w); }
      extra.forEach(([o, r]) => o.quaternion.copy(r)); mixer.update(0); extra.forEach(([o, r]) => r.copy(o.quaternion));
      const br = Math.sin(t * (p.sleep ? 1.75 : 2.1)) * (p.sleep ? 1 : 0.45);
      B.Spine01.scale.setScalar(1 + br * 0.016);
      B.Spine02.rotation.x += (p.lean || 0) * 0.5; B.Spine01.rotation.x += (p.lean || 0) * 0.5 + br * (p.sleep ? 0.014 : 0.006);
      const lk = p.look; if (lk) { B.neck.rotation.x += lk[1] * 0.4; B.neck.rotation.y += lk[0] * 0.4; B.Head.rotation.x += lk[1] * 0.6; B.Head.rotation.y += lk[0] * 0.6; B.Head.rotation.z += lk[2] || 0; }
      root.updateMatrixWorld(true);
      if (p.head) for (let k = p.sunk ? 2 : 1; k; k--) { const h = p.head; turnWorld(B.neck, new THREE.Quaternion().setFromEuler(new THREE.Euler(h[0] * 0.35, h[1] * 0.35, h[2] * 0.35))); turnWorld(B.Head, new THREE.Quaternion().setFromEuler(new THREE.Euler(h[0] * 0.65, h[1] * 0.65, h[2] * 0.65))); }
      // an arm never snaps to a grip or out of one: it takes a few hundredths of a second, letting go from where it last was
      for (const side in grip) { const h = grip[side], at = p.hold && p[side.toLowerCase()]; h.k = snap ? (at ? p.hold : 0) : h.k + ((at ? p.hold : 0) - h.k) * (1 - Math.exp(-dt / 0.06)); if (at) h.at.copy(at); if (h.k > 0.004) reach(side, h.at, h.k); }
      // face: fade to the new expression, with a blink now and then
      const f = p.face || 'awake';
      if (f === 'awake' || f === 'happy') { if (t > blinkAt + 0.13 || t < blinkAt - 6) blinkAt = t + 1.6 + Math.random() * 3; chef.face(t > blinkAt ? 'sleep' : f); } else chef.face(f);
      u.faceMix.value = snap ? 1 : Math.min(1, u.faceMix.value + dt / (f === 'wide' ? 0.09 : 0.07));
    },
  };
  return chef;
}

// ---------- the room ----------
function buildKitchen(R, scene, A) {
  const K = { chefX: 0 }, { T } = A;
  const std = o => new THREE.MeshStandardMaterial(o);
  const add = (m, x, y, z, parent = scene) => { m.position.set(x, y, z); parent.add(m); return m; };
  const box = (w, h, d, mat, x, y, z, sh) => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z); if (sh) { m.castShadow = true; } m.receiveShadow = true; return m; };
  const W = ROOM.w, Z = ROOM.back;

  // soft reflections for metal, glaze and lacquer: a tiny warm room of light panels
  const env = new THREE.Scene(); env.background = new THREE.Color(0x120d0a);
  [[0xffc27a, 9, 0, 4, 0, 3, 0.2, 2], [0xffb060, 5, -4, 1.5, -2, 0.2, 2, 2], [0x86b8ff, 5, 4, 1.5, -2, 0.2, 2.2, 1.6], [0x3a2415, 1, 0, -3, 0, 9, 0.2, 9]].forEach(([col, k, x, y, z, w, h, d]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k) })); m.position.set(x, y, z); env.add(m); });
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(env, 0.035).texture; scene.environmentIntensity = 0.55; pm.dispose();

  const tile = std({ map: T.tile, roughness: 0.42, metalness: 0, envMapIntensity: 1 });
  const plaster = std({ map: T.plaster, color: 0xb89878, roughness: 0.95 });
  const darkWood = std({ map: T.walnut, color: 0x7a6454, roughness: 0.6 });
  const walnut = std({ map: T.walnut, roughness: 0.38, envMapIntensity: 0.9 });
  const steel = std({ color: 0x8b9299, metalness: 0.85, roughness: 0.34 });
  const black = std({ color: 0x17130f, roughness: 0.7 });

  // floor, ceiling
  const floor = add(new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 9), std({ map: T.floor, roughness: 0.5, envMapIntensity: 0.8 })), 0, 0, 1.5); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const ceil = add(new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 9), std({ map: T.walnut, color: 0x4a3a30, roughness: 0.9 })), 0, ROOM.h, 1.5); ceil.rotation.x = Math.PI / 2;
  // back wall in pieces, so the two doorways are real openings: tiles below, clay plaster above
  const wallPart = (x0, x1, y0, y1, mat) => { const w = x1 - x0, h = y1 - y0, g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * w + W) / (2 * W), (y0 + uv.getY(i) * h) / (mat === tile ? 2.1 : 1.3)); const m = add(new THREE.Mesh(g, mat), (x0 + x1) / 2, (y0 + y1) / 2, Z); m.receiveShadow = true; return m; };
  const D = ROOM.door, N = ROOM.noren, dw = 0.52, dh = 2.15;
  [[-W, D - dw], [D + dw, N - dw], [N + dw, W]].forEach(([a, b]) => { wallPart(a, b, 0, 2.1, tile); wallPart(a, b, 2.1, ROOM.h, plaster); });
  [D, N].forEach(x => wallPart(x - dw, x + dw, dh, ROOM.h, plaster));
  [-1, 1].forEach(s => { [[0, 2.1, tile], [2.1, ROOM.h, plaster]].forEach(([y0, y1, mat]) => { const m2 = mat.clone(); const g = new THREE.PlaneGeometry(8, y1 - y0); const m = add(new THREE.Mesh(g, m2), s * W, (y0 + y1) / 2, Z + 4); m.rotation.y = -s * Math.PI / 2; }); });
  // timber frame: rail, posts, ceiling beams
  box(W * 2, 0.09, 0.07, darkWood, 0, 2.12, Z + 0.03);
  [-W + 0.06, D + dw + 0.07, 0.72, N - dw - 0.07, W - 0.06].forEach((x, i) => { if (i === 2) return; box(0.13, ROOM.h, 0.12, darkWood, x, ROOM.h / 2, Z + 0.05); });
  [-2.4, -0.8, 0.8, 2.4].forEach(x => box(0.14, 0.18, 6, darkWood, x, ROOM.h - 0.09, 0));
  box(W * 2, 0.16, 0.14, darkWood, 0, ROOM.h - 0.24, -1.9);

  // the chef's counter: thick walnut with panelled front
  const ct = ROOM.counterTop, cw = 3.5;
  const topMat = walnut.clone(); topMat.map = T.walnut.clone(); topMat.map.repeat.set(2.4, 1); topMat.map.needsUpdate = true;
  K.counter = box(cw, 0.07, 1.54, topMat, 0, ct - 0.035, -0.36, true);
  box(cw - 0.16, ct - 0.07, 1.3, darkWood, 0, (ct - 0.07) / 2, -0.36, true);
  for (let k = 0; k < 5; k++) { const x = -cw / 2 + 0.42 + k * 0.665; box(0.58, 0.62, 0.03, walnut, x, 0.44, 0.3); box(0.46, 0.5, 0.03, darkWood, x, 0.44, 0.312); }
  box(cw, 0.08, 0.05, black, 0, 0.04, 0.3);

  // cool room: steel frame, heavy door, frosty little room behind it
  [[D - dw - 0.03, 1.09, 0.08, 2.2], [D + dw + 0.03, 1.09, 0.08, 2.2], [D, 2.19, 1.16, 0.08]].forEach(([x, y, w, h]) => box(w, h, 0.14, steel, x, y, Z + 0.03));
  const ice = std({ color: 0xbfe4ff, roughness: 0.5, emissive: 0x2f6d9c, emissiveIntensity: 0.35, side: THREE.BackSide });
  add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.3, 1.5), ice), D, 1.14, Z - 0.77);
  [0.7, 1.25, 1.8].forEach((y, r) => { box(1.1, 0.03, 0.35, steel, D, y, Z - 1.3); for (let k = 0; k < 4; k++) box(0.2, 0.16 + ((k + r) % 3) * 0.05, 0.22, std({ color: [0x8fbf6a, 0xe0a050, 0xd8e6ee, 0xb06a80][(k + r) % 4], roughness: 0.7 }), D - 0.4 + k * 0.27, y + 0.11, Z - 1.28); });
  K.door = new THREE.Group(); K.door.position.set(D - dw, 0, Z + 0.1); scene.add(K.door);
  const dp = add(new THREE.Mesh(new THREE.BoxGeometry(dw * 2, 2.12, 0.09), steel), dw, 1.07, 0, K.door); dp.castShadow = true;
  const doorPane = std({ color: 0x2c4656, emissive: 0x5fb4ea, emissiveIntensity: 0.15, roughness: 0.2 });
  add(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.1), doorPane), dw, 1.55, 0.004, K.door);
  [[0, 1.55, 0.5, 0.04], [0, 1.55, 0.04, 0.5]].forEach(([, y, w, h]) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.11), steel), dw, y, 0.004, K.door));
  const lever = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.34, 4, 10), std({ color: 0xc9cfd6, metalness: 1, roughness: 0.18 })), dw * 2 - 0.12, 1.05, 0.1, K.door); lever.rotation.z = 0.1;
  [0.35, 1.8].forEach(y => add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 10), black), 0.01, y, 0.05, K.door));

  // doorway to the dining room, with its curtain
  const dining = add(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.5), new THREE.MeshBasicMaterial({ map: T.dining, color: 0xd8c8b8 })), N, 1.15, Z - 0.8);
  dining.material.fog = false;
  [[N - dw - 0.02, 1.08, 0.09, 2.16], [N + dw + 0.02, 1.08, 0.09, 2.16], [N, 2.17, 1.2, 0.09]].forEach(([x, y, w, h]) => box(w, h, 0.16, darkWood, x, y, Z + 0.03));
  const rod = add(new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.2), darkWood), N, 2.07, Z + 0.13); rod.rotation.z = Math.PI / 2;
  K.noren = []; const nt = texNoren();
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(); g.position.set(N - 0.345 + k * 0.345, 2.06, Z + 0.13); scene.add(g);
    const t2 = nt.clone(); t2.needsUpdate = true; t2.repeat.set(1 / 3, 1); t2.offset.set(k / 3, 0);
    const geo = new THREE.PlaneGeometry(0.335, 0.86, 8, 8); geo.translate(0, -0.43, 0); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 26 + k) * 0.012 * -p.getY(i)); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, std({ map: t2, side: THREE.DoubleSide, roughness: 0.95 }))); K.noren.push(g);
  }

  // window over the sink, with the street outside and falling snow
  const wx = 0, wy = 1.68, ww = 1.2, wh = 0.82;
  K.winNight = T.night; K.winDay = T.day;
  [T.night, T.day].forEach(t => { const im = t.image, asp = im.width / im.height, want = ww / wh; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; if (asp < want) { t.repeat.set(1, asp / want); t.offset.set(0, t === T.night ? 0.24 : 0.36); } });
  K.win = add(new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), new THREE.MeshBasicMaterial({ map: T.night, toneMapped: false })), wx, wy, Z + 0.012);
  [[wx, wy + wh / 2, ww + 0.14, 0.07], [wx, wy - wh / 2, ww + 0.14, 0.07], [wx - ww / 2, wy, 0.07, wh], [wx + ww / 2, wy, 0.07, wh], [wx, wy, 0.035, wh], [wx, wy + 0.08, ww, 0.03]].forEach(([x, y, w, h]) => box(w, h, 0.08, darkWood, x, y, Z + 0.05));
  box(ww + 0.24, 0.04, 0.2, darkWood, wx, wy - wh / 2 - 0.04, Z + 0.1);
  const sn = 90, sp = new Float32Array(sn * 3); K.snowSeed = []; for (let i = 0; i < sn; i++) K.snowSeed.push([Math.random(), Math.random(), 0.05 + Math.random() * 0.09, Math.random() * 7]);
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); K.soft = texSoft();
  K.snow = new THREE.Points(sg, new THREE.PointsMaterial({ map: K.soft, color: 0xffffff, size: 0.026, transparent: true, depthWrite: false, opacity: 0.9 })); K.snow.position.set(wx, wy, Z + 0.02); K.snow.frustumCulled = false; scene.add(K.snow);

  // modelled props
  const P = {}; A.props.scene.children.slice().forEach(o => { P[o.name] = o; });
  K.props = P;
  const put = (name, s, x, y, z, ry = 0, sh = false, base = 0) => { // y is where its lowest point rests
    const holder = new THREE.Group(), o = P[name]; const bb = new THREE.Box3().setFromObject(o); o.position.y -= base ? 0 : bb.min.y; holder.add(o); holder.scale.setScalar(s); holder.position.set(x, y, z); holder.rotation.y = ry;
    o.traverse(m => { if (m.isMesh) { m.castShadow = sh; m.receiveShadow = true; m.material.envMapIntensity = 1; } }); scene.add(holder); return holder;
  };
  put('stove', 0.7, -1.3, 0, -2.52);
  put('sink', 0.82, -0.02, 0, -2.58);
  put('fridge', 1.02, 1.42, 0, -2.58);
  P.fridge.traverse(m => { if (m.isMesh) { m.material.emissive = new THREE.Color(0xffffff); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = 0.5; } });
  put('pans', 0.56, -1.3, 1.52, Z + 0.13);
  put('jars', 0.5, -1.3, 2.2, Z + 0.17);
  put('bowls', 0.5, 0, 2.18, Z + 0.15);
  put('barrels', 0.62, -3.02, 0, -1.55, 0.75, true);
  put('rice', 0.17, -1.34, ct, -0.8, 0.5, true);
  put('bonsai', 0.21, 1.34, ct, -0.78, -0.3, true);
  K.cat = put('cat', 0.115, 0.92, ct, -0.88, -0.35, true);
  K.stool = put('stool', 0.4, ROOM.nap.x, 0, ROOM.nap.z - 0.06, 0.4); K.stool.scale.set(0.24, 0.345, 0.24);
  K.lanterns = [-2.02, 2.06].map((x, i) => { const src = i ? P.lantern.clone(true) : P.lantern; P.lantern = src; const h = new THREE.Group(); src.position.set(0, -1.0, 0); h.add(src); h.scale.setScalar(0.22); h.position.set(x, 2.52, -1.9); src.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive = new THREE.Color(0xff5a30); m.material.emissiveMap = m.material.map; m.material.emissiveIntensity = 1.6; } }); scene.add(h); return h; });
  K.lamps = [-0.88, 0.88].map((x, i) => { const src = i ? P.lamp.clone(true) : P.lamp; P.lamp = src; const h = new THREE.Group(); src.position.set(0, -0.95, 0); h.add(src); h.scale.setScalar(0.23); h.position.set(x, 2.62, -0.72); src.traverse(m => { if (m.isMesh) m.castShadow = false; }); scene.add(h);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2), black); cord.position.y = 1; h.add(cord);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd9a0).multiplyScalar(2.2) })); glow.position.y = -1.68; h.add(glow);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.soft, color: 0xffb766, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(3.4); halo.position.y = -1.75; h.add(halo);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 2.7, 4.6, 24, 1, true), new THREE.MeshBasicMaterial({ map: K.beamTex || (K.beamTex = texBeam()), transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); cone.position.y = -4.1; h.add(cone); h.cone = cone;
    return h; });
  // wall clock
  const clock = new THREE.Group(); clock.position.set(1.42, 2.5, Z + 0.06); scene.add(clock);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.028, 12, 40), std({ color: 0x9a6a34, metalness: 0.9, roughness: 0.3 })); clock.add(rim);
  clock.add(new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), std({ map: texClock(), roughness: 0.45 })));
  const hand = (w, l) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.008), black); m.geometry.translate(0, l / 2 - 0.02, 0.02); clock.add(m); return m; };
  K.hHand = hand(0.02, 0.12); K.mHand = hand(0.013, 0.18);
  // goldfish bowl on the counter
  const bowl = new THREE.Group(); bowl.position.set(-0.86, ct, -0.94); scene.add(bowl);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.115, 32, 20, 0, Math.PI * 2, 0.55, Math.PI - 0.95), new THREE.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: 0.2, roughness: 0.03, metalness: 0.1, envMapIntensity: 3, side: THREE.DoubleSide, depthWrite: false })); glass.position.y = 0.108; glass.renderOrder = 3; bowl.add(glass);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.061, 0.005, 8, 32), new THREE.MeshStandardMaterial({ color: 0xdff4ff, roughness: 0.1, transparent: true, opacity: 0.6 })); lip.rotation.x = Math.PI / 2; lip.position.y = 0.206; bowl.add(lip);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), new THREE.MeshStandardMaterial({ color: 0x8fd0e8, transparent: true, opacity: 0.35, roughness: 0.05, envMapIntensity: 2, depthWrite: false })); water.rotation.x = -Math.PI / 2; water.position.y = 0.158; water.renderOrder = 2; bowl.add(water);
  for (let i = 0; i < 26; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 5), std({ color: [0xd8d0c0, 0x9a9088, 0x6f8a90][i % 3], roughness: 0.6 })); const an = i * 2.4, rr = 0.058 * Math.sqrt(i / 26); p.position.set(Math.cos(an) * rr, 0.012 + rr * rr * 2, Math.sin(an) * rr); bowl.add(p); }
  K.fish = new THREE.Group(); bowl.add(K.fish);
  const fm = std({ color: 0xff7a22, roughness: 0.35, emissive: 0x7a2200, emissiveIntensity: 0.5, side: THREE.DoubleSide });
  const fb = new THREE.Mesh(new THREE.SphereGeometry(0.02, 14, 10), fm); fb.scale.set(0.62, 0.85, 1.35); K.fish.add(fb);
  const tailG = new THREE.CircleGeometry(0.026, 10, -0.9, 1.8); tailG.rotateY(Math.PI / 2); K.tail = new THREE.Mesh(tailG, fm); K.tail.position.z = -0.022; K.fish.add(K.tail);

  // the knife
  K.makeKnife = () => {
    const g = new THREE.Group(), s = new THREE.Shape(); s.moveTo(0, 0.018); s.lineTo(-0.19, 0.018); s.quadraticCurveTo(-0.222, 0.008, -0.232, -0.012); s.quadraticCurveTo(-0.13, -0.026, 0, -0.022); s.closePath();
    const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.0025, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 1 }), std({ color: 0xe4e9ee, metalness: 0.95, roughness: 0.16, envMapIntensity: 1.8 })); blade.rotation.x = -Math.PI / 2; g.add(blade);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.02, 14), std({ color: 0x20160f, roughness: 0.4 })); col.rotation.z = Math.PI / 2; col.position.x = 0.01; g.add(col);
    const h = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0135, 0.115, 14), std({ map: T.walnut, color: 0xe8c9a0, roughness: 0.5 })); h.rotation.z = Math.PI / 2; h.position.x = 0.077; g.add(h);
    g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g;
  };

  // crate he carries (the model is deeper than it is wide, so it's squashed front to back)
  K.crate = new THREE.Group(); { const o = P.crate; const bb = new THREE.Box3().setFromObject(o); o.position.y -= bb.min.y; const h = new THREE.Group(); h.add(o); h.scale.set(0.31, 0.24, 0.18); K.crate.add(h); o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.material.side = THREE.DoubleSide; } }); }
  K.crate.inside = new THREE.Group(); K.crate.add(K.crate.inside); K.crate.visible = false; scene.add(K.crate);

  // flames under the pots, steam above them, dust in the lamplight, mist from the cool room
  K.flames = []; const flameMat = new THREE.SpriteMaterial({ map: K.soft, color: 0x4f8fff, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending });
  [[-1.62, 0.98], [-1.0, 0.98]].forEach(([x, y]) => { for (let k = 0; k < 9; k++) { const s = new THREE.Sprite(flameMat); const a2 = (k / 9) * Math.PI * 2; s.position.set(x + Math.cos(a2) * 0.12, y, -2.48 + Math.sin(a2) * 0.12); s.scale.set(0.045, 0.06, 1); scene.add(s); K.flames.push(s); } });
  const puff = (n, col) => { const l = []; for (let k = 0; k < n; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.soft, color: col, transparent: true, opacity: 0, depthWrite: false, rotation: Math.random() * 6 })); s.scale.setScalar(0.3); scene.add(s); l.push({ s, life: k / n, seed: Math.random() * 9, vx: 0, vy: 0, vz: 0 }); } return l; };
  K.steam = puff(14, 0xffe6cc); K.mist = puff(20, 0xd4efff); K.mist.forEach(m => (m.life = 99));
  const dn = 70, dpz = new Float32Array(dn * 3); for (let i = 0; i < dn; i++) { dpz[i * 3] = (Math.random() - 0.5) * 3; dpz[i * 3 + 1] = 1 + Math.random() * 1.2; dpz[i * 3 + 2] = -1.9 + Math.random() * 2.2; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpz, 3));
  K.dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: K.soft, color: 0xffd9a0, size: 0.011, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })); scene.add(K.dust);

  // lights. The number of lights never changes, only how bright they are.
  K.hemi = new THREE.HemisphereLight(0xffe2c0, 0x2a2438, 0.5); scene.add(K.hemi);
  K.key = new THREE.SpotLight(0xffcf94, 26, 9, 0.86, 0.75, 1.7); K.key.position.set(0.5, 2.75, 0.75); K.key.target.position.set(0, 0.85, -1.0);
  K.key.castShadow = true; K.key.shadow.mapSize.set(1024, 1024); K.key.shadow.bias = -0.0006; K.key.shadow.normalBias = 0.015; K.key.shadow.radius = 5; K.key.shadow.camera.near = 0.5; K.key.shadow.camera.far = 6; scene.add(K.key, K.key.target);
  K.lampL = new THREE.PointLight(0xffb867, 3.2, 5, 1.8); K.lampL.position.set(0, 2.05, -1.15); scene.add(K.lampL);
  K.rim = new THREE.SpotLight(0x8fb4ff, 10, 7, 0.9, 0.9, 1.5); K.rim.position.set(1.0, 2.35, -2.75); K.rim.target.position.set(-0.05, 1.0, -1.1); scene.add(K.rim, K.rim.target);
  K.fire = new THREE.PointLight(0xff9648, 2.0, 3, 1.8); K.fire.position.set(-1.3, 1.3, -1.75); scene.add(K.fire);
  K.fridgeL = new THREE.PointLight(0xcfe8ff, 1.8, 3.2, 1.8); K.fridgeL.position.set(1.42, 1.3, -1.95); scene.add(K.fridgeL);
  K.coldLight = new THREE.PointLight(0x8fd8ff, 0, 5, 1.5); K.coldLight.position.set(D + 0.15, 1.9, Z - 0.35); scene.add(K.coldLight);

  K.chef = makeChef(A.chef, T['chef-face']); scene.add(K.chef.root);
  K.bubbleTex = {}; ['?', '!', 'bell', '\u266A'].forEach(k => (K.bubbleTex[k] = texBubble(k))); K.bubbleTex.z = texZ();
  K.bubbles = [];

  // night: lamps low, blue light through the window. Otherwise early morning, brighter and softer.
  K.setNight = on => {
    K.win.material.map = on ? K.winNight : K.winDay; K.win.material.needsUpdate = true; K.win.material.color.setScalar(on ? 0.95 : 1.1);
    K.hemi.intensity = on ? 0.4 : 0.95; K.hemi.color.set(on ? 0xffd9b0 : 0xfff0dc);
    K.key.intensity = on ? 9 : 11; K.key.color.set(on ? 0xffc383 : 0xffe0b8);
    K.lampL.intensity = on ? 1.5 : 1.2; K.rim.intensity = on ? 7 : 7; K.rim.color.set(on ? 0x86aaff : 0xffe6c4);
    scene.environmentIntensity = on ? 0.5 : 0.8; K.snow.material.opacity = on ? 0.95 : 0.6;
    scene.background.set(on ? 0x120e10 : 0x221a18); K.coldLight.intensity = 0; K.night = on; K.vegTint = on ? 0xe0bc98 : 0xf6e2cc;
  };
  // the light of each chapter: the colour of the window, the room and the lamp. setNight puts everything back
  const TIMES = {
    dawn: [false, [0xffc4a0, 1.0], [0xffdcc0, 0.8], [0xffcf9c, 10], 0xffb98a, 0xf4d8bc], morning: [false, [0xfff4e4, 1.15], [0xfff4e2, 1.05], [0xffe8c8, 12], 0xfff0d8, 0xfae8d4],
    noon: [false, [0xffffff, 1.25], [0xffffff, 1.2], [0xfff4e0, 13], 0xffffff, 0xfff0e0], tea: [false, [0xffcf8a, 1.1], [0xffe2b4, 0.95], [0xffc070, 13], 0xffc27a, 0xfadcb4],
    dusk: [true, [0xff9a7a, 0.95], [0xffc4a0, 0.5], [0xffb070, 10], 0xc890d8, 0xe8bc98], midnight: [true, [0xa8c0ff, 0.8], [0xc8d0ff, 0.36], [0xffbe88, 7.5], 0x7898ff, 0xd0b4a4],
  };
  K.setTime = name => {
    const [night, win, hemi, key, rim, veg] = TIMES[name]; K.setNight(night); K.vegTint = veg;
    K.win.material.color.set(win[0]).multiplyScalar(win[1]); K.hemi.color.set(hemi[0]); K.hemi.intensity = hemi[1]; K.key.color.set(key[0]); K.key.intensity = key[1]; K.rim.color.set(rim);
  };
  // everything that moves by itself
  let clockT = 21.6;
  K.tick = (t, dt, cold = 0) => {
    const f = K.snow.geometry.attributes.position; for (let i = 0; i < sn; i++) { const s = K.snowSeed[i]; const y = 1 - ((s[1] + t * s[2]) % 1), x = ((s[0] + Math.sin(t * 0.5 + s[3]) * 0.03 + t * 0.012) % 1 + 1) % 1; f.setXYZ(i, (x - 0.5) * (ww - 0.05), (y - 0.5) * (wh - 0.05), 0); } f.needsUpdate = true;
    const fl = 0.85 + Math.sin(t * 13) * 0.07 + Math.sin(t * 21.7) * 0.06; K.fire.intensity = 0.9 * fl; K.flames.forEach((s, i) => { s.scale.y = 0.055 + 0.02 * Math.sin(t * 17 + i * 1.9); });
    K.steam.forEach((m, i) => { m.life += dt * 0.26; if (m.life > 1) m.life -= 1; const l = m.life, big = i % 3; m.s.position.set((big ? -1.62 : -1.0) + Math.sin(l * 5 + m.seed) * 0.05 * (1 + l * 2), (big ? 1.36 : 1.16) + l * 0.95, -2.42 + l * 0.15); m.s.scale.setScalar(0.14 + l * 0.5); m.s.material.opacity = Math.sin(Math.min(1, l * 1.05) * Math.PI) * 0.17; m.s.material.rotation = m.seed + l; });
    K.dust.rotation.y = Math.sin(t * 0.05) * 0.1; K.dust.position.y = Math.sin(t * 0.17) * 0.08; K.dust.material.opacity = 0.35 + Math.sin(t * 0.7) * 0.1;
    if (!reduced) { K.lanterns.forEach((h, i) => { h.rotation.z = Math.sin(t * 0.8 + i) * 0.03; }); K.lamps.forEach((h, i) => { h.rotation.z = Math.sin(t * 0.62 + i * 2) * 0.012; }); K.cat.rotation.z = Math.sin(t * 1.9) * 0.045; }
    const fa = t * 0.7; K.fish.position.set(Math.cos(fa) * 0.052, 0.095 + Math.sin(t * 0.9) * 0.022, Math.sin(fa) * 0.052); K.fish.rotation.y = -fa; K.tail.rotation.y = Math.sin(t * 9) * 0.5;
    clockT += dt / 60; K.mHand.rotation.z = -(clockT % 1) * Math.PI * 2 - (K.clockSpin || 0) * 12; K.hHand.rotation.z = -((clockT % 12) / 12) * Math.PI * 2 - (K.clockSpin || 0);
    const cp = K.chef.root.position, near = Math.max(0, 1 - Math.hypot(cp.x - N, cp.z - Z) / 0.9);
    K.noren.forEach((g, k) => { g.rotation.x = Math.sin(t * 1.3 + k) * 0.03 + near * (0.55 + 0.25 * Math.sin(t * 6 + k)); });
    K.door.rotation.y = -cold * 1.75; K.coldLight.intensity = cold * 3.2; doorPane.emissiveIntensity = 0.15 + cold * 0.7;
    K.mist.forEach(m => { m.life += dt; if (m.life > 2.6 && cold > 0.3) { m.life = Math.random() * 0.5; m.s.position.set(D + (Math.random() - 0.5) * 0.8, 0.1 + Math.random() * 1.2, Z + 0.15); m.vx = (Math.random() - 0.25) * 0.4; m.vy = -0.1 + Math.random() * 0.06; m.vz = 0.3 + Math.random() * 0.45; } m.s.position.x += m.vx * dt; m.s.position.y = Math.max(0.08, m.s.position.y + m.vy * dt); m.s.position.z += m.vz * dt; m.s.material.opacity = m.life < 2.6 ? Math.sin((m.life / 2.6) * Math.PI) * 0.34 : 0; m.s.visible = m.s.material.opacity > 0.004; m.s.scale.setScalar(0.45 + Math.min(3, m.life) * 0.45); });
    for (let k = 0; k < K.bubbles.length; k++) { const b2 = K.bubbles[k]; b2.t += dt; const pop = b2.t < 0.25 ? smooth(b2.t / 0.25) * 1.1 : b2.t > b2.life - 0.4 ? smooth((b2.life - b2.t) / 0.4) : 1; b2.s.scale.setScalar(Math.max(0.001, b2.size * pop * (b2.grow ? 0.7 + b2.t * 0.35 : 1))); b2.s.position.y += b2.rise * dt; b2.s.position.x += (b2.drift || 0) * dt + (b2.grow ? Math.sin(b2.t * 3 + b2.seed) * 0.04 * dt : 0); if (b2.t > b2.life) { scene.remove(b2.s); b2.s.material.dispose(); K.bubbles.splice(k--, 1); } }
  };
  K.bubble = (sym, pos, life = 1.6, size = 0.34) => {
    const z = sym === 'z'; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.bubbleTex[sym], transparent: true, depthTest: false, toneMapped: false }));
    s.renderOrder = 10; if (!z) s.center.set(0.3, 0); s.position.copy(pos); s.scale.setScalar(0.001); scene.add(s);
    K.bubbles.push({ s, t: 0, life, size, rise: z ? 0.13 : 0.05, drift: z ? 0.07 : 0, grow: z, seed: Math.random() * 6 });
  };
  K.clearBubbles = () => { K.bubbles.forEach(b2 => scene.remove(b2.s)); K.bubbles.length = 0; };
  return K;
}
