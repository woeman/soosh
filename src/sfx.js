/* ===== Sound effects, all made in code: nothing to download. =====
   This file has the instruments and the small everyday sounds. The match sounds are in sfx-match.js and the escapes in sfx-escape.js.
   Every note is written in C D E G A, so any of them can ring together. key() then moves them all to suit the tune that is playing. */
const makeSfx = on => {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const PENT = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];
  const MOST = 56; // notes at once. Past this new ones are dropped, so a huge cascade can't choke a phone
  let ac = null, master = null, room = null, hiss = null, live = 0, most = MOST, shift = 1;
  const ok = () => on() && ac;
  function wake() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    try { attach(new (window.AudioContext || window.webkitAudioContext)()); } catch (e) { ac = null; }
  }
  // Split from wake so the tests can render sounds to a file with an OfflineAudioContext.
  function attach(ctx, limit = MOST) {
    ac = ctx; live = 0; most = limit;
    master = ac.createGain(); master.gain.value = 0.55;
    const soft = ac.createDynamicsCompressor(); soft.threshold.value = -16; soft.ratio.value = 5; master.connect(soft); soft.connect(ac.destination);
    // one shared burst of noise, reused by every puff and rustle
    hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
    // the kitchen's own echo: short and woody
    const n = Math.ceil(ac.sampleRate * 0.7), ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let low = 0; for (let i = 0; i < n; i++) { low += (Math.random() * 2 - 1 - low) * 0.35; d[i] = low * Math.pow(1 - i / n, 3.2); } }
    room = ac.createConvolver(); room.buffer = ir; const back = ac.createGain(); back.gain.value = 0.5; room.connect(back); back.connect(master);
  }
  // Where a sound goes: `pan` -1 (left) to 1 (right), `wet` 0 to 1 is how much of it echoes round the kitchen.
  function out(node, src, o) {
    let last = node;
    if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); node.connect(p); last = p; }
    last.connect(master);
    if (o.wet) { const w = ac.createGain(); w.gain.value = o.wet; last.connect(w); w.connect(room); }
    live++; src.onended = () => { live--; };
  }
  function tone(f0, f1, dur, type = 'sine', vol = 0.3, delay = 0, o = {}) {
    if (!ok() || live >= most) return;
    const t = ac.currentTime + delay, s = ac.createOscillator(), g = ac.createGain(), up = Math.min(o.attack || 0.012, dur * 0.5);
    f0 *= shift; f1 *= shift;
    s.type = type; s.frequency.setValueAtTime(f0, t); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(g); out(g, s, o); s.start(t); s.stop(t + dur + 0.05);
  }
  function noise(dur, f0, f1, vol = 0.25, delay = 0, q = 1, o = {}) {
    if (!ok() || live >= most) return;
    const t = ac.currentTime + delay, s = ac.createBufferSource(); s.buffer = hiss; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(o.attack || 0.02, dur * 0.5)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); out(g, s, o); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.02);
  }
  // A wooden bar struck with a soft beater. `hard` 0 to 1 brings out the click and the high ring.
  function mallet(f, vol = 0.2, delay = 0, o = {}) {
    const hard = o.hard == null ? 0.4 : o.hard, len = o.len || clamp(260 / f, 0.18, 0.75);
    tone(f, f, len, 'sine', vol, delay, { ...o, attack: 0.004 });
    tone(f * 3.93, f * 3.93, len * 0.32, 'sine', vol * 0.32 * hard, delay, { pan: o.pan, attack: 0.002 });
    noise(0.02, 2400, 1100, vol * 0.5 * hard, delay, 1, { pan: o.pan, attack: 0.002 });
  }
  // A small bell: slow to fade, with the slightly off-key overtone that makes it a bell.
  function bell(f, vol = 0.12, delay = 0, o = {}) {
    const len = o.len || 0.8;
    tone(f, f, len, 'sine', vol, delay, { wet: 0.35, ...o, attack: 0.003 });
    tone(f * 2.76, f * 2.76, len * 0.4, 'sine', vol * 0.22, delay, { pan: o.pan, attack: 0.002 });
  }
  const kit = { PENT, clamp, now: () => (ac ? ac.currentTime : 0), tone, noise, mallet, bell };
  // Escapes leave some notes free, so in a big clear the match and its specials are always heard.
  const leaving = (spare, f) => (...a) => { const was = most; most -= spare; f(...a); most = was; };
  const quietKit = { ...kit, ...Object.fromEntries(Object.entries({ tone, noise, mallet, bell }).map(([k, f]) => [k, leaving(24, f)])) };
  return {
    wake, attach, tone, noise, mallet, bell, busy: () => live, key: (semitones = 0) => { shift = Math.pow(2, semitones / 12); },
  select: () => { tone(700, 1100, 0.09, 'sine', 0.2); },
  swap: () => { tone(380, 520, 0.12, 'triangle', 0.18); },
  nope: () => { tone(300, 240, 0.11, 'square', 0.07); tone(280, 200, 0.13, 'square', 0.07, 0.12); },
  // each piece let go is a wooden tock plus a little bell note that climbs with the cascade
  pop: (chain, k) => { const f = PENT[clamp(chain * 2 + (k % 4), 0, PENT.length - 1)]; tone(f * 0.5, f * 0.32, 0.07, 'triangle', 0.2); tone(f, f * 1.01, 0.3, 'sine', 0.12, 0.012); tone(f * 2, f * 2.01, 0.16, 'sine', 0.035, 0.012); noise(0.03, 2600, 1200, 0.09, 0, 1); },
  yay: () => { const f = 820 + Math.random() * 520; tone(f, f * 1.7, 0.09, 'triangle', 0.07, 0.05); tone(f * 1.5, f * 2.1, 0.1, 'triangle', 0.05, 0.15); },
  roll: () => { noise(0.45, 400, 2400, 0.18, 0, 0.8); tone(220, 440, 0.4, 'triangle', 0.08); },
  puff: () => { noise(0.35, 1800, 300, 0.25, 0, 0.6); tone(160, 70, 0.3, 'sine', 0.3); },
  fish: () => { [0, 1, 2, 3, 4].forEach(k => tone(660 * Math.pow(1.19, k), 900 * Math.pow(1.19, k), 0.12, 'sine', 0.12, k * 0.06)); },
  make: () => { tone(880, 1760, 0.18, 'triangle', 0.14); tone(1320, 2000, 0.2, 'sine', 0.08, 0.05); },
  crack: () => { noise(0.12, 3000, 1500, 0.15, 0, 2); },
  land: () => { tone(200, 140, 0.05, 'sine', 0.05); },
  win: () => { [0, 2, 4, 5, 7, 9].forEach((k, i) => tone(PENT[k], PENT[k] * 1.01, 0.25, 'triangle', 0.16, i * 0.09)); },
  lose: () => { [5, 3, 1].forEach((k, i) => tone(PENT[k], PENT[k] * 0.97, 0.3, 'triangle', 0.14, i * 0.16)); },
  step: () => { noise(0.06, 500, 300, 0.08, 0, 2); },
  door: () => { tone(120, 90, 0.6, 'sawtooth', 0.04); noise(0.8, 900, 300, 0.12, 0.1, 0.5); },
  cold: () => { noise(1.2, 3000, 800, 0.12, 0, 0.4); },
  tok: () => { tone(620, 380, 0.06, 'triangle', 0.16); noise(0.04, 1500, 900, 0.12, 0, 2); },
  ding: () => { tone(1568, 1560, 0.9, 'sine', 0.22); tone(3136, 3130, 0.5, 'sine', 0.06); },
  shing: () => { noise(0.25, 6000, 9000, 0.12, 0, 3); },
  // a soft snore: a rumble going in, then a whistle going out
  snore: (k = 1) => { for (let j = 0; j < 9; j++) noise(0.09, 190 + j * 9, 130, (0.1 + j * 0.012) * k, j * 0.1, 2.2); noise(1.1, 700, 1500, 0.045 * k, 1.35, 3); tone(1150, 820, 0.9, 'sine', 0.012 * k, 1.45); },
  mumble: () => { [0, 0.16, 0.3, 0.52].forEach((d, j) => { tone(150 - j * 9, 120 - j * 6, 0.13, 'sawtooth', 0.035, d); noise(0.1, 420, 260, 0.06, d, 2.5); }); },
  // the sleepy hand: a ticklish giggle, a sleeve sliding along the board, a big soft flop
  tickle: (k = 1) => { [0, 0.09, 0.19, 0.28, 0.4].slice(0, 2 + k).forEach((d, j) => { tone(250 + (j % 2) * 55, 205, 0.08, 'triangle', 0.13, d); noise(0.06, 900, 500, 0.035, d, 2); }); },
  slide: () => { noise(0.34, 600, 1500, 0.09, 0, 0.7); },
  flop: () => { tone(120, 58, 0.26, 'sine', 0.3); noise(0.16, 420, 150, 0.2, 0, 0.7); },
  melt: () => { noise(0.5, 2400, 5200, 0.06, 0, 0.7); [0, 0.07, 0.15].forEach((d, j) => tone(620 + j * 190, 900 + j * 220, 0.09, 'sine', 0.07, d)); },
  hush: () => { noise(0.5, 5200, 3400, 0.05, 0, 0.8); },
  splash: () => { noise(0.25, 900, 2600, 0.1, 0, 1.2); },
  thump: (k = 1) => { tone(130, 46, 0.22, 'sine', 0.3 * k); noise(0.08, 700, 200, 0.14 * k, 0, 0.8); },
  patter: () => { [0, 0.07, 0.14].forEach((d, j) => tone(950 + j * 130, 700, 0.04, 'triangle', 0.05, d)); },
  snort: () => { noise(0.25, 300, 120, 0.3, 0, 2); tone(140, 90, 0.2, 'sawtooth', 0.08); },
  eep: () => { tone(1300, 1900, 0.08, 'sine', 0.08); },
    ...matchSounds(kit), // from here on these replace the plain ones above
    ...escapeSounds(quietKit),
  };
};
