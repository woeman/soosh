import { chromium } from 'playwright-core';
import Ch from '@sparticuz/chromium';
const [url, out, w = 1100, h = 760] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: await Ch.executablePath(), args: Ch.args, headless: true });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('pageerror', e => console.log('PAGEERROR', e.message));
await p.goto(url); await p.waitForTimeout(600);
await p.screenshot({ path: out }); await b.close();
