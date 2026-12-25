// Opens Soosh for a pretend player: serves the repo, and gives the page a clock that only moves when __step is called.
import { createServer } from 'http';
import { createRequire } from 'module';
import { readFileSync, existsSync } from 'fs';
import { extname, join, normalize } from 'path';

const root = new URL('../../', import.meta.url).pathname;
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
  window.__step = async (ms, dt = 40, blind) => {
    for (const end = now + ms; now < end;) {
      now += dt; if (now + dt >= end && !blind) window.__draw3d = true; // the kitchen is only drawn just before someone looks
      for (const [i, t] of [...timers]) if (t.at <= now) { timers.delete(i); t.f(...t.a); }
      const fs = [...frames.values()]; frames.clear(); fs.forEach(f => f(now));
      await breathe();
    }
    window.__draw3d = false;
  };
}

// answers requests for the game's own files
export function serve(port, extra) {
  return new Promise(done => {
    const s = createServer(async (q, r) => {
      if (extra && await extra(q, r)) return;
      const f = join(root, normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)).replace(/\/$/, '/index.html'));
      if (!existsSync(f)) { r.statusCode = 404; return r.end(); }
      r.setHeader('content-type', TYPES[extname(f)] || 'application/octet-stream'); r.end(readFileSync(f));
    }).listen(port, '127.0.0.1', () => done(s));
  });
}

export async function openPage(vw, vh) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const touch = vw < 900 || vh < 520;
  const page = await browser.newPage({ viewport: { width: vw, height: vh }, hasTouch: touch, isMobile: touch });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|404/.test(m.text())) errors.push(m.text()); }); // the game catches some of its own mistakes and logs them
  await page.addInitScript(fakeClock);
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => {
    const f = '/tmp/fonts/' + (r.request().url().includes('css2') ? 'f.css' : r.request().url().split('/').pop());
    return existsSync(f) ? r.fulfill({ body: readFileSync(f), contentType: f.endsWith('css') ? 'text/css' : 'font/woff2', headers: { 'access-control-allow-origin': '*' } }) : r.abort();
  });
  const step = (...a) => page.evaluate(a => window.__step(...a), a);
  async function ready() {
    await page.waitForFunction(() => window.Scenes && window.Off, null, { polling: 200, timeout: 60000 });
    await page.evaluate(async () => { let up = false; window.Scenes.loading.then(() => (up = true)); while (!up) await window.__step(80); const { R } = window.Scenes._three(); if (R && !R.lazy) { const r = R.render.bind(R); R.lazy = true; R.render = (...a) => { if (window.__draw3d) r(...a); }; } });
    await step(1500);
  }
  return { browser, page, errors, step, ready };
}
