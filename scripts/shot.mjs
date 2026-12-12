import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--headless=new', '--no-sandbox'] });
const p = await b.newPage(); await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
p.on('console', m => m.type()==='error' && console.log('CONSOLE', m.text())); p.on('pageerror', e => console.log('PAGEERR', e.message));
await p.goto('http://localhost:4182/', { waitUntil: 'networkidle0' });
const steps = process.argv.slice(2);
let i=0;
for (const s of steps) { if (s.startsWith('click:')) { await p.click(s.slice(6)); await new Promise(r=>setTimeout(r,300)); } else if (s.startsWith('shot')) { await p.screenshot({ path: `/tmp/dk_${i++}.png`, fullPage: s==='shotfull' }); } }
await b.close();
