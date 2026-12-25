// Dresses the real game in each prototype look: node art-prototypes/build.mjs. Writes one page per look next to this file.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, copyFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
const here = dirname(fileURLToPath(import.meta.url)), root = join(here, '..'), r = f => readFileSync(join(root, f), 'utf8');
const LOOKS = { lantern: ['Lantern Light', 'Baloo+2:wght@500;700;800'], felt: ['Felt Theatre', 'Sniglet:wght@400;800'], print: ['The Great Soy Wave', 'Potta+One'], giant: ['Mountain Chef', 'Berkshire+Swash'] };
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('not found in the game: ' + a.slice(0, 70)); return s.replace(a, () => b); };
let game = r('src/game.js');
// the few places where the game draws its own backdrop
game = swap(game, "walnut.src = 'models/walnut.webp';", '');
game = swap(game, 'const putBoard = b => {', 'const putBoard = b => { return;');
game = swap(game, 'let b; [bgCanvas, b] = sheet(); paintCounter(b, 0, 0, W, H); putBoard(b);', 'let b; [bgCanvas, b] = sheet(); if (hud.hidden === false) Skin.putBoard(b, surf, bx0, by0, cs);');
game = swap(game, "} else { ctx.fillStyle = '#3a2018'; if (sx || sy) ctx.fillRect(0, 0, W, H); ctx.drawImage(bgCanvas, sx, sy, W, H); }", "} else { if (!$('#title').hidden || hudAway()) { Skin.title(ctx, W, H, clock, dpr); return; } Skin.world(ctx, W, H, clock, dpr); ctx.drawImage(bgCanvas, sx, sy, W, H); }");
game = swap(game, '  function draw(dt) {', "  const hudAway = () => $('#hud').hidden;\n  function draw(dt) {");
game = swap(game, '    drawPopups(dt);\n  }', '    Skin.shine(ctx, dt);\n    drawPopups(dt);\n  }');
game = swap(game, '    escapers.push({', '    Skin.flare(px, py, cs * 1.3);\n    escapers.push({');
game = swap(game, 'px Fredoka, sans-serif`', 'px ${Skin.look.font}, Fredoka, sans-serif`');
game = swap(game, "live = kitchen() && !titleMode;", "live = !titleMode;"); // the chef is in the painting, so leave him the same room
game = swap(game, "    if (live) {\n      [bgLive, b] = sheet();", "    if (false) {\n      [bgLive, b] = sheet();");
game = swap(game, "i.src = 'models/chef-portrait.webp'", "i.src = `art/${Skin.id}-chef.webp`");
game = swap(game, "const SAVE_KEY = 'soosh-v1';", "const SAVE_KEY = 'soosh-art-prototypes';");
game = swap(game, '  toTitle();\n  requestAnimationFrame(frame);', "  Skin.ready.then(() => { document.body.classList.add('ready'); toTitle(); requestAnimationFrame(frame); }, () => { document.body.textContent = 'The pictures did not load. Please reload the page.'; });");
const cast = ['cast.js', ...readdirSync(join(root, 'src/cast')).filter(f => /^\d.*\.js$/.test(f)).sort()].map(f => r('src/cast/' + f)).join('\n');
for (const [id, [name, font]] of Object.entries(LOOKS)) {
  let h = r('src/shell.html');
  h = swap(h, '<html lang="en">', `<html lang="en" data-art="${id}">`);
  h = swap(h, '<title>Soosh</title>', `<title>Soosh: ${name}</title>`);
  h = swap(h, '<link rel="manifest" href="manifest.webmanifest">\n', '');
  h = h.replace(/<link rel="(icon|apple-touch-icon)"[^\n]*\n/g, '').replace('family=Fredoka:wght@400;500;600;700', `family=${font}&family=Fredoka:wght@400;500;600;700`);
  h = h.replace(/<script type="importmap">.*?<\/script>\n/, '').replace(/<script type="module">[\s\S]*?<\/script>\n/, '');
  h = swap(h, '<a class="after-hours-entry" href="after-hours/index.html">Soosh: After Hours</a>', '<a class="after-hours-entry" href="index.html">All four styles</a>');
  h = h.replace(/\s*<label class="toggle"><input type="checkbox" id="liveOn" checked>/, '\n      <label class="toggle" hidden><input type="checkbox" id="liveOn" checked>');
  h = swap(h, '/*@@STYLE@@*/', r('src/style.css') + '\n' + r('art-prototypes/src/skin.css'));
  h = swap(h, '/*@@LOGIC@@*/', r('src/logic.js')); h = swap(h, '/*@@ART@@*/', r('src/art.js'));
  h = swap(h, '/*@@CAST@@*/', cast + '\n' + r('art-prototypes/src/skin.js')); h = swap(h, '/*@@GAME@@*/', game);
  writeFileSync(join(here, id + '.html'), h);
}
console.log(Object.keys(LOOKS).map(k => k + '.html').join(' '));
