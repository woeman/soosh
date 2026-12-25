/* ===== Chapter 2, "Mid-morning": the count. He counts the veg to see if any are missing, and one carrot wants to be counted twice.
   Counting works on him the way counting sheep does. ===== */
SCENES.chapter2 = (() => {
  // the line-up on the strip of counter between the board and the chef. The sixth place is empty until the carrot sneaks there.
  const LINE = -0.74, BEHIND = -0.84, spot = k => -0.215 + k * 0.089;
  const FIRST = [2.0, 2.5, 3.0, 3.5, 4.0, 4.65], AGAIN = [7.0, 7.8, 8.8, 10.1]; // the moments his hand dips: at places 0 to 5, then again at 1 to 4
  const RUN = 2.55, THERE = 4.05, NOD = 10.35, SAG = 11.6, HOME = 12.05, OFF = 13.2;
  const sheep = x => {
    x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#3b2418'; x.lineWidth = 9;
    [-24, -8, 16, 30].forEach(a => { x.beginPath(); x.moveTo(a, 24); x.lineTo(a, 52); x.stroke(); });
    const wool = [[-34, 4, 22], [-20, -18, 24], [6, -24, 25], [30, -12, 23], [36, 10, 20], [12, 20, 24], [-16, 20, 23]];
    x.lineWidth = 12; wool.forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); });
    x.fillStyle = '#fff6e6'; wool.forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }); x.fillRect(-30, -20, 60, 40);
    x.fillStyle = '#5b4038'; x.beginPath(); x.ellipse(-48, -8, 17, 23, 0.35, 0, 7); x.fill(); x.beginPath(); x.ellipse(-30, -24, 12, 6, 0.5, 0, 7); x.fill();
    x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(-52, -10, 6, 0.2, 2.9); x.stroke();
  };
  // where his hand hovers: over which place, and how far into a dip (0..1)
  function hand(t) {
    const at = (list, from) => { let k = 0; while (k < list.length - 1 && t > (list[k] + list[k + 1]) / 2 + 0.05) k++; const a = list[k], b = list[k + 1], p = k ? list[k - 1] : a - 0.5;
      const q = t <= a ? seg(t, lerp(p, a, 0.35), a - 0.06) : 1; return { x: lerp(k ? spot(from + k - 1) : spot(from), spot(from + k), q), k, d: t - a, gap: Math.min(1.4, b ? b - a : 0.8) }; };
    if (t < 5.9) return at(FIRST, 0);
    const h = at(AGAIN, 1), back = seg(t, 6.0, 6.75); h.x = lerp(spot(5), h.x, back); return h;
  }
  // bubbles: above his head on a tall screen, beside it on a wide one, where there's no room above
  const byHead = up => innerWidth > innerHeight * 0.8 ? headAt(-0.04).add(V(0.22, 0, 0)) : headAt(up);
  const dip = (h, w) => Math.max(0, 1 - Math.abs(h.d) / w); // down and up again
  return {
    time: 'morning', dur: 16, topFrom: 13.4,
    cam: [[0, [0.05, 1.56, 0.32], [0, 1.16, -1.0], 37], [1.8, [0.04, 1.55, 0.3], [0, 1.12, -1.0], 34], [8.0, [0.04, 1.55, 0.3], [0, 1.12, -1.0], 34], [10.2, [0.07, 1.52, 0.24], [0.02, 1.12, -1.0], 34],
      [11.3, [0.22, 1.32, -0.08], [0.15, 1.04, -0.85], 32], [12.5, [0.22, 1.32, -0.08], [0.15, 1.04, -0.85], 32], [13.4, [0.2, 1.52, 0.45], [0.02, 1.06, -0.85], 37]],
    start(st) {
      seated(); K.crate.visible = false;
      const kinds = [VEG.carrot, VEG.cucumber, VEG.shiitake, VEG.lemon, VEG.cucumber];
      st.row = kinds.map((k, i) => cast(st, k, 1.1 + i, 0));
      st.row.forEach((v, k) => { v.to = [spot(k) - v.home.x, COUNTER + 0.002 - v.home.y, LINE - v.home.z]; v.end = [spot(5) - v.home.x, v.to[1], v.to[2]]; });
      st.low = st.spr.filter(v => !v.part && v.p.y === 0 && Math.abs(v.home.x) < 0.33); // those in front keep their heads down, so the line-up is easy to see
      st.gone = x => { [0, 1].forEach(k => x.drawImage(st.o.pieceTex([VEG.carrot, VEG.cucumber][k], 0, 'scared'), -100 + k * 56, -52, 104, 104)); x.strokeStyle = '#8a7a90'; x.lineWidth = 6; x.setLineDash([9, 9]); x.beginPath(); x.ellipse(60, 4, 25, 38, 0, 0, 7); x.stroke(); };
    },
    update(st, t, dt, snap) {
      if (t >= this.topFrom) { seated(); snores(st, t); K.chef.pose(napPose(t), t, dt, snap); return 0; }
      seated();
      // ---- the chef ----
      const h = hand(t), slow = seg(t, 6.8, 10.2), hold = 1 - seg(t, NOD + 0.45, NOD + 0.95);
      const puzzled = seg(t, 4.8, 5.05) - seg(t, 5.95, 6.3), down = dip(h, 0.2 + slow * 0.25);
      let turn = h.x * 1.6; if (t > 4.95 && t < 6.1) turn = lerp(0.4, -0.55, seg(t, 5.15, 5.45) - seg(t, 5.75, 6.05));
      turn *= seg(t, 1.2, 1.7);
      const p = sitUp(t, 1 - 0.35 * slow, 0, t > 4.75 && t < 6 ? 'wide' : t > 8.95 ? 'sleep' : 'awake');
      p.head = [-0.3 + slow * 0.2 + 0.2 * slow * Math.max(0, Math.sin((t - 8.3) * 2.6)), turn, puzzled * 0.22];
      // right hand: rests on the counter, then hovers over the row. Left hand: scratches his head while he's puzzled, otherwise rests.
      const up = seg(t, 1.2, 1.8) - seg(t, 10.3, 10.85), scratch = Math.max(1 - seg(t, 0.9, 1.5), puzzled);
      p.right = V(-0.27, 0.96, -1.0).lerp(V(h.x - 0.03, 1.15 - smooth(down) * 0.06 - slow * 0.01, -0.87), up); if (t < NOD) p.right.y += Math.sin(clamp(up, 0, 1) * Math.PI) * 0.05;
      p.left = V(lerp(0.27, 0.12, seg(t, NOD, NOD + 0.8)), 0.96, -1.0).lerp(K.chef.B.Head.getWorldPosition(V(0, 0, 0)).add(V(0.17, 0.11 + Math.sin(t * 15) * 0.012, -0.03)), scratch); p.hold = hold; p.lean = 0.08;
      if (t > NOD) { const q = seg(t, NOD, NOD + 1.5); p.time = lerp(17.87, 16.4, q); p.sleep = q > 0.6; p.face = 'sleep'; p.head = [lerp(-0.1 + 0.2 * Math.max(0, Math.sin((NOD - 8.3) * 2.6)), NAP_HEAD[0] * 2, q), lerp(turn, NAP_HEAD[1] * 2, q), NAP_HEAD[2] * 2 * q]; if (q >= 1) Object.assign(p, napPose(t)); }
      // ---- the row ----
      st.row.forEach((v, k) => {
        if (t < 1.75) { const j = hops(t, 0.55 + k * 0.09, 1.15 + k * 0.09, [0, 0, 0], v.to, 2, 0.05); act(st, v, { ...j, mood: 'scared' }); return; }
        if (t > OFF) { rest(v); return; }
        const br = Math.sin(t * 3 + k * 2) * 0.012, away = HOME + (k ? k * 0.06 : 0.4);
        if (t > away) { const j = hops(t, away, away + 0.75, k ? v.to : v.end, [0, 0, 0], 2, 0.05); act(st, v, { ...j, mood: k ? 'hope' : 'scared' }); return; }
        const times = k ? [FIRST[k], AGAIN[k - 1]] : [FIRST[0], FIRST[5]];
        const c = times.reduce((m, a) => Math.max(m, seg(t, a - 0.16, a) - seg(t, a + 0.1, a + 0.35)), 0), up = times.reduce((m, a) => Math.max(m, seg(t, a + 0.1, a + 0.3) - seg(t, a + 0.5, a + 0.8)), 0);
        const deep = k === 2 ? 0.34 : 0.2, a = { x: v.to[0], y: v.to[1], z: v.to[2], sx: 1 + c * deep * 0.6 - up * 0.05, sy: 1 - c * deep + up * 0.09 + br, mood: c > 0.3 && k ? 'squeeze' : 'scared' };
        if (k && t > THERE) { const s = seg(t, THERE, THERE + 0.2) - seg(t, 6.0, 6.4); if (s > 0.3) a.mood = 'shock'; if (k === 4) a.rot = 0.16 * s; } // budged up by the newcomer
        if (!k) { // the carrot
          if (t > RUN && t < THERE) {
            const j = hops(t, RUN, THERE, [0, 0, 0], [spot(5) - spot(0), 0, 0], 6, 0.035), z = seg(t, RUN, RUN + 0.22) - seg(t, THERE - 0.24, THERE);
            Object.assign(a, { x: a.x + j.x, y: a.y + j.y, z: a.z + (BEHIND - LINE) * z, sx: j.sx, sy: j.sy, rot: -0.22 * z, mood: 'hope' });
          } else if (t >= THERE) {
            const proud = seg(t, AGAIN[0], AGAIN[3]), sag = seg(t, SAG, SAG + 0.4);
            const ask = t > 10.85 && t < 11.55 ? Math.abs(Math.sin((t - 10.85) / 0.35 * Math.PI)) * 0.03 : 0; // "and me?"
            a.x = v.end[0]; a.y += ask; a.mood = sag > 0.4 ? 'scared' : 'happy'; a.sy += 0.07 + proud * 0.08 - sag * 0.3; a.sx += -0.03 + sag * 0.1; a.rot = 0.12 * sag;
          } else a.mood = t > 2.2 ? 'hope' : 'scared';
        }
        act(st, v, a);
      });
      const crouch = seg(t, 1.1, 1.5) - seg(t, 12.1, 12.5);
      st.low.forEach((v, k) => { if (t > 12.5) rest(v); else act(st, v, { sx: 1 + crouch * 0.12, sy: 1 - crouch * 0.4 + Math.sin(t * 3 + k * 2) * 0.012, mood: 'scared' }); });
      // ---- once ----
      if (t > 0.1) st.once('gone', () => think('gone', st.gone, byHead(0.2), 1.7, 0.3));
      [...FIRST, ...AGAIN].forEach((a, i) => { if (t > a) st.once('n' + i, () => { const f = [523, 587, 659, 784, 880, 1047, 587, 523, 440, 392][i]; window.Sfx && Sfx.tone(f, f, 0.18, 'triangle', i > 5 ? 0.07 : 0.1); }); });
      if (t > RUN) st.once('run', () => sfx('patter')); if (t > RUN + 0.7) st.once('run2', () => sfx('patter'));
      if (t > 4.85) st.once('q', () => { K.bubble('?', byHead(0.3), 1.6, 0.22); sfx('mumble'); });
      if (t > 5.3) st.once('note', () => K.bubble('\u266A', over(st.row[0], 0.13).add(V(-0.02, 0, 0)), 1.2, 0.09));
      if (t > 8.3) st.once('sheep', () => think('sheep', sheep, byHead(0.17), 2.2, 0.26));
      if (t > 10.9) snores(st, t);
      K.chef.pose(p, t, dt, snap); return 0;
    },
    end() { },
  };
})();
