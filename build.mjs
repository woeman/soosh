// Puts the source files together into one page: index.html. No minifying.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'fs';
const r = f => (existsSync(f) ? readFileSync(f, 'utf8') : '');
let html = r('src/shell.html');
const parts = { STYLE: 'src/style.css', LOGIC: ['src/levels.js', 'src/logic.js', 'src/daily-boards.js', 'src/daily.js'], ART: 'src/art.js', GAME: ['src/sfx-match.js', 'src/sfx-escape.js', 'src/sfx.js', 'src/game.js'], BEDS: 'src/beds.js', GARDEN: 'src/garden.js', KITCHEN: 'src/kitchen.js', SCENES: ['src/scenes.js', 'src/stories/stage.js', ...readdirSync('src/stories').filter(f => /^\d.*\.js$/.test(f)).sort().map(f => 'src/stories/' + f)] };
// the characters: cast.js first, then one file per veg
const cast = ['cast.js', ...readdirSync('src/cast').filter(f => /^\d.*\.js$/.test(f)).sort()].map(f => r('src/cast/' + f)).join('\n');
html = html.replace('/*@@CAST@@*/', () => cast);
// the lifelike look goes on top of the drawn one
html = html.replace('/*@@PRODUCE@@*/', () => ['lifekit', 'lifehand'].map(f => r(`src/${f}.js`)).join('\n') + '\n' + r('src/produce.js')).replace('/*@@LANTERN@@*/', () => r('src/lantern.css'));
for (const [k, f] of Object.entries(parts)) html = html.replace(`/*@@${k}@@*/`, () => [].concat(f).map(r).join('\n'));
// the tracks that are really there, so the game never asks for one that isn't
html = html.replace('/*@@TRACKS@@*/[]', () => JSON.stringify(readdirSync('music').filter(f => f.endsWith('.mp3')).sort()));
writeFileSync('index.html', html);
console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
