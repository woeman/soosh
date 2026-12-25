// A table for one AI player: opens Soosh in a headless browser and lets the player look and touch from the shell.
//   node tests/crowd/table.mjs open 9001 [390x844] [page address] &
//   node tests/crowd/table.mjs 9001 tap 195 600       (each command prints what to look at next)
// Game time only moves while a command runs, so a slow machine never makes the game look slow.
import { createServer } from 'http';
import { createRequire } from 'module';
import { readFileSync, existsSync, mkdirSync } from 'fs';
import { extname, join, normalize } from 'path';

const [first, ...rest] = process.argv.slice(2);
if (first !== 'open') {
  const r = await fetch(`http://127.0.0.1:${first}/do`, { method: 'POST', body: JSON.stringify(rest) });
  console.log(await r.text());
  process.exit(0);
}

const port = +rest[0], [vw, vh] = (rest[1] || '390x844').split('x').map(Number), root = new URL('../../', import.meta.url).pathname;
const out = `/tmp/crowd/${port}`; mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };

// the clock the page sees: frames, timers and performance.now all move together when __step is called
function fakeClock() {
  let now = 1000, id = 1; const frames = new Map(), timers = new Map(), realTimeout = window.setTimeout.bind(window);
  performance.now = () => now;
  window.requestAnimationFrame = f => { frames.set(id, f); return id++; };
  window.cancelAnimationFrame = i => frames.delete(i);
  window.setTimeout = (f, ms = 0, ...a) => { timers.set(id, { at: now + ms, f, a }); return id++; };
  window.clearTimeout = i => timers.delete(i);
  window.__draw3d = false;
  const breathe = () => new Promise(r => realTimeout(r, 0));
  window.__step = async (ms, dt = 40) => {
    for (const end = now + ms; now < end;) {
      now += dt; if (now + dt >= end) window.__draw3d = true; // the kitchen is only drawn just before someone looks
      for (const [i, t] of [...timers]) if (t.at <= now) { timers.delete(i); t.f(...t.a); }
      const fs = [...frames.values()]; frames.clear(); fs.forEach(f => f(now));
      await breathe();
    }
    window.__draw3d = false;
  };
}

const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
const touch = vw < 900 || vh < 520;
const page = await browser.newPage({ viewport: { width: vw, height: vh }, hasTouch: touch, isMobile: touch });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
await page.addInitScript(fakeClock);
await page.route(/fonts\.(googleapis|gstatic)\.com/, r => {
  const f = '/tmp/fonts/' + (r.request().url().includes('css2') ? 'f.css' : r.request().url().split('/').pop());
  return existsSync(f) ? r.fulfill({ body: readFileSync(f), contentType: f.endsWith('css') ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' } }) : r.abort();
});

let shots = 0;
const look = async () => { const f = `${out}/${String(++shots).padStart(3, '0')}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 80 }); return f; };
const step = ms => page.evaluate(m => window.__step(m), ms);
// after a touch, let the game run until the board is calm again
async function calm(max = 9000) {
  await step(400);
  for (let t = 0; t < max && await page.evaluate(() => window.Off.busy || (window.Scenes && window.Scenes.active)); t += 400) {
    if (await page.evaluate(() => window.Scenes && window.Scenes.active || !document.querySelector('#card').hidden)) break; // scenes and cards are worth looking at
    await step(400);
  }
  await step(240);
}
const KEYS = { space: ' ', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', esc: 'Escape', enter: 'Enter' };
const does = {
  look: async () => step(80),
  wait: async s => step(Math.min(60, +s) * 1000),
  tap: async (x, y) => { await page.mouse.click(+x, +y); await calm(); },
  drag: async (x, y, x2, y2) => { await page.mouse.move(+x, +y); await page.mouse.down(); await page.mouse.move((+x + +x2) / 2, (+y + +y2) / 2, { steps: 3 }); await page.mouse.move(+x2, +y2, { steps: 3 }); await page.mouse.up(); await calm(); },
  key: async (...ks) => { for (const k of ks) { await page.keyboard.press(KEYS[k] || k); await step(120); } await calm(); },
  // holds a key down for some seconds, e.g. to turn the camera
  hold: async (k, s) => { await page.keyboard.down(KEYS[k] || k); await step(+s * 1000); await page.keyboard.up(KEYS[k] || k); },
  js: true, // js <code>: for whoever sets the table, not for players
  reload: async () => { await page.reload(); await ready(); },
};
async function ready() {
  await page.waitForFunction(() => window.Scenes && window.Off, null, { polling: 200, timeout: 60000 });
  await page.evaluate(async () => { let up = false; window.Scenes.loading.then(() => (up = true)); while (!up) await window.__step(80); const { R } = window.Scenes._three(); if (R && !R.lazy) { const r = R.render.bind(R); R.lazy = true; R.render = (...a) => { if (window.__draw3d) r(...a); }; } });
  await step(1500);
}
const server = createServer(async (q, s) => {
  if (q.method === 'POST') {
    let body = ''; for await (const c of q) body += c;
    let [cmd, ...args] = JSON.parse(body), lines = [];
    try {
      if (cmd === 'close') { s.end('closed'); await browser.close(); process.exit(0); }
      if (cmd === 'film') { // film <seconds between pictures> <how many> <command ...>: watch what happens after a touch
        const [gap, n, c, ...a] = args;
        const run = c === 'tap' ? page.mouse.click(+a[0], +a[1]) : c === 'drag' ? (async () => { await page.mouse.move(+a[0], +a[1]); await page.mouse.down(); await page.mouse.move(+a[2], +a[3], { steps: 5 }); await page.mouse.up(); })() : c === 'key' ? page.keyboard.press(KEYS[a[0]] || a[0]) : null;
        await run;
        for (let k = 0; k < Math.min(8, +n); k++) { await step(+gap * 1000); lines.push('picture: ' + await look()); }
      } else if (!does[cmd]) lines.push('commands: look | tap x y | drag x y x2 y2 | key k... | hold k seconds | wait seconds | film gap count [tap|drag|key ...] | reload | close');
      else if (cmd === 'js') { const v = await page.evaluate(args[0]); await step(80); lines.push(JSON.stringify(v) + '', 'picture: ' + await look()); }
      else { await does[cmd](...args); lines.push('picture: ' + await look()); }
    } catch (e) { lines.push('table trouble: ' + e.message.split('\n')[0]); }
    if (errors.length) lines.push('script errors: ' + errors.splice(0).join(' | '));
    return s.end(lines.join('\n'));
  }
  const f = join(root, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/\/$/, '/index.html'));
  if (!existsSync(f)) { s.statusCode = 404; return s.end(); }
  s.setHeader('content-type', TYPES[extname(f)] || 'application/octet-stream'); s.end(readFileSync(f));
}).listen(port, '127.0.0.1');
await page.goto(rest[2] || `http://127.0.0.1:${port}/`);
await ready();
console.log('ready', await look());
