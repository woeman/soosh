/* ===== 3D chef scenes (three.js). Each one ends by gliding down onto the board, then play goes back to 2D. ===== */
import * as THREE from 'three';

const canvas = document.getElementById('three');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sfx = n => { try { window.Sfx && window.Sfx[n] && window.Sfx[n](); } catch (e) {} };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const seg = (t, a, b) => smooth((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

let R = null, scene, cam, built = false;
const K = {}; // kitchen parts
const BOARD = { x: 0, z: -0.2, top: 0.935, w: 0.92 };

// ---------- textures drawn in code ----------
function ctex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
const texTiles = () => ctex(512, 512, (x, w, h) => {
  x.fillStyle = '#d9dde3'; x.fillRect(0, 0, w, h);
  const tw = w / 4, th = h / 8;
  for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) {
    const ox = (r % 2) * tw / 2, X = c * tw + ox, Y = r * th;
    const g = x.createLinearGradient(X, Y, X, Y + th); g.addColorStop(0, r === 6 ? '#4a5fa8' : '#fbfcfd'); g.addColorStop(1, r === 6 ? '#34478a' : '#e9eef3');
    x.fillStyle = g; x.fillRect(X + 3, Y + 3, tw - 6, th - 6);
  }
}, [6, 2]);
const texFloor = () => ctex(512, 512, (x, w, h) => {
  for (let k = 0; k < 8; k++) {
    const y = k * h / 8; x.fillStyle = ['#b07a48', '#a46f3f', '#b8834f', '#a87444'][k % 4]; x.fillRect(0, y, w, h / 8);
    x.strokeStyle = 'rgba(70,40,20,0.5)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke();
    const cut = ((k * 173) % 400) + 50; x.beginPath(); x.moveTo(cut, y); x.lineTo(cut, y + h / 8); x.stroke();
    x.strokeStyle = 'rgba(80,45,20,0.15)'; x.lineWidth = 1; for (let g = 0; g < 5; g++) { x.beginPath(); x.moveTo(0, y + 8 + g * 11); x.bezierCurveTo(w / 3, y + 2 + g * 12, w / 2, y + 14 + g * 10, w, y + 6 + g * 11); x.stroke(); }
  }
}, [4, 3]);
const texWood = () => ctex(256, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#e9c48c'); g.addColorStop(1, '#d8aa6c'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(140,90,40,0.25)'; for (let k = 0; k < 30; k++) { x.lineWidth = 1 + (k % 3); x.beginPath(); const y = k * 9; x.moveTo(0, y); x.bezierCurveTo(80, y + 6, 160, y - 6, w, y + 3); x.stroke(); }
}, [2, 1]);
const texCounterTop = () => ctex(512, 256, (x, w, h) => { if (window.Art) Art.counter(x, w, h, 40); else { x.fillStyle = '#2d3a6e'; x.fillRect(0, 0, w, h); } }, [3, 1]);
const texSteel = () => ctex(256, 512, (x, w, h) => {
  x.fillStyle = '#b9c0ca'; x.fillRect(0, 0, w, h);
  for (let k = 0; k < 400; k++) { x.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '60,70,80'},${Math.random() * 0.08})`; x.fillRect(0, Math.random() * h, w, 1 + Math.random() * 2); }
  x.strokeStyle = 'rgba(80,90,100,0.6)'; x.lineWidth = 4; x.strokeRect(14, 14, w - 28, h - 28);
  const g = x.createLinearGradient(0, 90, 0, 200); g.addColorStop(0, '#dff3ff'); g.addColorStop(1, '#a8d8f5'); x.fillStyle = g; x.fillRect(70, 80, w - 140, 120);
  x.fillStyle = 'rgba(255,255,255,0.8)'; for (let k = 0; k < 30; k++) { x.beginPath(); x.arc(70 + Math.random() * (w - 140), 80 + Math.random() * 120, 1 + Math.random() * 3, 0, 7); x.fill(); }
  x.strokeStyle = '#7d8794'; x.lineWidth = 6; x.strokeRect(70, 80, w - 140, 120);
});
const texNoren = () => ctex(256, 384, (x, w, h) => {
  x.fillStyle = '#26346a'; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 4;
  for (let r = 0; r < 6; r++) for (let c = -1; c < 5; c++) {
    const cx = c * 64 + (r % 2) * 32, cy = 150 + r * 34;
    for (let k = 0; k < 3; k++) { x.beginPath(); x.arc(cx, cy, 28 - k * 9, Math.PI, Math.PI * 2); x.stroke(); }
  }
  x.fillStyle = '#f4efe6'; x.beginPath(); x.arc(w / 2, 70, 40, 0, 7); x.fill();
  x.fillStyle = '#d94c3c'; x.beginPath(); x.arc(w / 2, 70, 26, 0, 7); x.fill();
});
const texWindow = night => ctex(256, 256, (x, w, h) => {
  const g = x.createLinearGradient(0, 0, 0, h);
  if (night) { g.addColorStop(0, '#0d1433'); g.addColorStop(1, '#2a2f66'); } else { g.addColorStop(0, '#8fd0ff'); g.addColorStop(1, '#e7f6ff'); }
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  if (night) {
    x.fillStyle = '#fff6d6'; x.beginPath(); x.arc(178, 70, 30, 0, 7); x.fill(); x.fillStyle = '#0d1433'; x.beginPath(); x.arc(166, 62, 28, 0, 7); x.fill();
    x.fillStyle = '#fff'; for (let k = 0; k < 40; k++) { x.globalAlpha = Math.random(); x.fillRect(Math.random() * w, Math.random() * h * 0.8, 2, 2); } x.globalAlpha = 1;
  } else {
    x.fillStyle = 'rgba(255,255,255,0.95)'; [[60, 80, 30], [90, 72, 36], [125, 82, 26], [180, 150, 22], [205, 145, 28]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); });
    x.fillStyle = '#ffb7c9'; for (let k = 0; k < 18; k++) { x.beginPath(); x.arc(20 + Math.random() * 220, 190 + Math.random() * 60, 6 + Math.random() * 8, 0, 7); x.fill(); }
  }
  x.strokeStyle = '#7a5532'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10); x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
});
const texClock = () => ctex(256, 256, (x, w) => {
  x.fillStyle = '#fff8ec'; x.beginPath(); x.arc(w / 2, w / 2, w / 2 - 4, 0, 7); x.fill();
  x.lineWidth = 10; x.strokeStyle = '#d94c3c'; x.stroke();
  x.fillStyle = '#3b2418'; for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; x.beginPath(); x.arc(w / 2 + Math.cos(a) * 96, w / 2 + Math.sin(a) * 96, k % 3 ? 4 : 8, 0, 7); x.fill(); }
});
const texSoft = () => ctex(64, 64, (x, w) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); });
function texBubble(sym) {
  return ctex(256, 256, (x, w) => {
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
    } else { x.font = `700 ${sym.length > 1 ? 84 : 130}px Fredoka, sans-serif`; x.fillText(sym, 128, 116); }
  });
}

// ---------- the chef ----------
function makeChef() {
  const M = (c, r = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const white = M(0xf8f4ea, 0.85), skin = M(0xf4c7a1, 0.6), navy = M(0x2d3a6e, 0.85), dark = M(0x2f2a33, 0.7), hair = M(0x3a2a22, 0.9), pink = M(0xff9a9a, 0.8), ink = M(0x1c1412, 0.35);
  const sh = m => { m.castShadow = true; return m; };
  const root = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = 0.56; root.add(hips);
  const legs = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * 0.12, 0, 0); hips.add(p);
    const leg = sh(new THREE.Mesh(new THREE.CapsuleGeometry(0.09, 0.28, 6, 12), dark)); leg.position.y = -0.24; p.add(leg);
    const shoe = sh(new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), ink)); shoe.scale.set(1, 0.6, 1.45); shoe.position.set(0, -0.47, 0.05); p.add(shoe);
    return p;
  });
  const torso = new THREE.Group(); hips.add(torso);
  const body = sh(new THREE.Mesh(new THREE.CapsuleGeometry(0.31, 0.26, 10, 24), white)); body.position.y = 0.3; body.scale.set(1.05, 1, 0.92); torso.add(body);
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.345, 0.42, 28, 1, true, -1.15, 2.3), navy); apron.material.side = THREE.DoubleSide; apron.position.y = 0.17; apron.scale.z = 0.95; torso.add(apron);
  const tie = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.025, 8, 32), navy); tie.rotation.x = Math.PI / 2; tie.position.y = 0.36; tie.scale.y = 0.92; torso.add(tie);
  [0.46, 0.34].forEach(y => [-1, 1].forEach(s => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), navy); b.position.set(s * 0.09, y + 0.06, 0.29); torso.add(b); }));
  const head = new THREE.Group(); head.position.y = 0.9; torso.add(head);
  const skull = sh(new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24), skin)); head.add(skull);
  const hairM = new THREE.Mesh(new THREE.SphereGeometry(0.312, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42), hair); hairM.rotation.x = -0.35; head.add(hairM);
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.045, 10, 36), navy); band.rotation.x = Math.PI / 2 - 0.3; band.position.y = 0.1; head.add(band);
  const band2 = new THREE.Mesh(new THREE.TorusGeometry(0.302, 0.018, 8, 36), white); band2.rotation.x = Math.PI / 2 - 0.3; band2.position.y = 0.11; head.add(band2);
  const knot = new THREE.Group(); knot.position.set(0, 0.2, -0.28); head.add(knot);
  [-1, 1].forEach(s => { const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.12, 4, 8), navy); t.position.set(s * 0.05, -0.06, -0.02); t.rotation.z = s * 0.6; knot.add(t); });
  [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), skin); e.position.set(s * 0.29, -0.02, 0); e.scale.set(0.6, 1, 1); head.add(e); });
  const eyesOpen = new THREE.Group(), eyesShut = new THREE.Group(), eyesHappy = new THREE.Group();
  [-1, 1].forEach(s => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), ink); e.position.set(s * 0.105, 0.02, 0.272); e.scale.set(1, 1.25, 0.6); eyesOpen.add(e);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); hl.position.set(s * 0.105 - 0.012, 0.04, 0.3); eyesOpen.add(hl);
    const c = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 6, 12, Math.PI), ink); c.position.set(s * 0.105, 0.01, 0.285); c.rotation.z = Math.PI; eyesShut.add(c);
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.009, 6, 12, Math.PI), ink); h.position.set(s * 0.105, 0.0, 0.285); eyesHappy.add(h);
    const ck = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), pink); ck.position.set(s * 0.17, -0.08, 0.24); ck.scale.set(1, 0.6, 0.35); head.add(ck);
    const br = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.045, 4, 6), hair); br.position.set(s * 0.105, 0.105, 0.27); br.rotation.z = Math.PI / 2 + s * 0.15; head.add(br);
  });
  head.add(eyesOpen, eyesShut, eyesHappy); eyesShut.visible = eyesHappy.visible = false;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), skin); nose.position.set(0, -0.03, 0.3); head.add(nose);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 6, 14, Math.PI), ink); smile.position.set(0, -0.1, 0.275); smile.rotation.z = Math.PI; head.add(smile);
  const mouthO = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 10), new THREE.MeshStandardMaterial({ color: 0x6b2a2a })); mouthO.position.set(0, -0.11, 0.27); mouthO.scale.z = 0.4; mouthO.visible = false; head.add(mouthO);
  const arms = [-1, 1].map(s => {
    const p = new THREE.Group(); p.position.set(s * 0.34, 0.5, 0); torso.add(p);
    const a = sh(new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.26, 6, 12), white)); a.position.y = -0.17; p.add(a);
    const hand = sh(new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), skin)); hand.position.y = -0.37; p.add(hand);
    p.hand = hand; return p;
  });
  return { root, hips, legs, torso, head, eyesOpen, eyesShut, eyesHappy, smile, mouthO, armL: arms[0], armR: arms[1] };
}
// pose: { walk, phase, armL:[x,z], armR:[x,z], lean, sit, look:[yaw,tilt], eyes, mouth, bob }
function poseChef(c, p, t) {
  const sw = Math.sin(p.phase || 0) * (p.walk || 0);
  c.legs[0].rotation.x = sw * 0.7 - (p.sit || 0) * 1.45; c.legs[1].rotation.x = -sw * 0.7 - (p.sit || 0) * 1.45;
  c.hips.position.y = 0.56 + Math.abs(Math.cos(p.phase || 0)) * 0.035 * (p.walk || 0) - (p.sit || 0) * 0.02;
  const breathe = Math.sin(t * (p.sleep ? 2.6 : 2)) * (p.sleep ? 0.03 : 0.012);
  c.torso.rotation.x = (p.lean || 0) + breathe * (p.sleep ? 1 : 0);
  c.torso.scale.set(1 + breathe * 0.5, 1 + breathe, 1 + breathe * 0.5);
  const aL = p.armL || [0, 0], aR = p.armR || [0, 0];
  c.armL.rotation.x = aL[0] - sw * 0.5; c.armL.rotation.z = -0.08 + aL[1];
  c.armR.rotation.x = aR[0] + sw * 0.5; c.armR.rotation.z = 0.08 - aR[1];
  const lk = p.look || [0, 0, 0];
  c.head.rotation.set(lk[1], lk[0], lk[2] || 0);
  c.eyesOpen.visible = (p.eyes || 'open') === 'open'; c.eyesShut.visible = p.eyes === 'shut'; c.eyesHappy.visible = p.eyes === 'happy';
  c.smile.visible = p.mouth !== 'o'; c.mouthO.visible = p.mouth === 'o';
  if (p.mouth === 'o') c.mouthO.scale.setScalar(0.8 + Math.max(0, Math.sin(t * 2.6)) * 0.6);
}

function makeCrate() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ map: texWood(), roughness: 0.8 });
  const parts = [[0.5, 0.03, 0.34, 0, 0, 0], [0.5, 0.15, 0.025, 0, 0.08, 0.16], [0.5, 0.15, 0.025, 0, 0.08, -0.16], [0.025, 0.15, 0.34, 0.24, 0.08, 0], [0.025, 0.15, 0.34, -0.24, 0.08, 0]];
  parts.forEach(([w, h, d, x, y, z]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; g.add(b); });
  g.inside = new THREE.Group(); g.add(g.inside);
  return g;
}

// ---------- kitchen ----------
function build() {
  R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.outputColorSpace = THREE.SRGBColorSpace;
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2b2f55);
  scene.fog = new THREE.Fog(0x2b2f55, 7, 14);
  cam = new THREE.PerspectiveCamera(45, 1, 0.05, 40);

  const std = o => new THREE.MeshStandardMaterial(o);
  // floor, walls
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 10), std({ map: texFloor(), roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const tiles = texTiles();
  const back = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.4), std({ map: tiles, roughness: 0.4 })); back.position.set(0, 1.7, -1.4); back.receiveShadow = true; scene.add(back);
  [-1, 1].forEach(s => { const w = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.4), std({ map: tiles, roughness: 0.4 })); w.position.set(s * 4.6, 1.7, 2.6); w.rotation.y = -s * Math.PI / 2; scene.add(w); });
  const skirting = new THREE.Mesh(new THREE.BoxGeometry(12, 0.12, 0.04), std({ color: 0x6b4426 })); skirting.position.set(0, 0.06, -1.38); scene.add(skirting);
  // counter
  const cw = 3.4, cd = 0.8;
  const cbody = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.86, cd), std({ map: texWood(), roughness: 0.75 })); cbody.position.set(0, 0.43, -0.22); cbody.castShadow = cbody.receiveShadow = true; scene.add(cbody);
  for (let k = 0; k < 4; k++) { const p = new THREE.Mesh(new THREE.BoxGeometry(cw / 4 - 0.1, 0.62, 0.02), std({ color: 0xc89660, roughness: 0.7 })); p.position.set(-cw / 2 + cw / 8 + k * cw / 4, 0.42, 0.185); scene.add(p); }
  const ctop = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.08, 0.06, cd + 0.06), [std({ color: 0x23305e }), std({ color: 0x23305e }), std({ map: texCounterTop(), roughness: 0.35 }), std({ color: 0x23305e }), std({ color: 0x23305e }), std({ color: 0x23305e })]);
  ctop.position.set(0, 0.89, -0.22); ctop.receiveShadow = true; ctop.castShadow = true; scene.add(ctop);
  // back counter and shelves
  const bc = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 0.4), std({ color: 0x8f5e36, roughness: 0.8 })); bc.position.set(-0.4, 0.45, -1.2); bc.castShadow = bc.receiveShadow = true; scene.add(bc);
  const jarCols = [0xd94c3c, 0xf2b400, 0x4a8f3c, 0x2d3a6e, 0xffffff];
  [1.55, 2.05].forEach((y, r) => {
    const sh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.26), std({ color: 0x9a6a3e })); sh.position.set(-0.4, y, -1.27); sh.castShadow = true; scene.add(sh);
    for (let k = 0; k < 6; k++) {
      const h = 0.12 + ((k * 7 + r) % 3) * 0.05;
      const j = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, h, 16), std({ color: 0xe9f1f4, roughness: 0.15, transparent: true, opacity: 0.85 })); j.position.set(-1.05 + k * 0.26, y + 0.025 + h / 2, -1.27); j.castShadow = true; scene.add(j);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 16), std({ color: jarCols[(k + r) % 5] })); lid.position.set(j.position.x, y + 0.04 + h, -1.27); scene.add(lid);
    }
  });
  // window, clock, lamp
  K.winDay = texWindow(false); K.winNight = texWindow(true);
  K.win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: K.winDay, toneMapped: false })); K.win.position.set(1.35, 1.85, -1.39); scene.add(K.win);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.12), std({ color: 0x7a5532 })); sill.position.set(1.35, 1.38, -1.34); scene.add(sill);
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.1, 14), std({ color: 0xd9784c })); pot.position.set(1.1, 1.45, -1.32); scene.add(pot);
  const plant = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), std({ color: 0x4f9a37 })); plant.position.set(1.1, 1.56, -1.32); plant.scale.y = 1.3; scene.add(plant);
  const clock = new THREE.Group(); clock.position.set(0.55, 2.45, -1.37); scene.add(clock);
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.2, 32), new THREE.MeshStandardMaterial({ map: texClock(), roughness: 0.5 })); clock.add(face);
  K.hHand = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.1, 0.01), std({ color: 0x3b2418 })); K.hHand.geometry.translate(0, 0.05, 0.01); clock.add(K.hHand);
  K.mHand = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.15, 0.01), std({ color: 0x3b2418 })); K.mHand.geometry.translate(0, 0.075, 0.015); clock.add(K.mHand);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.2, 24, 1, true), std({ color: 0xd94c3c, side: THREE.DoubleSide, roughness: 0.6 })); shade.position.set(-1.05, 2.05, -0.45); scene.add(shade);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.3), std({ color: 0x222222 })); cord.position.set(-1.05, 2.8, -0.45); scene.add(cord);
  K.bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff1c8 })); K.bulb.position.set(-1.05, 1.96, -0.45); scene.add(K.bulb);
  // cool room door (left)
  const doorX = -2.75;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.25, 0.12), std({ color: 0x8a939e, metalness: 0.5, roughness: 0.4 })); frame.position.set(doorX, 1.125, -1.38); scene.add(frame);
  K.coldGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 2.1), new THREE.MeshBasicMaterial({ color: 0x9fdcff, toneMapped: false })); K.coldGlow.position.set(doorX, 1.05, -1.32); scene.add(K.coldGlow);
  K.door = new THREE.Group(); K.door.position.set(doorX - 0.5, 0, -1.29); scene.add(K.door);
  const dp = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.1, 0.07), std({ map: texSteel(), metalness: 0.55, roughness: 0.35 })); dp.position.set(0.5, 1.05, 0); dp.castShadow = true; K.door.add(dp);
  const handle = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.4, 4, 8), std({ color: 0x5f6873, metalness: 0.8, roughness: 0.25 })); handle.position.set(0.88, 1.05, 0.08); K.door.add(handle);
  K.coldLight = new THREE.PointLight(0x8fd8ff, 0, 4, 1.5); K.coldLight.position.set(doorX, 1.2, -0.9); scene.add(K.coldLight);
  const sign = new THREE.Mesh(new THREE.CircleGeometry(0.11, 6), new THREE.MeshBasicMaterial({ map: ctex(128, 128, (x) => { x.fillStyle = '#4a9fe0'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#fff'; x.lineWidth = 10; for (let k = 0; k < 3; k++) { x.save(); x.translate(64, 64); x.rotate((k * Math.PI) / 3); x.beginPath(); x.moveTo(0, -44); x.lineTo(0, 44); x.stroke(); x.restore(); } }) })); sign.position.set(doorX, 2.42, -1.31); scene.add(sign);
  // noren doorway (right)
  const norenX = 2.75;
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.15), new THREE.MeshBasicMaterial({ color: 0x1a1830 })); dark.position.set(norenX, 1.075, -1.385); scene.add(dark);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.25), std({ color: 0x6b4426 })); rod.rotation.z = Math.PI / 2; rod.position.set(norenX, 2.15, -1.33); scene.add(rod);
  K.noren = [];
  const nt = texNoren();
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(); g.position.set(norenX - 0.37 + k * 0.37, 2.14, -1.33); scene.add(g);
    const t2 = nt.clone(); t2.needsUpdate = true; t2.repeat.set(1 / 3, 1); t2.offset.set(k / 3, 0);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.85), new THREE.MeshStandardMaterial({ map: t2, side: THREE.DoubleSide, roughness: 0.9 })); p.position.y = -0.425; g.add(p);
    K.noren.push(g);
  }
  // stool for naps
  K.stool = new THREE.Group(); K.stool.position.set(1.2, 0, -0.98); scene.add(K.stool);
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 20), std({ color: 0xd94c3c })); seat.position.y = 0.56; seat.castShadow = true; K.stool.add(seat);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56), std({ color: 0x6b4426 })); l.position.set(a * 0.12, 0.28, b * 0.12); K.stool.add(l); });
  // lights
  K.hemi = new THREE.HemisphereLight(0xfff2dc, 0x3a4378, 0.9); scene.add(K.hemi);
  K.sun = new THREE.DirectionalLight(0xfff0d8, 1.8); K.sun.position.set(2.2, 4.2, 3.2); K.sun.target.position.set(0, 0.8, -0.4);
  K.sun.castShadow = true; K.sun.shadow.mapSize.set(1024, 1024); K.sun.shadow.camera.left = -3.5; K.sun.shadow.camera.right = 3.5; K.sun.shadow.camera.top = 3; K.sun.shadow.camera.bottom = -1.5; K.sun.shadow.bias = -0.0008; K.sun.shadow.radius = 4;
  scene.add(K.sun, K.sun.target);
  K.lamp = new THREE.PointLight(0xffd59a, 1.2, 4, 1.6); K.lamp.position.set(-1.05, 1.85, -0.45); scene.add(K.lamp);
  K.nightLamp = new THREE.PointLight(0xffc98a, 0, 3, 1.6); K.nightLamp.position.set(0.9, 1.7, 0.2); scene.add(K.nightLamp);
  // chef, crate
  K.chef = makeChef(); scene.add(K.chef.root);
  K.chef.root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  K.crate = makeCrate(); scene.add(K.crate);
  K.soft = texSoft();
  K.mist = [];
  for (let k = 0; k < 18; k++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.soft, color: 0xd9f2ff, transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(0.6); scene.add(s); K.mist.push({ s, life: 99, vx: 0, vy: 0, vz: 0 }); }
  K.bubbleTex = {}; ['?', '!', 'Zzz', 'bell', '…', '♪'].forEach(k => (K.bubbleTex[k] = texBubble(k)));
  K.bubbles = [];
  built = true;
}

function bubble(sym, pos, life = 1.6, size = 0.34) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.bubbleTex[sym], transparent: true, depthTest: false }));
  s.renderOrder = 10; s.center.set(0.3, 0); s.position.copy(pos); s.scale.setScalar(0.01); scene.add(s);
  K.bubbles.push({ s, t: 0, life, size, rise: sym === 'Zzz' ? 0.25 : 0.05 });
}
function tickBubbles(dt) {
  for (let k = 0; k < K.bubbles.length; k++) {
    const b = K.bubbles[k]; b.t += dt;
    const pop = b.t < 0.25 ? smooth(b.t / 0.25) * 1.1 : b.t > b.life - 0.3 ? smooth((b.life - b.t) / 0.3) : 1 + Math.sin(b.t * 5) * 0.03;
    b.s.scale.setScalar(Math.max(0.001, b.size * pop)); b.s.position.y += b.rise * dt;
    if (b.t > b.life) { scene.remove(b.s); b.s.material.dispose(); K.bubbles.splice(k--, 1); }
  }
}
function mist(dt, on) {
  K.mist.forEach(m => {
    m.life += dt;
    if (m.life > 2.2 && on) { m.life = Math.random() * 0.4; m.s.position.set(-2.75 + (Math.random() - 0.5) * 0.8, 0.2 + Math.random() * 1.6, -1.25); m.vx = (Math.random() - 0.2) * 0.4; m.vy = -0.05 + Math.random() * 0.1; m.vz = 0.25 + Math.random() * 0.35; }
    m.s.position.x += m.vx * dt; m.s.position.y += m.vy * dt; m.s.position.z += m.vz * dt;
    const a = m.life < 2.2 ? Math.sin((m.life / 2.2) * Math.PI) * 0.5 : 0;
    m.s.material.opacity = a; m.s.scale.setScalar(0.4 + m.life * 0.5);
  });
}

// ---------- one play ----------
let P = null; // current play state
const keys = new Set();
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if ('ijklou'.includes(k) && Scenes.active) { keys.add(k); e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
let drag = null;
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY }; });
addEventListener('pointermove', e => { if (!drag || !P) return; P.yaw -= (e.clientX - drag.x) * 0.006; P.pitch = clamp(P.pitch + (e.clientY - drag.y) * 0.004, -0.5, 0.6); drag = { x: e.clientX, y: e.clientY }; });
addEventListener('pointerup', () => { drag = null; });

function boardTexture(o) {
  // the 2D board picture, with its frost, so the hand-over is seamless
  const src = o.board, c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d'); x.drawImage(src, 0, 0);
  const sc = src.width / o.rect.w; x.scale(sc, sc);
  (o.frost || []).forEach((f, i) => { if (f > 0) Art.frost(x, o.pad + (i % o.W) * o.cs, o.pad + Math.floor(i / o.W) * o.cs, o.cs, f, 0.5); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const texCache = new Map();
let O = null;
function pieceTex(t, s, mood) {
  const k = t + ':' + s + ':' + mood;
  if (!texCache.has(k)) { const tx = new THREE.CanvasTexture(O.pieceTex(t, s, mood)); tx.colorSpace = THREE.SRGBColorSpace; texCache.set(k, tx); }
  return texCache.get(k);
}

function setupPlay(name, o) {
  if (!built) build();
  O = o;
  const group = new THREE.Group(); scene.add(group);
  const bwW = BOARD.w, bhW = BOARD.w * (o.rect.h / o.rect.w);
  const m2w = bwW / o.rect.w; // metres per screen px of the 2D board
  const boardMats = [new THREE.MeshStandardMaterial({ color: 0xc8955a, roughness: 0.7 })];
  const topMat = new THREE.MeshBasicMaterial({ map: boardTexture(o), toneMapped: false });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(bwW, 0.035, bhW), [boardMats[0], boardMats[0], topMat, boardMats[0], boardMats[0], boardMats[0]]);
  slab.position.set(BOARD.x, BOARD.top - 0.0175, BOARD.z); slab.castShadow = true; slab.receiveShadow = true; group.add(slab);
  // knife on the board, where the 2D one lies
  const knife = new THREE.Group();
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.004, 0.035), new THREE.MeshStandardMaterial({ color: 0xdde3ea, metalness: 0.9, roughness: 0.18 })); blade.position.x = -0.1; knife.add(blade);
  const hdl = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.09, 4, 8), new THREE.MeshStandardMaterial({ color: 0x6b4426, roughness: 0.6 })); hdl.rotation.z = Math.PI / 2; hdl.position.x = 0.06; knife.add(hdl);
  const kx2d = o.rect.w - o.pad - o.cs * 1.25, ky2d = o.pad * 0.36;
  const knifeHome = V(BOARD.x - bwW / 2 + kx2d * m2w, BOARD.top + 0.012, BOARD.z - bhW / 2 + ky2d * m2w);
  knife.position.copy(knifeHome); knife.traverse(m => (m.castShadow = true)); group.add(knife);
  // the veg
  const cellW = o.cs * m2w;
  const spr = o.pieces.map((p, k) => {
    const mat = new THREE.SpriteMaterial({ map: null, transparent: true, depthWrite: true, alphaTest: 0.08 });
    const s = new THREE.Sprite(mat);
    const home = V(BOARD.x - bwW / 2 + (o.pad + (p.x + 0.5) * o.cs) * m2w, BOARD.top + 0.002, BOARD.z - bhW / 2 + (o.pad + (p.y + 0.5) * o.cs) * m2w);
    const size = (128 / (128 * 0.33)) * (o.cs * 0.4) * m2w; // same size as the 2D piece
    s.scale.setScalar(size); s.center.set(0.5, 0.16); s.position.copy(home);
    group.add(s);
    return { s, p, home, size, mood: '', seed: Math.random() * 10, k, visible: true, fly: null };
  });
  const setMood = (v, mood) => { if (v.mood !== mood) { v.mood = mood; v.s.material.map = pieceTex(v.p.t, v.p.s, mood); v.s.material.needsUpdate = true; } };
  spr.forEach(v => setMood(v, 'scared'));
  const st = { name, o, group, spr, setMood, knife, knifeHome, t: 0, dur: 14, yaw: 0, pitch: 0, done: false, fired: new Set(), chefPose: {}, chefPos: V(0, 0, -0.95), chefHead: 0, skipped: false, cellW, bwW, bhW };
  return st;
}

// top-down pose that lines the board up with the 2D board on screen
function topPose(st) {
  const o = st.o, Wp = innerWidth, Hp = innerHeight, fov = 24, f = (fov * Math.PI) / 180;
  const s = o.rect.w / st.bwW; // px per metre
  const d = Hp / (2 * Math.tan(f / 2) * s);
  const dxp = o.rect.x + o.rect.w / 2 - Wp / 2, dyp = o.rect.y + o.rect.h / 2 - Hp / 2;
  const look = V(BOARD.x - dxp / s, BOARD.top, BOARD.z - dyp / s);
  return { pos: look.clone().add(V(0, d, 0.0001)), look, fov, up: V(0, 0, -1) };
}

// camera keys: [time, [pos], [look], fov]
function camAt(keysList, t) {
  let a = keysList[0], b = keysList[keysList.length - 1];
  for (let k = 0; k < keysList.length - 1; k++) if (t >= keysList[k][0] && t <= keysList[k + 1][0]) { a = keysList[k]; b = keysList[k + 1]; break; }
  if (t < keysList[0][0]) b = a;
  const q = a === b ? 1 : smooth((t - a[0]) / (b[0] - a[0]));
  // keep about the same width of view on a tall phone screen
  const asp = innerWidth / innerHeight, f = lerp(a[3] || 45, b[3] || 45, q);
  const kk = Math.pow(Math.max(1, 1.05 / asp), 0.8);
  const fov = Math.min(100, (2 * Math.atan(Math.tan((f * Math.PI) / 360) * kk) * 180) / Math.PI);
  return { pos: V(...a[1]).lerp(V(...b[1]), q), look: V(...a[2]).lerp(V(...b[2]), q), fov };
}

function walkTo(path, t) {
  // path: [[t, x, z], ...] returns {x, z, heading, walking}
  if (t <= path[0][0]) return { x: path[0][1], z: path[0][2], walking: 0, heading: null };
  for (let k = 0; k < path.length - 1; k++) {
    const [t0, x0, z0] = path[k], [t1, x1, z1] = path[k + 1];
    if (t >= t0 && t <= t1) {
      const q = (t - t0) / (t1 - t0), e = q;
      const moving = Math.hypot(x1 - x0, z1 - z0) > 0.01;
      return { x: lerp(x0, x1, e), z: lerp(z0, z1, e), walking: moving ? 1 : 0, heading: moving ? Math.atan2(x1 - x0, z1 - z0) : null };
    }
  }
  const l = path[path.length - 1]; return { x: l[1], z: l[2], walking: 0, heading: null };
}

// ---------- the scenes ----------
const COUNTER_Z = -0.98, DOOR = -2.75, NOREN = 2.75;
function fly(st, list, t0, gap, crateWorld) {
  list.forEach((v, j) => { v.fly = { t0: t0 + j * gap, from: crateWorld.clone().add(V((Math.random() - 0.5) * 0.15, 0.05, (Math.random() - 0.5) * 0.1)) }; v.s.visible = false; });
}
function tickFly(st, v, t) {
  if (!v.fly) return;
  const q = (t - v.fly.t0) / 0.5;
  if (q < 0) { v.s.visible = false; return; }
  v.s.visible = true;
  if (q >= 1) { v.s.position.copy(v.home); v.fly = null; v.land = t; if (Math.random() < 0.3) sfx('land'); return; }
  v.s.position.lerpVectors(v.fly.from, v.home, q); v.s.position.y += Math.sin(q * Math.PI) * 0.28;
}
function crateTo(st, pos, tilt) { K.crate.visible = true; K.crate.position.copy(pos); K.crate.rotation.set(tilt, 0, 0); }
function fillCrate(n) {
  K.crate.inside.clear();
  for (let k = 0; k < n; k++) {
    const t = (Math.random() * 7) | 0;
    const tx = pieceTex(t, 0, 'scared');
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, alphaTest: 0.08 }));
    s.scale.setScalar(0.13); s.center.set(0.5, 0.2); s.position.set(-0.17 + (k % 4) * 0.11, 0.06 + ((k / 4) | 0) * 0.03, -0.08 + ((k / 4) | 0) * 0.1);
    K.crate.inside.add(s);
  }
}

const SCENES = {
  intro: {
    dur: 15, night: false, topFrom: 12.4,
    cam: [[0, [0.4, 1.7, 3.3], [-0.9, 1.05, -0.8], 48], [3.2, [0.5, 1.5, 2.0], [-0.3, 1.0, -0.6], 46], [4.4, [0.25, 1.32, 1.05], [0, 0.95, -0.25], 44], [6.2, [-0.45, 1.2, 0.75], [0.1, 0.98, -0.3], 44], [8.6, [-0.35, 1.25, 0.85], [0.05, 1.05, -0.5], 44], [9.6, [0.9, 1.55, 2.2], [1.5, 1.1, -0.9], 48], [12.2, [0.6, 1.6, 1.6], [0, 0.93, -0.2], 44]],
    start(st) { st.spr.forEach(v => (v.s.visible = false)); fillCrate(8); },
    update(st, t, dt) {
      const c = K.chef, path = [[0.5, DOOR, -1.7], [1.4, DOOR, COUNTER_Z], [3.2, -0.15, COUNTER_Z], [8.9, -0.15, COUNTER_Z], [9.6, 0.2, COUNTER_Z], [11.2, NOREN, COUNTER_Z], [11.8, NOREN, -1.8]];
      const w = walkTo(path, t);
      const door = seg(t, 0, 0.7) - seg(t, 2.8, 3.6);
      const pose = { walk: w.walking, phase: t * 9, look: [0, 0] };
      if (t < 3.6) { pose.armL = pose.armR = [-1.25, 0.15]; const cw = new THREE.Vector3(0, 0.32, 0.42); c.torso.localToWorld(cw); crateTo(st, cw, 0); }
      else if (t < 5.4) { const tilt = seg(t, 3.6, 4.0) * 0.9 - seg(t, 5.0, 5.4) * 0.9; pose.armL = pose.armR = [-1.4 - tilt * 0.3, 0.15]; crateTo(st, V(-0.15, 1.12 - tilt * 0.05, -0.52), tilt); }
      else { pose.armL = pose.armR = [0, 0]; crateTo(st, V(-1.25, 0.92, -0.35), 0); K.crate.inside.visible = false; }
      if (t > 3.7 && !st.fired.has('fly')) { st.fired.add('fly'); fly(st, st.spr, 3.75, 1.3 / Math.max(1, st.spr.length), V(-0.15, 1.15, -0.45)); }
      // sharpening the knife
      if (t > 5.8 && t < 9.2) {
        pose.armR = [-1.1, 0.35]; pose.armL = [-1.0, -0.2];
        const stroke = Math.sin((t - 5.8) * 9);
        st.knife.position.set(0.15 + stroke * 0.07, 1.25, -0.55); st.knife.rotation.set(0, 0.3, 0.6);
        if (Math.floor((t - 5.8) * 9 / Math.PI) !== st.lastStroke) { st.lastStroke = Math.floor((t - 5.8) * 9 / Math.PI); sfx('shing'); }
        pose.eyes = 'happy';
      } else if (t >= 9.2) { st.knife.position.copy(st.knifeHome); st.knife.rotation.set(0, 0, 0); }
      if (t > 6.0 && !st.fired.has('panic')) { st.fired.add('panic'); st.spr.forEach(v => st.setMood(v, 'shock')); st.spr.filter((_, k) => k % 9 === 0).forEach(v => bubble('!', v.home.clone().add(V(0, 0.08, 0)), 1.6, 0.09)); sfx('eep'); }
      if (t > 8.5 && !st.fired.has('ding')) { st.fired.add('ding'); sfx('ding'); bubble('bell', V(NOREN - 0.4, 2.3, -1.2), 1.4, 0.38); }
      if (t > 8.7 && t < 9.6) { pose.look = [0.9, -0.1]; if (!st.fired.has('ex')) { st.fired.add('ex'); bubble('!', V(-0.15, 2.0, COUNTER_Z), 1.0, 0.3); } }
      if (t > 11.6 && !st.fired.has('relief')) { st.fired.add('relief'); st.spr.forEach(v => st.setMood(v, 'scared')); }
      place(c, w, pose, t);
      K.door.rotation.y = -door * 1.9;
      K.coldLight.intensity = door * 3; mist(dt, door > 0.3);
    },
  },
  restock: {
    dur: 16, night: false, topFrom: 13.4,
    cam: [[0, [0.9, 1.65, 3.0], [0.6, 1.05, -0.8], 48], [2.4, [0.45, 1.55, 1.0], [0, 1.3, -0.9], 40], [4.4, [0.2, 1.7, 2.6], [-1.6, 1.0, -0.9], 50], [6.8, [-0.6, 1.45, 1.5], [-2.2, 1.1, -1.1], 46], [7.5, [0.35, 1.25, 0.85], [0, 0.95, -0.25], 42], [9.0, [0.3, 1.6, 2.4], [-1.0, 1.0, -0.6], 48], [11.2, [0.4, 1.35, 1.2], [0, 0.95, -0.3], 44], [13.2, [0.5, 1.5, 1.4], [0, 0.93, -0.2], 44]],
    start(st) {
      // some veg have gone: the board looks emptier than it should
      st.spr.forEach(v => { v.missing = Math.random() < 0.5; v.s.visible = !v.missing; });
      fillCrate(8);
    },
    update(st, t, dt) {
      const c = K.chef;
      const path = [[0, NOREN, -1.8], [0.6, NOREN, COUNTER_Z], [2.3, 0.15, COUNTER_Z], [4.5, 0.15, COUNTER_Z], [6.3, DOOR, COUNTER_Z], [6.9, DOOR, -1.75], [8.2, DOOR, -1.75], [8.8, DOOR, COUNTER_Z], [10.4, -0.15, COUNTER_Z], [12.0, -0.15, COUNTER_Z], [13.4, NOREN, COUNTER_Z], [14.0, NOREN, -1.8]];
      const w = walkTo(path, t);
      const pose = { walk: w.walking, phase: t * 9, look: [0, 0] };
      if (t > 2.4 && t < 4.4) {
        pose.look = [Math.sin(t * 2) * 0.25, 0.35, Math.sin(t * 1.3) * 0.2];
        pose.armR = [-2.6, 0.5 + Math.sin(t * 14) * 0.1]; // scratches head
        if (!st.fired.has('q')) { st.fired.add('q'); bubble('?', V(0.25, 2.05, COUNTER_Z), 1.8, 0.32); }
      }
      const door = seg(t, 5.9, 6.5) - seg(t, 6.9, 7.3) + seg(t, 7.9, 8.3) - seg(t, 8.9, 9.4);
      const carrying = t > 8.0 && t < 10.5;
      if (carrying) { pose.armL = pose.armR = [-1.25, 0.15]; const cw = new THREE.Vector3(0, 0.32, 0.42); c.torso.localToWorld(cw); crateTo(st, cw, 0); K.crate.inside.visible = true; }
      else if (t >= 10.5 && t < 12.0) { const tilt = seg(t, 10.5, 10.9) * 0.9 - seg(t, 11.6, 12.0) * 0.9; pose.armL = pose.armR = [-1.4 - tilt * 0.3, 0.15]; crateTo(st, V(-0.15, 1.12, -0.52), tilt); }
      else if (t >= 12) { crateTo(st, V(-1.25, 0.92, -0.35), 0); K.crate.inside.visible = false; }
      else K.crate.visible = false;
      // frost on the crate: veg from the cool room
      if (t > 7 && t < 8.2 && !st.fired.has('peek')) { st.fired.add('peek'); st.spr.filter(v => !v.missing).forEach(v => st.setMood(v, 'shock')); }
      if (t > 10.6 && !st.fired.has('fly')) { st.fired.add('fly'); const gone = st.spr.filter(v => v.missing); fly(st, gone, 10.65, 1.1 / Math.max(1, gone.length), V(-0.15, 1.15, -0.45)); }
      if (t > 12.2 && !st.fired.has('calm')) { st.fired.add('calm'); st.spr.forEach(v => st.setMood(v, 'scared')); sfx('ding'); }
      if (t > 6.0 && !st.fired.has('door')) { st.fired.add('door'); sfx('door'); sfx('cold'); }
      if (t > 7.9 && !st.fired.has('door2')) { st.fired.add('door2'); sfx('door'); }
      place(c, w, pose, t);
      K.door.rotation.y = -door * 1.9; K.coldLight.intensity = door * 3; mist(dt, door > 0.3);
    },
  },
  sleep: {
    dur: 13, night: true, topFrom: 10.4,
    cam: [[0, [-1.6, 1.7, 2.4], [0.6, 1.0, -0.6], 46], [3.6, [1.8, 1.6, 1.9], [0.4, 1.0, -0.6], 46], [5.2, [0.35, 1.22, 0.75], [0.15, 0.97, -0.3], 42], [8.0, [0.1, 1.3, 0.9], [0, 0.95, -0.3], 42], [10.2, [0.4, 1.5, 1.3], [0, 0.93, -0.2], 44]],
    start(st) { K.crate.visible = false; st.brave = st.spr.slice().sort((a, b) => b.p.x - a.p.x || a.p.y - b.p.y)[3] || st.spr[0]; },
    update(st, t, dt) {
      const c = K.chef;
      c.root.position.set(1.2, 0.08, -0.98); c.root.rotation.y = -0.55;
      const snort = t > 6.0 && t < 6.6;
      const pose = { sit: 1, lean: snort ? 0.35 : 0.6, armL: [-1.25, -0.4], armR: [-1.25, -0.4], look: [-0.35, snort ? -0.35 : -0.15, snort ? 0.1 : 0.5], eyes: 'shut', mouth: snort ? 'smile' : 'o', sleep: true };
      poseChef(c, pose, t);
      if (Math.floor(t / 2.4) !== st.lastZ && t < 9.5) { st.lastZ = Math.floor(t / 2.4); bubble('Zzz', V(1.05, 1.35, -0.6), 2.0, 0.26); sfx('snore'); }
      K.mHand.rotation.z = -t * 6; K.hHand.rotation.z = -t * 0.5;
      // one brave veg tries to sneak off
      const b = st.brave;
      if (b) {
        let off = 0;
        if (t > 4.0 && t < 6.2) off = Math.floor((t - 4.0) / 0.55) * 0.035 + Math.max(0, Math.sin(((t - 4.0) / 0.55) * Math.PI)) * 0.0;
        if (t >= 6.2 && t < 6.9) off = lerp(0.14, 0, seg(t, 6.3, 6.8));
        b.s.position.copy(b.home); b.s.position.x += off;
        if (t > 4.0 && t < 6.2) b.s.position.y += Math.abs(Math.sin(((t - 4.0) / 0.55) * Math.PI)) * 0.03;
        st.setMood(b, t > 4 && t < 6 ? 'hope' : t >= 6 && t < 7.5 ? 'shock' : 'scared');
      }
      if (t > 6.0 && !st.fired.has('snort')) { st.fired.add('snort'); sfx('snort'); st.spr.forEach(v => v !== b && st.setMood(v, 'shock')); if (b) bubble('!', b.home.clone().add(V(0.14, 0.1, 0)), 1.2, 0.1); }
      if (t > 8.2 && !st.fired.has('calm')) { st.fired.add('calm'); st.spr.forEach(v => st.setMood(v, 'scared')); }
    },
  },
  ending: {
    dur: 9.5, night: false, topFrom: 99,
    cam: [[0, [0.8, 1.6, 2.6], [0.2, 1.1, -0.8], 48], [2.6, [0.35, 1.5, 1.0], [0, 1.3, -0.9], 40], [5.0, [0.2, 1.4, 1.3], [0, 1.25, -0.9], 42], [7.0, [0.6, 2.6, 2.6], [0, 0.9, -0.4], 52]],
    start(st) { st.spr.forEach(v => (v.s.visible = false)); K.crate.visible = false; },
    update(st, t) {
      const c = K.chef;
      const w = walkTo([[0, NOREN, -1.8], [0.6, NOREN, COUNTER_Z], [2.4, 0, COUNTER_Z]], t);
      const pose = { walk: w.walking, phase: t * 9, look: [0, 0] };
      if (t > 2.6 && t < 5) { pose.look = [Math.sin((t - 2.6) * 2.4) * 0.7, 0.3]; if (!st.fired.has('q')) { st.fired.add('q'); bubble('?', V(0.1, 2.05, COUNTER_Z), 2.0, 0.32); } }
      if (t > 5 && t < 7) { const k = seg(t, 5, 5.4) - seg(t, 6.6, 7); pose.armL = pose.armR = [-0.3 * k, 1.3 * k]; pose.eyes = 'happy'; if (!st.fired.has('dots')) { st.fired.add('dots'); bubble('♪', V(0.1, 2.05, COUNTER_Z), 1.8, 0.3); } }
      place(c, w, pose, t);
    },
  },
};
function place(c, w, pose, t) {
  c.root.position.set(w.x, 0, w.z);
  if (w.heading != null) { const target = w.heading; let d = target - c.root.rotation.y; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; c.root.rotation.y += d * 0.2; }
  else { let d = 0 - c.root.rotation.y; c.root.rotation.y += d * 0.08; }
  poseChef(c, pose, t);
  if (w.walking && Math.floor(t * 9 / Math.PI) !== c.lastStep) { c.lastStep = Math.floor(t * 9 / Math.PI); sfx('step'); }
}

function setNight(on) {
  K.win.material.map = on ? K.winNight : K.winDay; K.win.material.needsUpdate = true;
  K.hemi.intensity = on ? 0.28 : 0.9; K.hemi.color.set(on ? 0x8fa0ff : 0xfff2dc);
  K.sun.intensity = on ? 0.35 : 1.8; K.sun.color.set(on ? 0x9fb0ff : 0xfff0d8);
  K.lamp.intensity = on ? 2.2 : 1.2; K.nightLamp.intensity = on ? 1.6 : 0;
  scene.background.set(on ? 0x141838 : 0x2b2f55); scene.fog.color.copy(scene.background);
  K.coldLight.intensity = 0;
}

function resize() {
  if (!R) return;
  R.setSize(innerWidth, innerHeight, false);
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
}
addEventListener('resize', resize);

let raf = 0, lastT = 0;
const Scenes = {
  active: false,
  play(name, o) {
    const def = SCENES[name];
    if (!def) return Promise.resolve();
    if (!built) build();
    resize();
    return new Promise(res => {
      if (P) cleanup();
      P = setupPlay(name, o);
      P.def = def; P.dur = def.dur; P.res = res;
      setNight(def.night);
      K.chef.root.position.set(def === SCENES.sleep ? 1.2 : NOREN, 0, -1.8); K.chef.root.rotation.set(0, 0, 0);
      K.crate.visible = false; K.crate.inside.visible = true;
      K.door.rotation.y = 0;
      def.start(P);
      Scenes.active = true;
      canvas.classList.add('cut', 'on'); canvas.offsetWidth; canvas.classList.remove('cut');
      lastT = performance.now();
      cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    });
  },
  skip() { if (P && !P.skipped) { P.skipped = true; P.t = Math.max(P.t, Math.min(P.def.topFrom, P.dur) - (P.def.topFrom < P.dur ? 0.9 : 0)); P.def.update(P, P.t, 0); finishFly(P); } },
  fadeOut() { canvas.classList.remove('on'); const st = P; if (st) { const keep = () => { if (P === st && !Scenes.active) { R.render(scene, cam); raf = requestAnimationFrame(keep); } }; cancelAnimationFrame(raf); raf = requestAnimationFrame(keep); setTimeout(() => { if (P === st && !Scenes.active) { cancelAnimationFrame(raf); cleanup(); } }, 650); } },
  _check() { if (!P) return null; const tp = topPose(P); const c = cam.clone(); c.position.copy(tp.pos); c.up.copy(tp.up); c.fov = tp.fov; c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); c.lookAt(tp.look); c.updateMatrixWorld();
    const pr = (x, z) => { const v = V(x, BOARD.top, z).project(c); return [Math.round((v.x + 1) / 2 * innerWidth), Math.round((1 - v.y) / 2 * innerHeight)]; };
    return { tl: pr(BOARD.x - P.bwW / 2, BOARD.z - P.bhW / 2), br: pr(BOARD.x + P.bwW / 2, BOARD.z + P.bhW / 2), rect: P.o.rect }; },
};
function finishFly(st) { st.spr.forEach(v => { if (v.fly) { v.fly = null; v.s.visible = true; v.s.position.copy(v.home); } if (v.missing === true && st.name === 'restock') { v.s.visible = true; v.s.position.copy(v.home); } if (st.name === 'intro') { v.s.visible = true; v.s.position.copy(v.home); } }); }
function cleanup() { if (!P) return; scene.remove(P.group); P.group.traverse(o => { if (o.material && o.material.map && !texCache.has('x')) { /* piece textures are cached */ } }); K.bubbles.forEach(b => scene.remove(b.s)); K.bubbles.length = 0; P = null; }

function loop(now) {
  if (!P) return;
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  const st = P;
  st.t += dt;
  const t = st.t;
  // user camera turn
  if (keys.has('j')) st.yaw += dt * 1.3; if (keys.has('l')) st.yaw -= dt * 1.3;
  if (keys.has('i')) st.pitch = clamp(st.pitch + dt * 0.8, -0.5, 0.6); if (keys.has('k')) st.pitch = clamp(st.pitch - dt * 0.8, -0.5, 0.6);
  st.def.update(st, Math.min(t, st.dur), dt);
  st.spr.forEach(v => {
    tickFly(st, v, t);
    if (!v.fly && v.s.visible && !(st.name === 'sleep' && v === st.brave)) {
      const sh = reduced ? 0 : (v.mood === 'shock' ? 0.004 : 0.0012);
      v.s.position.x = v.home.x + Math.sin(t * 55 + v.seed) * sh; v.s.position.z = v.home.z + Math.cos(t * 49 + v.seed) * sh;
      const land = v.land ? Math.max(0, 1 - (t - v.land) * 4) : 0;
      v.s.scale.set(v.size * (1 + land * 0.15), v.size * (1 - land * 0.18), 1);
    }
    // blinks
    if (v.mood === 'scared' && !reduced && Math.sin(t * 1.7 + v.seed * 3) > 0.995) { /* a blink is too quick to notice in 3D */ }
  });
  tickBubbles(dt);
  // noren sway
  K.noren.forEach((g, k) => { const near = Math.max(0, 1 - Math.abs(K.chef.root.position.x - NOREN) / 0.6) * (K.chef.root.position.z < -1.2 ? 1 : 0.3); g.rotation.x = Math.sin(t * 2 + k) * 0.04 + near * 0.5 * Math.sin(t * 6 + k); });
  // camera
  let c = camAt(st.def.cam, t);
  // I J K L / drag turn the camera around what it's looking at
  if (st.yaw || st.pitch) {
    const off = c.pos.clone().sub(c.look);
    const sph = new THREE.Spherical().setFromVector3(off);
    sph.theta += st.yaw; sph.phi = clamp(sph.phi - st.pitch, 0.15, 1.5);
    c.pos = c.look.clone().add(new THREE.Vector3().setFromSpherical(sph));
  }
  let up = V(0, 1, 0);
  const tf = st.def.topFrom;
  if (t > tf) {
    const top = topPose(st), q = smooth((t - tf) / (st.dur - tf));
    const qq = q * q * (3 - 2 * q);
    c.pos.lerp(top.pos, qq); c.look.lerp(top.look, qq); c.fov = lerp(c.fov, top.fov, qq);
    up.lerp(top.up, smooth((t - tf - (st.dur - tf) * 0.35) / ((st.dur - tf) * 0.6))).normalize();
    st.spr.forEach(v => { v.s.center.y = lerp(0.16, 0.5, smooth((t - tf) / (st.dur - tf))); });
    st.yaw *= 0.92; st.pitch *= 0.92;
  }
  cam.position.copy(c.pos); cam.up.copy(up); cam.fov = c.fov; cam.updateProjectionMatrix(); cam.lookAt(c.look);
  R.render(scene, cam);
  if (t >= st.dur) {
    st.spr.forEach(v => { v.s.center.y = 0.5; });
    R.render(scene, cam);
    Scenes.active = false;
    const res = st.res;
    // keep showing the last frame while it fades into the 2D board
    let tail = 0;
    const hold = () => { if (P !== st) return; R.render(scene, cam); if ((tail += 1) < 45 && canvas.classList.contains('on')) raf = requestAnimationFrame(hold); else if (!canvas.classList.contains('on')) setTimeout(() => { if (P === st) cleanup(); }, 600); };
    res(); raf = requestAnimationFrame(hold);
    return;
  }
  raf = requestAnimationFrame(loop);
}

window.Scenes = Scenes;
