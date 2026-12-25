// Obstacle contest: builds a page that plays Logic.TRY_LEVELS instead of the real levels, with its own save.
// node contest/build.mjs <key> "<Name>" <out.html> [--lite]     (--lite leaves out the 3D kitchen, for quick tests)
import { readFileSync, writeFileSync } from 'fs';
const [key, name, out, ...flags] = process.argv.slice(2);
const r = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
let html = r('src/shell.html');
const must = (s, a, b) => { if (!s.includes(a)) throw new Error('contest build: could not find ' + a); return s.replace(a, () => b); };
let game = r('src/game.js');
game = must(game, 'const { Game, LEVELS, TYPES, SP } = Logic;', 'const { Game, TRY_LEVELS: LEVELS, TYPES, SP } = Logic;');
game = must(game, "'soosh-v1'", `'soosh-try-${key}'`);
const parts = { STYLE: r('src/style.css'), LOGIC: r('src/logic.js'), ART: r('src/art.js'), GAME: game, KITCHEN: r('src/kitchen.js'), SCENES: r('src/scenes.js') };
if (flags.includes('--lite')) html = html.replace(/<script type="module">[\s\S]*?<\/script>/, '');
for (const [k, v] of Object.entries(parts)) html = html.replace(`/*@@${k}@@*/`, () => v);
html = must(html, '<title>Soosh</title>', `<title>Soosh: ${name}</title>`);
html = html.replace('<link rel="manifest" href="manifest.webmanifest">\n', '');
html = html.replace(/<a class="after-hours-entry"[^>]*>.*?<\/a>/, `<a class="after-hours-entry" href="index.html">${name} · back to all three</a>`);
writeFileSync(out, html);
console.log(out, (html.length / 1024).toFixed(0) + ' KB');
