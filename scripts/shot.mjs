// Dev helper: node scripts/shot.mjs <steps...>  (needs `npm run preview` on 4182)
// steps: click:<selector>  type:<selector>=<text>  shot | shotfull
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--headless=new', '--no-sandbox'] });
const p = await b.newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
p.on('pageerror', (e) => console.log('PAGEERR', e.message));
await p.goto('http://localhost:4182/', { waitUntil: 'networkidle0' });
let i = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
for (const s of process.argv.slice(2)) {
  if (process.env.DEBUG) console.log('step', s);
  if (s.startsWith('click:')) { const sel = s.slice(6); await p.$eval(sel, (el) => el.scrollIntoView({ block: 'center' })); await p.click(sel); await wait(300); }
  else if (s.startsWith('type:')) { const a = s.slice(5), k = a.lastIndexOf('='), sel = a.slice(0, k), txt = a.slice(k + 1); await p.$eval(sel, (el) => el.scrollIntoView({ block: 'center' })); await p.$eval(sel, (el) => { el.focus(); el.select(); }); await p.type(sel, txt); }
  else if (s.startsWith('shot')) await p.screenshot({ path: `/tmp/dk_${i++}.png`, fullPage: s === 'shotfull' });
}
await b.close();
