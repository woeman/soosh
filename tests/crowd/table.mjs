// A table for one AI player: opens Soosh in a headless browser and lets the player look and touch from the shell.
//   node tests/crowd/table.mjs open 9001 [390x844] [page address] &
//   node tests/crowd/table.mjs 9001 tap 195 600       (each command prints what to look at next)
// Game time only moves while a command runs, so a slow machine never makes the game look slow.
import { mkdirSync } from 'fs';
import { serve, openPage } from './page.mjs';

const [first, ...rest] = process.argv.slice(2);
if (first !== 'open') {
  const r = await fetch(`http://127.0.0.1:${first}/do`, { method: 'POST', body: JSON.stringify(rest) });
  console.log(await r.text());
  process.exit(0);
}

const port = +rest[0], [vw, vh] = (rest[1] || '390x844').split('x').map(Number);
const out = `/tmp/crowd/${port}`; mkdirSync(out, { recursive: true });

const { browser, page, errors, step, ready } = await openPage(vw, vh);

let shots = 0;
const look = async () => { const f = `${out}/${String(++shots).padStart(3, '0')}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 80 }); return f; };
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
await serve(port, async (q, s) => {
  if (q.method !== 'POST') return false;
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
  s.end(lines.join('\n')); return true;
});
await page.goto(rest[2] || `http://127.0.0.1:${port}/`);
await ready();
console.log('ready', await look());
