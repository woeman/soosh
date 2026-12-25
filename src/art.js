/* ===== Art: every picture is drawn in code (veg, faces, board, counter, knife, frost) ===== */
const Art = (() => {
  const TAU = Math.PI * 2;
  const INK = '#3b2418';

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function grad(ctx, r, c1, c2, ox = -0.3, oy = -0.4) {
    const g = ctx.createRadialGradient(ox * r, oy * r, r * 0.1, 0, 0, r * 1.25);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    return g;
  }
  function outline(ctx, r, col) { ctx.lineWidth = Math.max(1, r * 0.075); ctx.strokeStyle = col; ctx.lineJoin = 'round'; ctx.stroke(); }
  function shine(ctx, x, y, w, h, a = 0.55, rot = -0.5) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.beginPath(); ctx.ellipse(0, 0, w, h, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function leaf(ctx, x, y, len, wid, ang, c1, c2) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(wid, -len * 0.5, 0, -len);
    ctx.quadraticCurveTo(-wid, -len * 0.5, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, -len); g.addColorStop(0, c2); g.addColorStop(1, c1);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(1, len * 0.08); ctx.strokeStyle = '#2f5a22'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -len * 0.1); ctx.lineTo(0, -len * 0.8); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = Math.max(0.6, len * 0.04); ctx.stroke();
    ctx.restore();
  }

  // ---------- bodies (centred on 0,0, radius r) ----------
  const BODY = [
    // 0 cucumber
    (ctx, r) => {
      ctx.save(); ctx.rotate(0.12);
      rr(ctx, -0.56 * r, -0.95 * r, 1.12 * r, 1.9 * r, 0.56 * r);
      ctx.fillStyle = grad(ctx, r, '#8fd36a', '#2f7a33'); ctx.fill();
      ctx.save(); ctx.clip();
      ctx.strokeStyle = 'rgba(214,255,180,0.35)'; ctx.lineWidth = r * 0.09;
      [-0.3, 0, 0.3].forEach(x => { ctx.beginPath(); ctx.moveTo(x * r, -0.9 * r); ctx.quadraticCurveTo(x * r * 1.2, 0, x * r, 0.9 * r); ctx.stroke(); });
      ctx.fillStyle = 'rgba(255,255,220,0.5)';
      [[-0.32, -0.6], [0.3, -0.25], [-0.22, 0.35], [0.33, 0.6], [0.05, 0.75], [-0.38, 0.05]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x * r, y * r, r * 0.045, 0, TAU); ctx.fill(); });
      ctx.restore();
      rr(ctx, -0.56 * r, -0.95 * r, 1.12 * r, 1.9 * r, 0.56 * r); outline(ctx, r, '#1f4d22');
      ctx.fillStyle = '#7a6a2a'; ctx.beginPath(); ctx.ellipse(0, -0.98 * r, r * 0.12, r * 0.08, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffd84a'; ctx.beginPath(); ctx.arc(0.02 * r, 0.98 * r, r * 0.08, 0, TAU); ctx.fill();
      shine(ctx, -0.28 * r, -0.5 * r, r * 0.1, r * 0.3, 0.5, 0.05);
      ctx.restore();
    },
    // 1 carrot
    (ctx, r) => {
      leaf(ctx, -0.12 * r, -0.55 * r, r * 0.55, r * 0.2, -0.45, '#9be36b', '#3f8f2f');
      leaf(ctx, 0.14 * r, -0.55 * r, r * 0.55, r * 0.2, 0.45, '#9be36b', '#3f8f2f');
      leaf(ctx, 0, -0.58 * r, r * 0.68, r * 0.22, 0, '#b4f080', '#47a334');
      const path = () => {
        ctx.beginPath();
        ctx.moveTo(-0.72 * r, -0.4 * r);
        ctx.quadraticCurveTo(-0.72 * r, -0.66 * r, -0.3 * r, -0.66 * r);
        ctx.lineTo(0.3 * r, -0.66 * r);
        ctx.quadraticCurveTo(0.72 * r, -0.66 * r, 0.72 * r, -0.4 * r);
        ctx.quadraticCurveTo(0.6 * r, 0.3 * r, 0.12 * r, 0.92 * r);
        ctx.quadraticCurveTo(0, 1.02 * r, -0.12 * r, 0.92 * r);
        ctx.quadraticCurveTo(-0.6 * r, 0.3 * r, -0.72 * r, -0.4 * r);
        ctx.closePath();
      };
      path(); ctx.fillStyle = grad(ctx, r, '#ffc06a', '#e85d17'); ctx.fill();
      ctx.save(); path(); ctx.clip();
      ctx.strokeStyle = 'rgba(160,60,10,0.45)'; ctx.lineWidth = r * 0.055; ctx.lineCap = 'round';
      [[-0.55, 0.05, 0.25], [0.3, 0.25, 0.22], [-0.3, 0.55, 0.2], [0.45, -0.25, 0.18]].forEach(([x, y, w]) => { ctx.beginPath(); ctx.moveTo(x * r, y * r); ctx.quadraticCurveTo((x + w / 2) * r, (y + 0.05) * r, (x + w) * r, y * r); ctx.stroke(); });
      ctx.restore();
      path(); outline(ctx, r, '#9a3a0c');
      shine(ctx, -0.4 * r, -0.35 * r, r * 0.12, r * 0.26, 0.5, 0.4);
    },
    // 2 avocado half
    (ctx, r) => {
      const shape = (s) => {
        ctx.beginPath();
        ctx.moveTo(0, -0.95 * r * s);
        ctx.bezierCurveTo(0.42 * r * s, -0.95 * r * s, 0.5 * r * s, -0.45 * r * s, 0.62 * r * s, -0.05 * r * s);
        ctx.bezierCurveTo(0.95 * r * s, 0.5 * r * s, 0.62 * r * s, 0.98 * r * s, 0, 0.98 * r * s);
        ctx.bezierCurveTo(-0.62 * r * s, 0.98 * r * s, -0.95 * r * s, 0.5 * r * s, -0.62 * r * s, -0.05 * r * s);
        ctx.bezierCurveTo(-0.5 * r * s, -0.45 * r * s, -0.42 * r * s, -0.95 * r * s, 0, -0.95 * r * s);
        ctx.closePath();
      };
      shape(1); ctx.fillStyle = '#3f6a22'; ctx.fill(); outline(ctx, r, '#22401a');
      ctx.save(); ctx.translate(0, 0.04 * r); shape(0.86);
      const g = ctx.createRadialGradient(0, 0.2 * r, r * 0.1, 0, 0.1 * r, r);
      g.addColorStop(0, '#fbf7b4'); g.addColorStop(0.7, '#d8eb7c'); g.addColorStop(1, '#93c34a');
      ctx.fillStyle = g; ctx.fill(); ctx.restore();
      // pit
      const pg = ctx.createRadialGradient(-0.1 * r, 0.32 * r, r * 0.03, 0, 0.42 * r, r * 0.36);
      pg.addColorStop(0, '#c98b55'); pg.addColorStop(1, '#7b4524');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0.44 * r, r * 0.32, 0, TAU); ctx.fill();
      ctx.lineWidth = r * 0.05; ctx.strokeStyle = '#5a311a'; ctx.stroke();
      shine(ctx, -0.1 * r, 0.33 * r, r * 0.07, r * 0.11, 0.55, -0.6);
      shine(ctx, -0.38 * r, -0.4 * r, r * 0.08, r * 0.2, 0.45, 0.4);
    },
    // 3 radish
    (ctx, r) => {
      leaf(ctx, -0.12 * r, -0.5 * r, r * 0.6, r * 0.26, -0.35, '#a9e67a', '#3f8a2c');
      leaf(ctx, 0.12 * r, -0.5 * r, r * 0.6, r * 0.26, 0.35, '#a9e67a', '#3f8a2c');
      ctx.beginPath(); ctx.moveTo(0, 0.85 * r); ctx.quadraticCurveTo(0.05 * r, 1.05 * r, 0.16 * r, 1.08 * r);
      ctx.lineWidth = r * 0.07; ctx.strokeStyle = '#f2d3c6'; ctx.lineCap = 'round'; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, 0.12 * r, 0.8 * r, 0.76 * r, 0, 0, TAU);
      const g = ctx.createRadialGradient(-0.3 * r, -0.2 * r, r * 0.1, 0, 0.1 * r, r * 0.95);
      g.addColorStop(0, '#ff9ab0'); g.addColorStop(0.55, '#f2476c'); g.addColorStop(1, '#b51f48');
      ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.clip();
      ctx.fillStyle = 'rgba(255,250,245,0.9)'; ctx.beginPath(); ctx.ellipse(0, 0.95 * r, 0.42 * r, 0.25 * r, 0, 0, TAU); ctx.fill();
      ctx.restore();
      ctx.beginPath(); ctx.ellipse(0, 0.12 * r, 0.8 * r, 0.76 * r, 0, 0, TAU); outline(ctx, r, '#8c1838');
      shine(ctx, -0.38 * r, -0.22 * r, r * 0.12, r * 0.22, 0.55, 0.6);
    },
    // 4 shiitake
    (ctx, r) => {
      // stem
      rr(ctx, -0.5 * r, -0.15 * r, 1.0 * r, 1.08 * r, 0.36 * r);
      const sg = ctx.createLinearGradient(-0.4 * r, 0, 0.4 * r, 0); sg.addColorStop(0, '#fff7e6'); sg.addColorStop(1, '#e8d2ad');
      ctx.fillStyle = sg; ctx.fill(); outline(ctx, r, '#8e6a44');
      // cap
      const cap = () => {
        ctx.beginPath();
        ctx.moveTo(-0.98 * r, -0.12 * r);
        ctx.bezierCurveTo(-0.98 * r, -1.0 * r, 0.98 * r, -1.0 * r, 0.98 * r, -0.12 * r);
        ctx.quadraticCurveTo(0.98 * r, 0.05 * r, 0.7 * r, 0.04 * r);
        ctx.quadraticCurveTo(0, -0.05 * r, -0.7 * r, 0.04 * r);
        ctx.quadraticCurveTo(-0.98 * r, 0.05 * r, -0.98 * r, -0.12 * r);
        ctx.closePath();
      };
      cap();
      const g = ctx.createRadialGradient(-0.25 * r, -0.65 * r, r * 0.05, 0, -0.3 * r, r * 1.1);
      g.addColorStop(0, '#c98d5a'); g.addColorStop(0.6, '#8f5530'); g.addColorStop(1, '#5e341d');
      ctx.fillStyle = g; ctx.fill();
      ctx.save(); cap(); ctx.clip();
      ctx.fillStyle = 'rgba(255,236,205,0.55)';
      [[-0.5, -0.5, 0.09], [0.15, -0.68, 0.07], [0.5, -0.35, 0.08], [-0.15, -0.35, 0.05], [0.72, -0.15, 0.05], [-0.75, -0.2, 0.05]].forEach(([x, y, s]) => { ctx.beginPath(); ctx.ellipse(x * r, y * r, s * r * 1.5, s * r, x, 0, TAU); ctx.fill(); });
      ctx.restore();
      cap(); outline(ctx, r, '#3d2112');
      shine(ctx, -0.45 * r, -0.62 * r, r * 0.18, r * 0.08, 0.35, -0.35);
    },
    // 5 lemon
    (ctx, r) => {
      ctx.save(); ctx.rotate(-0.35);
      const body = () => {
        ctx.beginPath();
        ctx.moveTo(-0.98 * r, 0);
        ctx.quadraticCurveTo(-0.85 * r, -0.12 * r, -0.72 * r, -0.28 * r);
        ctx.bezierCurveTo(-0.5 * r, -0.85 * r, 0.5 * r, -0.85 * r, 0.72 * r, -0.28 * r);
        ctx.quadraticCurveTo(0.85 * r, -0.12 * r, 0.98 * r, 0);
        ctx.quadraticCurveTo(0.85 * r, 0.12 * r, 0.72 * r, 0.28 * r);
        ctx.bezierCurveTo(0.5 * r, 0.85 * r, -0.5 * r, 0.85 * r, -0.72 * r, 0.28 * r);
        ctx.quadraticCurveTo(-0.85 * r, 0.12 * r, -0.98 * r, 0);
        ctx.closePath();
      };
      body(); ctx.fillStyle = grad(ctx, r, '#fffbb0', '#f0b800'); ctx.fill();
      ctx.save(); body(); ctx.clip();
      ctx.fillStyle = 'rgba(200,140,0,0.22)';
      for (let k = 0; k < 14; k++) { const a = k * 2.4, d = 0.2 + (k % 5) * 0.12; ctx.beginPath(); ctx.arc(Math.cos(a) * d * r, Math.sin(a) * d * 0.6 * r, r * 0.03, 0, TAU); ctx.fill(); }
      ctx.restore();
      body(); outline(ctx, r, '#a77a00');
      ctx.restore();
      leaf(ctx, 0.72 * r, -0.42 * r, r * 0.42, r * 0.16, 0.9, '#a9e67a', '#3f8a2c');
      shine(ctx, -0.35 * r, -0.2 * r, r * 0.22, r * 0.1, 0.55, -0.4);
    },
    // 6 eggplant
    (ctx, r) => {
      const body = () => {
        ctx.beginPath();
        ctx.moveTo(-0.22 * r, -0.62 * r);
        ctx.bezierCurveTo(-0.45 * r, -0.4 * r, -0.85 * r, 0.05 * r, -0.78 * r, 0.5 * r);
        ctx.bezierCurveTo(-0.7 * r, 1.02 * r, 0.7 * r, 1.02 * r, 0.78 * r, 0.5 * r);
        ctx.bezierCurveTo(0.85 * r, 0.05 * r, 0.45 * r, -0.4 * r, 0.22 * r, -0.62 * r);
        ctx.closePath();
      };
      body();
      const g = ctx.createRadialGradient(-0.3 * r, 0.05 * r, r * 0.05, 0, 0.3 * r, r * 1.05);
      g.addColorStop(0, '#b783e6'); g.addColorStop(0.5, '#7a3fb0'); g.addColorStop(1, '#3f1a66');
      ctx.fillStyle = g; ctx.fill(); outline(ctx, r, '#2a0f48');
      shine(ctx, -0.42 * r, 0.15 * r, r * 0.1, r * 0.3, 0.5, 0.3);
      // calyx
      ctx.fillStyle = '#4f9a37'; ctx.strokeStyle = '#2a5a1c'; ctx.lineWidth = r * 0.06; ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(-0.42 * r, -0.42 * r);
      ctx.lineTo(-0.3 * r, -0.62 * r); ctx.lineTo(-0.22 * r, -0.36 * r); ctx.lineTo(-0.08 * r, -0.6 * r);
      ctx.lineTo(0.05 * r, -0.33 * r); ctx.lineTo(0.18 * r, -0.6 * r); ctx.lineTo(0.27 * r, -0.36 * r); ctx.lineTo(0.42 * r, -0.44 * r);
      ctx.quadraticCurveTo(0.3 * r, -0.85 * r, 0, -0.82 * r); ctx.quadraticCurveTo(-0.3 * r, -0.85 * r, -0.42 * r, -0.42 * r);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -0.8 * r); ctx.quadraticCurveTo(0.02 * r, -1.0 * r, 0.14 * r, -1.05 * r);
      ctx.lineWidth = r * 0.12; ctx.lineCap = 'round'; ctx.strokeStyle = '#3e7a2a'; ctx.stroke();
    },
  ];
  // face position (x, y as a share of r) and size for each kind
  const FACE = [
    { x: 0.02, y: 0.05, k: 0.92 },
    { x: 0, y: -0.2, k: 0.92 },
    { x: 0, y: -0.28, k: 0.82 },
    { x: 0, y: 0.15, k: 1.0 },
    { x: 0, y: 0.4, k: 0.86 },
    { x: -0.02, y: 0.02, k: 0.95 },
    { x: 0, y: 0.38, k: 0.95 },
  ];
  const BLUSH = ['rgba(255,140,150,0.55)', 'rgba(255,90,90,0.5)', 'rgba(255,150,140,0.6)', 'rgba(255,230,240,0.55)', 'rgba(255,150,150,0.55)', 'rgba(255,140,90,0.5)', 'rgba(255,140,200,0.5)'];

  // ---------- faces ----------
  // f: { mood, lx, ly, blink, t, tear, sweat, wob }
  function face(ctx, type, r, f) {
    const P = FACE[type] || FACE[0];
    ctx.save();
    ctx.translate(P.x * r, P.y * r);
    const k = P.k * r;
    const ex = 0.25 * k, ey = -0.04 * k;
    const lx = (f.lx || 0) * 0.05 * k, ly = (f.ly || 0) * 0.05 * k;
    const mood = f.mood || 'scared';
    const t = f.t || 0;
    const wob = f.wob || 0;
    // some moods look different on each character: see src/cast/
    if (typeof Cast !== 'undefined' && Cast.face(ctx, type, k, mood, f)) { ctx.restore(); return; }
    // blush
    ctx.fillStyle = BLUSH[type] || BLUSH[0];
    const bl = mood === 'happy' ? 1.25 : 1;
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.ellipse(s * 0.42 * k, 0.16 * k, 0.12 * k * bl, 0.075 * k * bl, 0, 0, TAU); ctx.fill(); });
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = INK; ctx.fillStyle = INK;
    if (mood === 'happy') {
      ctx.lineWidth = 0.075 * k;
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(s * ex, ey + 0.04 * k, 0.11 * k, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); });
      // open smile
      ctx.beginPath(); ctx.moveTo(-0.17 * k, 0.15 * k); ctx.quadraticCurveTo(0, 0.17 * k, 0.17 * k, 0.15 * k);
      ctx.quadraticCurveTo(0.15 * k, 0.43 * k, 0, 0.43 * k); ctx.quadraticCurveTo(-0.15 * k, 0.43 * k, -0.17 * k, 0.15 * k);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff7f8f'; ctx.beginPath(); ctx.ellipse(0, 0.36 * k, 0.09 * k, 0.055 * k, 0, 0, TAU); ctx.fill();
    } else if (mood === 'squeeze') {
      ctx.lineWidth = 0.07 * k;
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(s * (ex + 0.1 * k), ey - 0.08 * k); ctx.lineTo(s * (ex - 0.06 * k), ey); ctx.lineTo(s * (ex + 0.1 * k), ey + 0.08 * k); ctx.stroke(); });
      wavyMouth(ctx, k, 0.22 * k, 0.12, t);
    } else if (mood === 'shock') {
      [-1, 1].forEach(s => {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(s * ex, ey, 0.15 * k, 0.17 * k, 0, 0, TAU); ctx.fill();
        ctx.lineWidth = 0.05 * k; ctx.strokeStyle = INK; ctx.stroke();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(s * ex + lx * 0.6, ey + ly * 0.6, 0.05 * k, 0, TAU); ctx.fill();
        // high brows
        ctx.lineWidth = 0.055 * k; ctx.beginPath(); ctx.moveTo(s * (ex + 0.12 * k), ey - 0.25 * k); ctx.quadraticCurveTo(s * ex, ey - 0.33 * k, s * (ex - 0.1 * k), ey - 0.27 * k); ctx.stroke();
      });
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0.27 * k, 0.07 * k, 0.09 * k, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ff8c9a'; ctx.beginPath(); ctx.ellipse(0, 0.31 * k, 0.04 * k, 0.03 * k, 0, 0, TAU); ctx.fill();
    } else if (mood === 'freeze') {
      // playing dead: huge still eyes, mouth clamped shut
      [-1, 1].forEach(s => {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(s * ex, ey, 0.165 * k, 0.185 * k, 0, 0, TAU); ctx.fill(); ctx.lineWidth = 0.05 * k; ctx.strokeStyle = INK; ctx.stroke();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(s * ex, ey - 0.07 * k, 0.042 * k, 0, TAU); ctx.fill();
      });
      ctx.lineWidth = 0.055 * k; ctx.beginPath(); ctx.moveTo(-0.11 * k, 0.26 * k); ctx.lineTo(0.11 * k, 0.26 * k); ctx.stroke();
      tearDrop(ctx, 0.5 * k, -0.25 * k + ((t * 0.4) % 1) * 0.3 * k, 0.06 * k, 0.9);
    } else if (mood === 'phew') {
      ctx.lineWidth = 0.065 * k;
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(s * ex, ey - 0.03 * k, 0.1 * k, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke(); });
      ctx.beginPath(); ctx.ellipse(0, 0.27 * k, 0.05 * k, 0.045 * k, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 0.045 * k; const p = (t * 1.3) % 1; ctx.globalAlpha *= 1 - p; ctx.beginPath(); ctx.arc((0.2 + p * 0.25) * k, 0.33 * k, (0.05 + p * 0.06) * k, 0, TAU); ctx.stroke();
    } else if (mood === 'cry') {
      // eyes screwed shut, tears pouring
      ctx.fillStyle = 'rgba(130,200,255,0.85)';
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(s * (ex - 0.05 * k), ey + 0.04 * k); ctx.quadraticCurveTo(s * (ex + 0.02 * k), ey + 0.3 * k, s * (ex + 0.02 * k), ey + 0.46 * k); ctx.lineTo(s * (ex + 0.15 * k), ey + 0.44 * k); ctx.quadraticCurveTo(s * (ex + 0.12 * k), ey + 0.2 * k, s * (ex + 0.09 * k), ey + 0.04 * k); ctx.fill(); });
      ctx.fillStyle = '#fff'; [-1, 1].forEach(s => { const y = ((t * 1.6 + (s > 0 ? 0.4 : 0)) % 1); ctx.beginPath(); ctx.arc(s * (ex + 0.06 * k), ey + (0.08 + y * 0.32) * k, 0.022 * k, 0, TAU); ctx.fill(); });
      ctx.lineWidth = 0.065 * k; ctx.strokeStyle = INK;
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(s * ex, ey + 0.05 * k, 0.11 * k, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); ctx.lineWidth = 0.05 * k; ctx.beginPath(); ctx.moveTo(s * (ex + 0.13 * k), ey - 0.16 * k); ctx.lineTo(s * (ex - 0.09 * k), ey - 0.27 * k); ctx.stroke(); ctx.lineWidth = 0.065 * k; });
      ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0.29 * k, 0.1 * k, (0.075 + Math.sin(t * 14) * 0.015) * k, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#ff8c9a'; ctx.beginPath(); ctx.ellipse(0, 0.325 * k, 0.055 * k, 0.03 * k, 0, 0, TAU); ctx.fill();
    } else if (mood === 'chatter' || mood === 'hide') {
      // chatter: teeth going. hide: a sideways glance, hoping not to be noticed
      const hide = mood === 'hide', dir = Math.sin(t * 0.9) > 0 ? 1 : -1;
      [-1, 1].forEach(s => {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(s * ex, ey, 0.145 * k, (hide ? 0.12 : 0.155) * k, 0, 0, TAU); ctx.fill(); ctx.lineWidth = 0.045 * k; ctx.strokeStyle = INK; ctx.stroke();
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(s * ex + (hide ? dir * 0.07 * k : lx * 0.8 + Math.sin(t * 40) * 0.008 * k), ey + (hide ? 0 : ly * 0.8), 0.062 * k, 0, TAU); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * ex + (hide ? dir * 0.05 * k : -0.02 * k), ey - 0.03 * k, 0.02 * k, 0, TAU); ctx.fill();
        ctx.lineWidth = 0.05 * k; ctx.beginPath(); ctx.moveTo(s * (ex + 0.13 * k), ey - 0.2 * k); ctx.lineTo(s * (ex - 0.1 * k), ey - 0.29 * k); ctx.stroke();
      });
      if (hide) { ctx.lineWidth = 0.05 * k; ctx.beginPath(); ctx.moveTo(-0.06 * k, 0.27 * k); ctx.quadraticCurveTo(0, 0.24 * k, 0.07 * k, 0.28 * k); ctx.stroke(); }
      else { const o = (0.02 + Math.abs(Math.sin(t * 26)) * 0.03) * k; ctx.fillStyle = '#fff'; rr(ctx, -0.16 * k, 0.2 * k - o * 0.3, 0.32 * k, 0.1 * k + o, 0.045 * k); ctx.fill(); ctx.lineWidth = 0.04 * k; ctx.stroke(); ctx.lineWidth = 0.025 * k; ctx.beginPath(); for (let j = -1; j <= 1; j++) { ctx.moveTo(j * 0.08 * k, 0.2 * k); ctx.lineTo(j * 0.08 * k, 0.3 * k + o * 0.6); } ctx.moveTo(-0.16 * k, 0.25 * k); ctx.lineTo(0.16 * k, 0.25 * k); ctx.stroke(); }
    } else if (mood === 'sleep') {
      ctx.lineWidth = 0.06 * k;
      [-1, 1].forEach(s => { ctx.beginPath(); ctx.arc(s * ex, ey - 0.02 * k, 0.1 * k, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); });
      ctx.beginPath(); ctx.ellipse(0, 0.25 * k, 0.05 * k, 0.04 * k, 0, 0, TAU); ctx.fill();
    } else {
      // scared / hope: big glossy eyes
      const hope = mood === 'hope';
      const blink = Math.min(1, Math.max(0, f.blink || 0));
      const er = 0.135 * k * (hope ? 1.12 : 1.24);
      [-1, 1].forEach(s => {
        const jx = wob * Math.sin(t * 47 + s) * 0.012 * k, jy = wob * Math.cos(t * 53 + s) * 0.012 * k;
        const cx = s * ex + lx + jx, cy = ey + ly + jy;
        if (blink > 0.85) { ctx.lineWidth = 0.06 * k; ctx.beginPath(); ctx.arc(cx, cy - 0.02 * k, 0.1 * k, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); return; }
        ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 1 - blink);
        ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0, er, er * 1.18, 0, 0, TAU); ctx.fill();
        if (!hope) { // watery bottom
          ctx.fillStyle = 'rgba(140,200,255,0.55)'; ctx.beginPath(); ctx.ellipse(0, er * 0.62, er * 0.7, er * 0.32, 0, 0, Math.PI); ctx.fill();
        }
        ctx.fillStyle = '#fff';
        if (hope) { star(ctx, -er * 0.28, -er * 0.35, er * 0.45, er * 0.18); }
        else { ctx.beginPath(); ctx.arc(-er * 0.32, -er * 0.38, er * 0.38, 0, TAU); ctx.fill(); }
        ctx.beginPath(); ctx.arc(er * 0.34, er * 0.3, er * 0.16, 0, TAU); ctx.fill();
        ctx.restore();
        // brows
        ctx.lineWidth = 0.05 * k; ctx.strokeStyle = INK;
        ctx.beginPath();
        if (hope) { ctx.moveTo(s * (ex + 0.12 * k), ey - 0.26 * k); ctx.quadraticCurveTo(s * ex, ey - 0.32 * k, s * (ex - 0.11 * k), ey - 0.27 * k); }
        else { ctx.moveTo(s * (ex + 0.13 * k), ey - 0.22 * k); ctx.lineTo(s * (ex - 0.1 * k), ey - 0.32 * k); }
        ctx.stroke();
      });
      if (hope) { ctx.lineWidth = 0.055 * k; ctx.beginPath(); ctx.arc(0, 0.16 * k, 0.1 * k, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
      else wavyMouth(ctx, k, 0.25 * k, 0.1 + wob * 0.04, t);
      if (f.tear && !hope) tearDrop(ctx, -ex - 0.13 * k, ey + 0.1 * k + ((t * 0.5) % 1) * 0.28 * k, 0.05 * k, 1 - ((t * 0.5) % 1) * 0.6);
    }
    if (f.sweat) tearDrop(ctx, 0.52 * k, -0.32 * k, 0.065 * k, 0.95);
    ctx.restore();
  }
  function wavyMouth(ctx, k, y, amp, t) {
    ctx.lineWidth = 0.05 * k; ctx.strokeStyle = INK;
    ctx.beginPath();
    const w = 0.15 * k;
    for (let i = 0; i <= 8; i++) {
      const x = -w + (2 * w * i) / 8;
      const yy = y + Math.sin(i * 1.6 + t * 6) * amp * 0.25 * k;
      if (!i) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  function tearDrop(ctx, x, y, s, a) {
    ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
    ctx.beginPath(); ctx.moveTo(0, -s * 1.6); ctx.quadraticCurveTo(s * 1.1, -s * 0.1, 0, s); ctx.quadraticCurveTo(-s * 1.1, -s * 0.1, 0, -s * 1.6);
    ctx.fillStyle = '#8fd0ff'; ctx.fill(); ctx.lineWidth = s * 0.25; ctx.strokeStyle = '#3f8fd0'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-s * 0.25, -s * 0.1, s * 0.25, 0, TAU); ctx.fill();
    ctx.restore();
  }
  function star(ctx, x, y, R, rIn) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4 - Math.PI / 2, d = i % 2 ? rIn : R; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d); }
    ctx.closePath(); ctx.fill();
  }

  // ---------- specials ----------
  function bamboo(ctx, r, vertical, t) {
    ctx.save(); if (vertical) ctx.rotate(Math.PI / 2);
    const L = 0.98 * r, H = 0.42 * r, y = 0.8 * r;
    rr(ctx, -L, y - H / 2, 2 * L, H, H / 2);
    const g = ctx.createLinearGradient(0, y - H / 2, 0, y + H / 2); g.addColorStop(0, '#e9f2a2'); g.addColorStop(0.5, '#b9cf5a'); g.addColorStop(1, '#7f9a2c');
    ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = r * 0.05; ctx.strokeStyle = '#4f6418'; ctx.stroke();
    ctx.strokeStyle = 'rgba(79,100,24,0.6)'; ctx.lineWidth = r * 0.035;
    const off = (t * 1.6) % 1;
    for (let k = -3; k <= 3; k++) { const x = (k + off - 0.5) * L * 0.3; if (Math.abs(x) > L * 0.92) continue; ctx.beginPath(); ctx.moveTo(x, y - H / 2 + 1); ctx.lineTo(x, y + H / 2 - 1); ctx.stroke(); }
    // little speed arrows
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = r * 0.15; ctx.lineJoin = 'round';
    [-1, 1].forEach(s => { ctx.beginPath(); ctx.moveTo(s * (L + 0.26 * r), y); ctx.lineTo(s * (L - 0.06 * r), y - 0.27 * r); ctx.lineTo(s * (L - 0.06 * r), y + 0.27 * r); ctx.closePath(); ctx.stroke(); ctx.fill(); });
    ctx.restore();
  }
  function wasabiHat(ctx, r, t) {
    ctx.save(); ctx.translate(0.05 * r, -0.72 * r + Math.sin(t * 4) * 0.03 * r); ctx.scale(1.5, 1.5);
    const g = ctx.createRadialGradient(-0.08 * r, -0.12 * r, 0.02 * r, 0, 0, 0.4 * r); g.addColorStop(0, '#d9f59a'); g.addColorStop(1, '#6faa2a');
    ctx.fillStyle = g; ctx.strokeStyle = '#3f6a16'; ctx.lineWidth = r * 0.05;
    ctx.beginPath(); ctx.ellipse(0, 0, 0.36 * r, 0.16 * r, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -0.12 * r, 0.25 * r, 0.12 * r, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-0.12 * r, -0.2 * r); ctx.quadraticCurveTo(0, -0.5 * r, 0.1 * r, -0.34 * r); ctx.quadraticCurveTo(0.12 * r, -0.2 * r, -0.12 * r, -0.2 * r); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function fishBody(ctx, r, f) {
    const t = f.t || 0;
    ctx.save(); ctx.rotate(Math.sin(t * 3) * 0.08);
    const body = () => {
      ctx.beginPath();
      ctx.moveTo(-0.62 * r, 0);
      ctx.bezierCurveTo(-0.5 * r, -0.58 * r, 0.5 * r, -0.6 * r, 0.62 * r, -0.05 * r);
      ctx.lineTo(0.95 * r, -0.42 * r); ctx.quadraticCurveTo(0.85 * r, 0, 0.95 * r, 0.42 * r); ctx.lineTo(0.62 * r, 0.05 * r);
      ctx.bezierCurveTo(0.5 * r, 0.6 * r, -0.5 * r, 0.58 * r, -0.62 * r, 0);
      ctx.closePath();
    };
    body(); ctx.fillStyle = 'rgba(230,245,255,0.85)'; ctx.fill();
    ctx.save(); body(); ctx.clip();
    const lvl = 0.05 * r + Math.sin(t * 2.4) * 0.05 * r;
    const g = ctx.createLinearGradient(0, -0.2 * r, 0, 0.6 * r); g.addColorStop(0, '#7a3f1d'); g.addColorStop(1, '#3a1708');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-r, lvl); for (let x = -1; x <= 1.01; x += 0.1) ctx.lineTo(x * r, lvl + Math.sin(x * 6 + t * 5) * 0.04 * r); ctx.lineTo(r, r); ctx.lineTo(-r, r); ctx.fill();
    ctx.restore();
    body(); ctx.lineWidth = r * 0.06; ctx.strokeStyle = '#3d7fb0'; ctx.stroke();
    // red cap
    ctx.fillStyle = '#e8463c'; ctx.strokeStyle = '#8f1f18'; rr(ctx, -0.86 * r, -0.13 * r, 0.26 * r, 0.26 * r, 0.06 * r); ctx.fill(); ctx.stroke();
    // eye and smile
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-0.3 * r, -0.17 * r, 0.09 * r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-0.33 * r, -0.2 * r, 0.035 * r, 0, TAU); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = r * 0.05; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(-0.38 * r, 0.02 * r, 0.09 * r, 0.2, 1.6); ctx.stroke();
    ctx.fillStyle = 'rgba(255,140,150,0.6)'; ctx.beginPath(); ctx.ellipse(-0.12 * r, 0.02 * r, 0.08 * r, 0.05 * r, 0, 0, TAU); ctx.fill();
    shine(ctx, 0.1 * r, -0.32 * r, 0.25 * r, 0.06 * r, 0.7, 0.05);
    ctx.restore();
  }

  // Whole piece: body + face + special. s: special kind.
  function piece(ctx, t, s, r, f) {
    if (s === 4 || t < 0) {
      const tt = f.t || 0;
      ctx.save(); ctx.globalAlpha *= 0.45 + 0.25 * Math.sin(tt * 3);
      const g = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.15);
      g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.5, 'rgba(160,220,255,0.5)'); g.addColorStop(1, 'rgba(160,220,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, TAU); ctx.fill(); ctx.restore();
      fishBody(ctx, r, f); return;
    }
    if (s === 1 || s === 2) bamboo(ctx, r, s === 2, f.t || 0);
    if (s === 3) { // a ring of green puffs: everyone around it gets out
      ctx.fillStyle = '#a6db4e'; ctx.strokeStyle = '#3f6a16'; ctx.lineWidth = r * 0.06;
      for (let k = 0; k < 8; k++) { const a = (k * TAU) / 8 + (f.t || 0) * 0.5; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.03, Math.sin(a) * r * 1.03, r * 0.15, 0, TAU); ctx.fill(); ctx.stroke(); }
    }
    if (s) {
      const tt = f.t || 0;
      ctx.save(); ctx.globalAlpha *= 0.35 + 0.2 * Math.sin(tt * 4);
      const g = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.15);
      g.addColorStop(0, s === 3 ? 'rgba(170,240,90,0.8)' : 'rgba(255,240,170,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, TAU); ctx.fill(); ctx.restore();
    }
    BODY[t](ctx, r);
    face(ctx, t, r, s && (f.mood || 'scared') === 'scared' ? { ...f, mood: 'hope' } : f);
    if (s === 3) wasabiHat(ctx, r, f.t || 0);
  }

  // Cached body-only images would lose the face animation, so pieces are drawn live.
  // This makes a still picture of one piece (for icons and the 3D scenes).
  function pieceCanvas(t, s, mood, px, blink) {
    const c = document.createElement('canvas'); c.width = c.height = px;
    const ctx = c.getContext('2d');
    ctx.translate(px / 2, px / 2);
    piece(ctx, t, s, px * 0.33, { mood, t: 0.3, blink: blink || 0, wob: 0, sweat: mood === 'scared' && t % 2 === 0 });
    return c;
  }

  // ---------- counter, board, knife, frost ----------
  function counter(ctx, w, h, unit) {
    // indigo tiles with a soft wave pattern
    ctx.fillStyle = '#2d3a6e'; ctx.fillRect(0, 0, w, h);
    const s = Math.max(28, unit * 1.6);
    for (let y = 0; y < h + s; y += s) for (let x = 0; x < w + s; x += s) {
      const g = ctx.createLinearGradient(x, y, x + s, y + s);
      const v = ((x * 7 + y * 13) / s) % 3;
      g.addColorStop(0, v < 1 ? '#34447c' : v < 2 ? '#31407a' : '#2f3c73'); g.addColorStop(1, '#27336a');
      ctx.fillStyle = g; ctx.fillRect(x + 1.5, y + 1.5, s - 3, s - 3);
      ctx.strokeStyle = 'rgba(190,205,255,0.13)'; ctx.lineWidth = Math.max(1, s * 0.03);
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x + s / 2, y + s, s * (0.18 + k * 0.14), Math.PI, TAU); ctx.stroke(); }
    }
    ctx.fillStyle = 'rgba(15,20,50,0.35)';
    for (let y = 0; y < h + s; y += s) ctx.fillRect(0, y - 1.5, w, 3);
    for (let x = 0; x < w + s; x += s) ctx.fillRect(x - 1.5, 0, 3, h);
  }
  const DECOR = ['ginger', 'shiso', 'dish', 'wasabi'];
  function decor(ctx, kind, cs) {
    const r = cs * 0.36;
    if (kind === 'ginger') {
      for (let k = 0; k < 5; k++) { ctx.save(); ctx.rotate(k * 1.25); ctx.fillStyle = k % 2 ? '#ffc4c4' : '#ffb0b6'; ctx.beginPath(); ctx.ellipse(r * 0.28, 0, r * 0.42, r * 0.3, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(200,90,110,0.5)'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore(); }
      ctx.fillStyle = '#ffe0e0'; ctx.beginPath(); ctx.arc(0, 0, r * 0.2, 0, TAU); ctx.fill();
    } else if (kind === 'shiso') {
      leaf(ctx, 0, r * 0.8, r * 1.6, r * 0.75, 0.5, '#7fd06a', '#3c8a2e');
    } else if (kind === 'dish') {
      ctx.fillStyle = '#f4efe6'; ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3f5aa0'; ctx.lineWidth = r * 0.12; ctx.stroke();
      ctx.fillStyle = '#4a2410'; ctx.beginPath(); ctx.arc(0, 0, r * 0.62, 0, TAU); ctx.fill();
      shine(ctx, -r * 0.22, -r * 0.25, r * 0.22, r * 0.08, 0.5, -0.5);
    } else {
      ctx.fillStyle = '#8fc04a'; ctx.strokeStyle = '#4f7a1e'; ctx.lineWidth = r * 0.08;
      ctx.beginPath(); ctx.ellipse(0, r * 0.2, r * 0.6, r * 0.32, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -r * 0.05, r * 0.4, r * 0.22, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.15, -r * 0.15); ctx.quadraticCurveTo(0, -r * 0.6, r * 0.12, -r * 0.3); ctx.fill(); ctx.stroke();
    }
  }

  // The chopping board, drawn into its own canvas. Returns {canvas, pad} where pad is the frame width in px.
  function board(W, H, cs, active, dpr) {
    const pad = Math.round(cs * 0.42);
    const w = W * cs + pad * 2, h = H * cs + pad * 2;
    const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
    // body
    rr(ctx, 0, 0, w, h, cs * 0.45);
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#f3d6a4'); g.addColorStop(0.5, '#e8c086'); g.addColorStop(1, '#d9a866');
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); rr(ctx, 0, 0, w, h, cs * 0.45); ctx.clip();
    // grain
    const R = Logic.mulberry(7);
    for (let k = 0; k < 46; k++) {
      const y0 = R() * h, amp = 2 + R() * 6, fr = 0.004 + R() * 0.01, ph = R() * 9;
      ctx.strokeStyle = `rgba(150,95,45,${0.06 + R() * 0.1})`; ctx.lineWidth = 0.6 + R() * 1.6;
      ctx.beginPath(); for (let x = -5; x <= w + 5; x += 6) { const y = y0 + Math.sin(x * fr + ph) * amp + Math.sin(x * fr * 3.1) * amp * 0.3; x < 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
    }
    // knots
    [[0.2, 0.75], [0.82, 0.3]].forEach(([fx, fy]) => { const x = fx * w, y = fy * h; for (let k = 0; k < 4; k++) { ctx.strokeStyle = `rgba(140,85,40,${0.25 - k * 0.05})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x, y, 4 + k * 5, 2 + k * 2.2, 0, 0, TAU); ctx.stroke(); } });
    // light from top-left
    const lg = ctx.createRadialGradient(w * 0.25, h * 0.15, 10, w * 0.5, h * 0.5, Math.max(w, h)); lg.addColorStop(0, 'rgba(255,248,230,0.35)'); lg.addColorStop(1, 'rgba(120,70,30,0.12)');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);
    ctx.restore();
    // juice groove
    rr(ctx, pad * 0.42, pad * 0.42, w - pad * 0.84, h - pad * 0.84, cs * 0.32);
    ctx.lineWidth = Math.max(2, cs * 0.07); ctx.strokeStyle = 'rgba(140,85,40,0.35)'; ctx.stroke();
    rr(ctx, pad * 0.42 + 1.5, pad * 0.42 + 1.5, w - pad * 0.84, h - pad * 0.84, cs * 0.32);
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,245,220,0.5)'; ctx.stroke();
    // outline / bevel
    rr(ctx, 1, 1, w - 2, h - 2, cs * 0.45); ctx.lineWidth = 2; ctx.strokeStyle = '#a8743c'; ctx.stroke();
    // cells
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const px = pad + x * cs, py = pad + y * cs;
      if (!active[y * W + x]) {
        ctx.save(); ctx.translate(px + cs / 2, py + cs / 2); ctx.rotate(((x * 3 + y * 5) % 7) * 0.6);
        decor(ctx, DECOR[(x * 7 + y * 3) % DECOR.length], cs); ctx.restore();
        continue;
      }
      if ((x + y) % 2) { ctx.fillStyle = 'rgba(160,100,45,0.07)'; rr(ctx, px + 1, py + 1, cs - 2, cs - 2, cs * 0.16); ctx.fill(); }
    }
    // a few knife marks
    ctx.strokeStyle = 'rgba(130,80,40,0.1)'; ctx.lineWidth = 1;
    for (let k = 0; k < 7; k++) { const x = pad + R() * W * cs, y = pad + R() * H * cs, a = R() * 3, l = cs * (0.4 + R()); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke(); }
    return { canvas: c, pad, w, h };
  }

  function knife(ctx, len, glint) {
    // lying flat, blade to the left, handle to the right; origin at the bolster
    const bw = len * 0.68, bh = len * 0.11;
    ctx.save();
    ctx.shadowColor = 'rgba(20,20,50,0.35)'; ctx.shadowBlur = len * 0.04; ctx.shadowOffsetY = len * 0.02;
    ctx.beginPath(); ctx.moveTo(0, -bh * 0.5); ctx.lineTo(-bw * 0.9, -bh * 0.5); ctx.quadraticCurveTo(-bw, -bh * 0.4, -bw * 1.02, bh * 0.15); ctx.quadraticCurveTo(-bw * 0.6, bh * 0.62, 0, bh * 0.5); ctx.closePath();
    const g = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2); g.addColorStop(0, '#f4f7fb'); g.addColorStop(0.5, '#c2c9d4'); g.addColorStop(1, '#8b94a3');
    ctx.fillStyle = g; ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.lineWidth = 1.2; ctx.strokeStyle = '#6a7282'; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.moveTo(-bw * 0.05, bh * 0.38); ctx.quadraticCurveTo(-bw * 0.6, bh * 0.5, -bw * 0.98, bh * 0.12); ctx.stroke();
    if (glint > 0) {
      const gx = -bw * (0.15 + 0.75 * glint);
      const gg = ctx.createRadialGradient(gx, 0, 0, gx, 0, bh * 1.4); gg.addColorStop(0, 'rgba(255,255,255,0.95)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(gx, 0, bh * 1.4, 0, TAU); ctx.fill();
    }
    // handle
    ctx.fillStyle = '#c69a5c'; rr(ctx, 0, -bh * 0.42, len * 0.06, bh * 0.84, 2); ctx.fill();
    const hg = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2); hg.addColorStop(0, '#9b6a3f'); hg.addColorStop(1, '#5c3a20');
    ctx.fillStyle = hg; rr(ctx, len * 0.06, -bh * 0.5, len * 0.34, bh, bh * 0.45); ctx.fill();
    ctx.strokeStyle = '#3f2614'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#e7d7b8'; [0.13, 0.25].forEach(f => { ctx.beginPath(); ctx.arc(len * f + len * 0.06, 0, bh * 0.12, 0, TAU); ctx.fill(); });
    ctx.restore();
  }

  // Thick ice (two matches) is a solid white block with snow in its corners; thin ice (one match) is clear and cracked.
  function frost(ctx, x, y, cs, layers, t) {
    if (layers <= 0) return;
    const thick = layers >= 2;
    ctx.save();
    rr(ctx, x + 2, y + 2, cs - 4, cs - 4, cs * 0.18);
    const g = ctx.createLinearGradient(x, y, x + cs, y + cs);
    if (thick) { g.addColorStop(0, '#f4fbff'); g.addColorStop(1, '#a9d3f6'); }
    else { g.addColorStop(0, 'rgba(205,234,255,0.72)'); g.addColorStop(1, 'rgba(130,190,240,0.62)'); }
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = thick ? Math.max(2, cs * 0.07) : 1.5; ctx.strokeStyle = thick ? '#5f9fd6' : 'rgba(255,255,255,0.9)'; ctx.stroke();
    if (thick) {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#9cc6ea'; ctx.lineWidth = 1;
      [[0.15, 0.17, 0.13], [0.3, 0.12, 0.09], [0.86, 0.86, 0.13], [0.71, 0.9, 0.09], [0.87, 0.16, 0.1], [0.14, 0.87, 0.1]].forEach(([u, v, q]) => { ctx.beginPath(); ctx.arc(x + cs * u, y + cs * v, cs * q, 0, TAU); ctx.fill(); ctx.stroke(); });
    } else {
      ctx.lineJoin = 'round';
      [['rgba(70,130,190,0.75)', cs * 0.045], ['rgba(255,255,255,0.95)', cs * 0.02]].forEach(([col, w]) => {
        ctx.strokeStyle = col; ctx.lineWidth = w;
        [[[0.06, 0.3], [0.2, 0.22], [0.27, 0.06]], [[0.2, 0.22], [0.33, 0.33]], [[0.94, 0.62], [0.8, 0.74], [0.84, 0.94]], [[0.8, 0.74], [0.66, 0.68]], [[0.08, 0.84], [0.2, 0.78], [0.24, 0.93]]].forEach(l => { ctx.beginPath(); l.forEach(([u, v], k) => ctx[k ? 'lineTo' : 'moveTo'](x + cs * u, y + cs * v)); ctx.stroke(); });
      });
    }
    const sp = (Math.sin(t * 2 + x * 0.1 + y * 0.07) + 1) / 2;
    ctx.fillStyle = `rgba(255,255,255,${0.4 + sp * 0.6})`;
    star(ctx, x + cs * 0.78, y + cs * 0.24, cs * 0.07 * (0.6 + sp * 0.5), cs * 0.02);
    ctx.restore();
  }

  // ---------- the chef's sleepy hand ----------
  // Two cells wide. The origin is the middle of the edge his fingertips reach, u is one cell, up is negative.
  // pose: tuck 0..1 (thumb folded in under the cuff), curl 0..1 (fingers drawn in), wig 0..1 (how ticklish), ph (where in the wiggle)
  const SKIN = '#8f4d2e', LINEN = '#5a4a52';
  function handParts(u, pose) {
    const { tuck = 0, curl = 0, wig = 0, ph = 0 } = pose, sway = k => Math.sin(ph * TAU + k * 2.1) * wig;
    const parts = [];
    // a finger is a soft sausage, a little fatter towards the tip
    const finger = (k, x, y, ang, len, w) => parts.push({ k, x: x * u, y: y * u, a: ang + sway(k) * 0.17, len: len * u * (1 - curl * 0.34 + sway(k + 4) * 0.07), w: w * u * (1 + curl * 0.1) });
    finger(0, -0.6, -1.06, 0.2, 0.93, 0.43);
    finger(1, 0, -1.02, 0.01, 0.97, 0.45);
    finger(2, 0.6, -1.06, -0.2, 0.9, 0.43);
    finger(3, -0.5 + tuck * 0.2, -1.66, 0.7 - tuck * 0.6, 0.92 - tuck * 0.2, 0.42);
    return parts;
  }
  function fingerPath(ctx, p) {
    const w = p.w / 2, L = p.len;
    ctx.beginPath(); ctx.moveTo(-w * 0.9, -w * 0.6);
    ctx.bezierCurveTo(-w * 0.95, L * 0.35, -w * 1.12, L * 0.5, -w * 1.06, L - w * 0.95);
    ctx.bezierCurveTo(-w * 1.0, L + w * 0.1, w * 1.0, L + w * 0.1, w * 1.06, L - w * 0.95);
    ctx.bezierCurveTo(w * 1.12, L * 0.5, w * 0.95, L * 0.35, w * 0.9, -w * 0.6); ctx.closePath();
  }
  function palmPath(ctx, u) {
    ctx.beginPath(); ctx.moveTo(-0.5 * u, -2.1 * u);
    ctx.bezierCurveTo(-0.62 * u, -1.8 * u, -0.86 * u, -1.6 * u, -0.85 * u, -1.22 * u);
    ctx.bezierCurveTo(-0.85 * u, -0.86 * u, -0.5 * u, -0.84 * u, -0.3 * u, -0.88 * u);
    ctx.quadraticCurveTo(0, -0.78 * u, 0.3 * u, -0.88 * u);
    ctx.bezierCurveTo(0.5 * u, -0.84 * u, 0.85 * u, -0.86 * u, 0.85 * u, -1.22 * u);
    ctx.bezierCurveTo(0.86 * u, -1.6 * u, 0.62 * u, -1.8 * u, 0.5 * u, -2.1 * u); ctx.closePath();
  }
  function hand(ctx, u, pose) {
    const parts = handParts(u, pose), lw = Math.max(1.2, u * 0.035);
    const put = (p, fn) => { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); fingerPath(ctx, p); fn(p); ctx.restore(); };
    ctx.lineJoin = ctx.lineCap = 'round';
    // one ink outline round the whole hand, then the skin over it
    ctx.strokeStyle = SKIN; ctx.lineWidth = lw * 2;
    parts.forEach(p => put(p, () => ctx.stroke())); palmPath(ctx, u); ctx.stroke();
    const flesh = p => {
      const g = ctx.createLinearGradient(-p.w * 0.6, 0, p.w * 0.6, p.len * 0.25); g.addColorStop(0, '#ffdfc2'); g.addColorStop(0.5, '#ffcfa6'); g.addColorStop(1, '#f2ae83'); ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.clip();
      const tip = ctx.createRadialGradient(0, p.len - p.w * 0.3, 0, 0, p.len - p.w * 0.3, p.w * 0.95); tip.addColorStop(0, 'rgba(255,120,105,0.5)'); tip.addColorStop(1, 'rgba(255,120,105,0)'); ctx.fillStyle = tip; ctx.fillRect(-p.w, 0, p.w * 2, p.len + p.w); ctx.restore();
      // crease at the middle joint
      ctx.strokeStyle = 'rgba(178,92,54,0.5)'; ctx.lineWidth = lw * 0.8;
      [0, 0.1].forEach(d => { ctx.beginPath(); ctx.moveTo(-p.w * (0.2 - d * 0.6), p.len * (0.42 + d)); ctx.quadraticCurveTo(0, p.len * (0.46 + d), p.w * (0.2 - d * 0.6), p.len * (0.42 + d)); ctx.stroke(); });
      // nail
      const n = p.w * 0.27, y = p.len - p.w * 0.36;
      rr(ctx, -n, y - n * 1.1, n * 2, n * 2.1, n * 0.9); ctx.fillStyle = '#ffd9d2'; ctx.fill(); ctx.strokeStyle = 'rgba(190,100,80,0.6)'; ctx.lineWidth = lw * 0.7; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-n * 0.3, y - n * 0.3, n * 0.25, n * 0.5, 0.2, 0, TAU); ctx.fill();
    };
    parts.forEach(p => put(p, flesh));
    palmPath(ctx, u); const g = ctx.createRadialGradient(-0.3 * u, -1.55 * u, 0.1 * u, 0, -1.35 * u, 1.05 * u); g.addColorStop(0, '#ffe6cd'); g.addColorStop(0.55, '#ffd4ae'); g.addColorStop(1, '#f6bb91'); ctx.fillStyle = g; ctx.fill();
    // where the thumb tucks in
    ctx.strokeStyle = 'rgba(165,82,48,0.6)'; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-0.71 * u, -1.66 * u); ctx.bezierCurveTo(-0.56 * u, -1.62 * u, -0.56 * u, -1.36 * u, -0.8 * u, -1.24 * u); ctx.stroke();
    // baby dimples and rosy knuckles
    [-0.56, 0, 0.56].forEach((x, k) => {
      const y = k === 1 ? -1.05 : -1.1, r = ctx.createRadialGradient(x * u, y * u, 0, x * u, y * u, 0.24 * u); r.addColorStop(0, 'rgba(255,125,105,0.42)'); r.addColorStop(1, 'rgba(255,125,105,0)');
      ctx.fillStyle = r; ctx.beginPath(); ctx.arc(x * u, y * u, 0.24 * u, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(165,82,48,0.65)'; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x * u, (y - 0.04) * u, 0.075 * u, 0.25, Math.PI - 0.25); ctx.stroke();
    });
    // the webs between the fingers
    ctx.strokeStyle = 'rgba(165,82,48,0.55)'; ctx.lineWidth = lw; [-0.3, 0.3].forEach(x => { ctx.beginPath(); ctx.moveTo(x * u, -0.87 * u); ctx.lineTo(x * u * 0.97, -1.0 * u); ctx.stroke(); });
    shine(ctx, -0.08 * u, -1.56 * u, 0.24 * u, 0.075 * u, 0.42, -0.16);
    // shade falling from the cuff
    ctx.save(); palmPath(ctx, u); ctx.clip(); ctx.fillStyle = 'rgba(150,75,45,0.28)'; ctx.beginPath(); ctx.ellipse(0, -1.93 * u, 0.8 * u, 0.2 * u, 0, 0, TAU); ctx.fill(); ctx.restore();
  }
  // White jacket sleeve with a turned-back cuff; len cells long, its cuff sitting at the wrist.
  function sleeve(ctx, u, len) {
    const lw = Math.max(1.2, u * 0.035), arm = () => {
      ctx.beginPath(); ctx.moveTo(-0.7 * u, -2.1 * u); let y = -2.1; const steps = [];
      while (y > -2 - len) { steps.push(y); y -= 0.92; }
      steps.forEach((v, k) => ctx.quadraticCurveTo(-(0.86 - (k % 2) * 0.03) * u, (v - 0.46) * u, -0.74 * u, (v - 0.92) * u));
      ctx.lineTo(0.74 * u, (steps[steps.length - 1] - 0.92) * u);
      steps.slice().reverse().forEach((v, k) => ctx.quadraticCurveTo((0.86 - (k % 2) * 0.03) * u, (v - 0.46) * u, (v === steps[0] ? 0.7 : 0.74) * u, v * u)); ctx.closePath();
    };
    ctx.lineJoin = ctx.lineCap = 'round';
    const cloth = ctx.createLinearGradient(-0.85 * u, 0, 0.85 * u, 0); cloth.addColorStop(0, '#f6eee0'); cloth.addColorStop(0.3, '#fffcf3'); cloth.addColorStop(0.65, '#f5ecdd'); cloth.addColorStop(1, '#d3c4b4');
    arm(); ctx.strokeStyle = LINEN; ctx.lineWidth = lw * 2; ctx.stroke(); ctx.fillStyle = cloth; ctx.fill();
    ctx.save(); arm(); ctx.clip();
    // soft folds where the sleeve has bunched up
    for (let k = 0, y = -2.62; y > -2 - len; k++, y -= 0.92) {
      const s = k % 2 ? -1 : 1;
      ctx.strokeStyle = 'rgba(140,115,105,0.42)'; ctx.lineWidth = lw * 1.1;
      ctx.beginPath(); ctx.moveTo(s * 0.78 * u, (y - 0.2) * u); ctx.quadraticCurveTo(s * 0.3 * u, (y + 0.02) * u, -s * 0.12 * u, (y - 0.08) * u); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-s * 0.78 * u, (y - 0.5) * u); ctx.quadraticCurveTo(-s * 0.5 * u, (y - 0.38) * u, -s * 0.24 * u, (y - 0.42) * u); ctx.stroke();
      ctx.fillStyle = 'rgba(150,120,105,0.14)'; ctx.beginPath(); ctx.moveTo(s * 0.9 * u, (y - 0.24) * u); ctx.quadraticCurveTo(s * 0.3 * u, y * u, -s * 0.12 * u, (y - 0.08) * u); ctx.quadraticCurveTo(s * 0.35 * u, (y + 0.2) * u, s * 0.9 * u, (y + 0.08) * u); ctx.fill();
    }
    ctx.fillStyle = 'rgba(90,60,50,0.2)'; ctx.fillRect(-u, -2.42 * u, 2 * u, 0.13 * u);
    ctx.restore();
    // cuff, with a navy band like his apron
    rr(ctx, -0.84 * u, -2.32 * u, 1.68 * u, 0.44 * u, 0.17 * u); ctx.lineWidth = lw * 2; ctx.strokeStyle = LINEN; ctx.stroke(); ctx.fillStyle = cloth; ctx.fill();
    ctx.save(); rr(ctx, -0.84 * u, -2.32 * u, 1.68 * u, 0.44 * u, 0.17 * u); ctx.clip(); ctx.fillStyle = '#3d4f8f'; ctx.fillRect(-u, -2.03 * u, 2 * u, 0.065 * u); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(-u, -2.27 * u, 2 * u, 0.04 * u); ctx.restore();
  }
  // Just the outline of his hand, to show where it will land.
  function handGhost(ctx, u) {
    const parts = handParts(u, {}), each = fn => { parts.forEach(p => { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); fingerPath(ctx, p); fn(); ctx.restore(); }); palmPath(ctx, u); fn(); };
    ctx.lineJoin = 'round';
    [['#fffaf0', 0.17], ['#5a3418', 0.07]].forEach(([c, w]) => { ctx.strokeStyle = c; ctx.lineWidth = Math.max(2, u * w); each(() => ctx.stroke()); });
    ctx.globalCompositeOperation = 'destination-out'; each(() => ctx.fill());
  }
  // Each pose is drawn once per size, with its flat shadow, and kept.
  const handCache = new Map();
  function handImage(u, dpr, kind, pose) {
    const q = kind === 'sleeve' ? pose : { tuck: Math.round((pose.tuck || 0) * 3) / 3, curl: Math.round(pose.curl * 4) / 4, wig: Math.round(pose.wig * 3) / 3, ph: (Math.round(pose.ph * 8) % 8) / 8 };
    if (kind === 'hand' && !q.wig) q.ph = 0;
    const key = [u, dpr, kind, q.len || 0, q.tuck || 0, q.curl || 0, q.wig || 0, q.ph || 0].join();
    let im = handCache.get(key); if (im) return im;
    const w = 2.8 * u, h = (kind === 'sleeve' ? q.len + 0.4 : 2.4) * u, up = (kind === 'sleeve' ? q.len + 2.1 : 2.2) * u;
    const make = () => { const c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); const x = c.getContext('2d'); x.scale(dpr, dpr); x.translate(w / 2, up); return [c, x]; };
    const [c, x] = make(); const life = Art.lifeHand; kind === 'sleeve' ? (life ? life.sleeve : sleeve)(x, u, q.len) : kind === 'ghost' ? handGhost(x, u) : (life ? life.hand : hand)(x, u, q);
    const [d, y] = make(); y.setTransform(1, 0, 0, 1, 0, 0); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#4a2410'; y.fillRect(0, 0, d.width, d.height);
    im = { c, shadow: d, w, h, up }; handCache.set(key, im);
    if (handCache.size > 40) handCache.delete(handCache.keys().next().value);
    return im;
  }

  // Bodies don't change, so each kind is drawn once per size and reused; only the faces are drawn live.
  const bodyCache = new Map();
  function body(t, r, dpr) {
    const key = t + ':' + Math.round(r * dpr);
    let c = bodyCache.get(key);
    if (!c) {
      const S = Math.ceil(r * 2.8 * dpr);
      c = document.createElement('canvas'); c.width = c.height = S;
      const x = c.getContext('2d'); x.translate(S / 2, S / 2); x.scale(dpr, dpr); BODY[t](x, r);
      bodyCache.set(key, c);
      if (bodyCache.size > 80) bodyCache.delete(bodyCache.keys().next().value);
    }
    return c;
  }
  function drawBody(ctx, t, r, dpr) {
    const c = body(t, r, dpr), S = c.width / dpr;
    ctx.drawImage(c, -S / 2, -S / 2, S, S);
  }
  function pieceFast(ctx, t, s, r, f, dpr) {
    if (s || t < 0) return piece(ctx, t, s, r, f);
    Cast.paint(ctx, t, r, f, dpr);
  }

  return { handParts, fingerPath, palmPath, piece, pieceFast, drawBody, face, BODY, FACE, BLUSH, grad, outline, shine, pieceCanvas, counter, board, knife, frost, star, leaf, rr, tearDrop, fishBody, handImage };
})();
