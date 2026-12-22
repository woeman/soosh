// Draws the app icons in icons/ from the game's own art. Run: node tests/icons.mjs
import { chromium } from 'playwright-core';
import Ch from '@sparticuz/chromium';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const src = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const out = new URL('../icons/', import.meta.url);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM || await Ch.executablePath(), args: Ch.args, headless: true });
const p = await b.newPage();
await p.setContent('<!DOCTYPE html><html><body></body></html>');
await p.addScriptTag({ content: `${src('logic.js')}\n${src('art.js')}\nwindow.Art = Art;` });

// corner: rounded corners for icons shown as they are. The others are full squares, because the phone cuts the shape.
// size: how big the carrot is. A maskable icon must keep it inside the middle 80%.
const draw = ({ px, corner, size }) => {
  const c = document.createElement('canvas'); c.width = c.height = px;
  const x = c.getContext('2d');
  if (corner) { Art.rr(x, 0, 0, px, px, px * corner); x.clip(); }
  const g = x.createLinearGradient(0, 0, px, px);
  g.addColorStop(0, '#f3d6a4'); g.addColorStop(0.5, '#e8c086'); g.addColorStop(1, '#d9a866');
  x.fillStyle = g; x.fillRect(0, 0, px, px);
  x.strokeStyle = 'rgba(181,122,62,0.28)'; x.lineWidth = px * 0.012;
  for (let i = 0; i < 7; i++) {
    const y = px * (0.06 + i * 0.15);
    x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(px * 0.3, y + px * 0.05, px * 0.65, y - px * 0.05, px, y + px * 0.02); x.stroke();
  }
  x.translate(px / 2, px / 2);
  Art.piece(x, 1, 0, px * size, { mood: 'scared', t: 0.3, blink: 0, wob: 0, sweat: true });
  return c.toDataURL('image/png');
};
const icons = {
  'icon-192.png': { px: 192, corner: 0.22, size: 0.37 },
  'icon-512.png': { px: 512, corner: 0.22, size: 0.37 },
  'maskable-512.png': { px: 512, corner: 0, size: 0.29 },
  'apple-touch-icon.png': { px: 180, corner: 0, size: 0.35 },
};
mkdirSync(out, { recursive: true });
for (const [name, o] of Object.entries(icons)) {
  const url = await p.evaluate(draw, o);
  writeFileSync(new URL(name, out), Buffer.from(url.split(',')[1], 'base64'));
  console.log('icons/' + name);
}
await b.close();
