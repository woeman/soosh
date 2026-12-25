// Renders the game's sound effects to WAV files and measures them, without playing anything.
//   node tests/sounds.mjs /tmp/sounds                      every sound in LIST below
//   node tests/sounds.mjs /tmp/sounds "Sfx.pop(2, 1, {})"  just this one, or any line of code, with at(seconds, fn) for timing
// Prints for each: length, peak, loudness while sounding (dB), loudest frequency, and the notes used at once.
import { createRequire } from 'module';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const [out = '/tmp/sounds', ...only] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const V = ['cucumber', 'carrot', 'avocado', 'radish', 'shiitake', 'lemon', 'eggplant'];
const LIST = {
  select: 'Sfx.select()', swap: 'Sfx.swap()', nope: 'Sfx.nope()', win: 'Sfx.win()', lose: 'Sfx.lose()',
  match3: 'match(3, 0)', match5: 'match(5, 0)', chain2: 'match(3, 1)', chain4: 'match(4, 3)',
  cascade: '[0, 1, 2, 3, 4].forEach(c => at(c * 0.75, () => match(3 + c, c)))',
  huge: 'match(24, 4)', settle3: 'Sfx.settle(3)', settle20: 'Sfx.settle(20)',
  makeRoller: 'Sfx.make({ s: 1, pan: 0 })', makePuff: 'Sfx.make({ s: 3, pan: 0 })', makeFish: 'Sfx.make({ s: 4, pan: 0 })',
  roll: 'Sfx.roll({ pan: 0 })', puff: 'Sfx.puff({ pan: 0, r: 1 })', bigPuff: 'Sfx.puff({ pan: 0, r: 2 })', fish: 'Sfx.fish({ pan: 0 })', crack: 'Sfx.crack({ pan: 0 })', crackLast: 'Sfx.crack({ pan: 0, last: true })',
  ...Object.fromEntries(V.flatMap((v, t) => [[v + 'Run', `Sfx.runOff(${t}, { pan: -0.3, side: -1, k: 0 })`], [v + 'Fly', `Sfx.flyUp(${t}, { pan: 0.2, k: 0 }); at(0.84, () => Sfx.counted(${t}, { pan: 0 }))`]])),
};
const jobs = only.length ? Object.fromEntries(only.map((c, i) => ['custom' + (i || ''), c])) : LIST;
const src = ['sfx-match', 'sfx-escape', 'sfx'].map(f => readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8')).join('\n');
const b = await chromium.launch(), p = await b.newPage();
p.on('pageerror', e => console.log('ERROR', e.message));
for (const [name, code] of Object.entries(jobs)) {
  const r = await p.evaluate(async ([src, code, cap]) => {
    const SEC = 6, RATE = 44100, ac = new OfflineAudioContext(2, SEC * RATE, RATE);
    const Sfx = new Function(src + '\nreturn makeSfx(() => true);')(); Sfx.attach(ac, cap);
    const LEAD = 0.5, waits = [], at = (s, f) => waits.push([s + LEAD, f]); // the compressor needs a moment before it settles
    // a whole match the way the game plays it: the thump, one pop per veg, and their escapes
    const match = (n, chain) => { Sfx.match({ n, chain, pan: 0 }); if (chain >= 2) Sfx.cheer(chain); for (let k = 0; k < n; k++) { const t = k % 7; Sfx.pop(chain, k, { pan: 0, t }); (k % 2 ? Sfx.flyUp : Sfx.runOff)(t, { pan: 0, side: 1, k }); } };
    let most = 0; at(0, () => { new Function('Sfx', 'at', 'match', code)(Sfx, (s, f) => { ac.suspend(Math.ceil((s + LEAD) * RATE / 128) * 128 / RATE).then(() => { f(); ac.resume(); }); }, match); most = Sfx.busy(); });
    waits.forEach(([s, f]) => ac.suspend(s).then(() => { f(); ac.resume(); }));
    const buf = await ac.startRendering(), from = LEAD * RATE, L = buf.getChannelData(0).subarray(from), R = buf.getChannelData(1).subarray(from);
    let peak = 0, last = 0, sum = 0, cnt = 0;
    for (let i = 0; i < L.length; i++) { const v = Math.max(Math.abs(L[i]), Math.abs(R[i])); if (v > peak) peak = v; if (v > 0.002) last = i; }
    for (let i = 0; i < last; i += 441) { let e = 0; for (let j = i; j < i + 441 && j < last; j++) e += L[j] * L[j] + R[j] * R[j]; e /= 882; if (e > 1e-6) { sum += e; cnt++; } }
    let best = 0, bf = 0; for (let f = 60; f < 9000; f *= 1.03) { let c = 0, s = 0; for (let i = 0; i < last; i += 2) { const w = 2 * Math.PI * f * i / RATE; c += L[i] * Math.cos(w); s += L[i] * Math.sin(w); } const m = c * c + s * s; if (m > best) { best = m; bf = f; } }
    const pcm = new Int16Array(last * 2); for (let i = 0; i < last; i++) { pcm[i * 2] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[i * 2 + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
    let bin = ''; const by = new Uint8Array(pcm.buffer); for (let i = 0; i < by.length; i += 32768) bin += String.fromCharCode(...by.subarray(i, i + 32768));
    return { peak, sec: last / RATE, db: 10 * Math.log10(sum / Math.max(1, cnt)), bf, voices: most, data: btoa(bin) };
  }, [src, code, +process.env.CAP || 1e9]); // CAP=56 for the limit the game uses
  const d = Buffer.from(r.data, 'base64'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
  writeFileSync(`${out}/${name}.wav`, Buffer.concat([h, d]));
  console.log(`${name.padEnd(14)} ${r.sec.toFixed(2)} s  peak ${r.peak.toFixed(2)}  ${r.db.toFixed(1)} dB  ${Math.round(r.bf)} Hz  ${r.voices} notes at the start`);
}
await b.close();
