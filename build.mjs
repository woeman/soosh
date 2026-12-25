// Puts the source files together into one page: index.html. No minifying.
import { readFileSync, writeFileSync, existsSync } from 'fs';
const r = f => (existsSync(f) ? readFileSync(f, 'utf8') : '');
let html = r('src/shell.html');
const parts = { STYLE: 'src/style.css', LOGIC: ['src/levels.js', 'src/logic.js'], ART: 'src/art.js', GAME: 'src/game.js', KITCHEN: 'src/kitchen.js', SCENES: 'src/scenes.js' };
for (const [k, f] of Object.entries(parts)) html = html.replace(`/*@@${k}@@*/`, () => [].concat(f).map(r).join('\n'));
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
