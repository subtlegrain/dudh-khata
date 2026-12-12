// Smoke test: real Chrome at 390×844 against `vite preview` on port 4182.
// Logs ६.५ L, sets a rate, checks the period total, reloads offline, checks it persisted.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const PORT = 4182;
const URL = `http://localhost:${PORT}/`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
let failed = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); if (!cond) failed++; };

const server = spawn('node_modules/.bin/vite', ['preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe' });
server.stderr.on('data', (d) => process.stderr.write(d));
for (let i = 0; i < 50; i++) {
  try { if ((await fetch(URL)).ok) break; } catch { /* not up yet */ }
  await wait(200);
}

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--headless=new', '--no-sandbox'] });
try {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));

  const ready = () => page.waitForSelector('main[data-ready="1"]');
  const text = (sel) => page.$eval(sel, (el) => el.textContent ?? '');
  const click = async (sel) => { await page.$eval(sel, (el) => el.scrollIntoView({ block: 'center' })); await page.click(sel); await wait(250); };
  const type = async (sel, v) => { await page.$eval(sel, (el) => { el.scrollIntoView({ block: 'center' }); el.focus(); el.select(); }); await page.type(sel, v); };
  mkdirSync('docs', { recursive: true });

  await page.goto(URL, { waitUntil: 'networkidle0' });
  await ready();
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller, { timeout: 15000 });
  ok(true, 'service worker active and controlling the page');

  ok((await text('main')).includes('आज कति लिटर दूध दियो?'), 'empty state teaches the first action');
  const shift = await page.evaluate(() => new Date().getHours() < 14 ? 'am' : 'pm');
  ok(await page.$eval(`[data-shift=${shift}]`, (b) => b.getAttribute('aria-pressed') === 'true'), `card picked from the clock (${shift})`);

  // Daily loop: type ६.५ in Devanagari digits and save.
  await type('#litres', '६.५');
  await click('[data-save]');
  ok((await text(`[data-shift=${shift}]`)).includes('६.५'), 'saved ६.५ L on today\'s card');

  // Rate screen: no default rates, then set Rs 80/L.
  await click('[data-tab=rates]');
  ok((await text('h1')) === 'आफ्नो डेरीको दर राख्नुहोस्', 'rate screen title');
  ok((await text('main')).includes('अहिलेसम्म कुनै दर राखेको छैन'), 'no default rates shipped');
  ok(!(await page.$('[name=fatRate]')), 'fat/SNF hidden until enabled');
  await type('[name=perLitre]', '80');
  await click('[data-add-rate]');

  // Period total: 6.5 L × Rs 80 = Rs 520.
  await click('[data-tab=hisab]');
  ok(Number(await page.$eval('[data-expected]', (e) => e.getAttribute('data-expected'))) === 52000, 'period total is 52000 paisa');
  ok((await text('[data-expected]')) === 'रु ५२०', 'shows रु ५२०');
  await type('[name=paid]', '500');
  await click('[data-save-paid]');
  ok((await text('.diff')).includes('रु २० कम दियो'), 'difference highlighted: रु २० कम दियो');
  await wait(2800); // let the toast fade for clean screenshots
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'docs/hisab.png' });

  await click('[data-share]');
  await page.waitForSelector('[data-share-text]');
  ok((await text('[data-share-text]')).includes('डेरीले दिनुपर्ने: रु ५२०'), 'share sheet shows plain-text summary');
  await page.keyboard.press('Escape');
  await wait(2800);

  await click('[data-tab=month]');
  await wait(300);
  await page.screenshot({ path: 'docs/month.png' });
  await click('[data-tab=today]');
  await wait(300);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'docs/screenshot.png' });

  // Offline reload.
  await page.setOfflineMode(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  await wait(300);
  ok((await text(`[data-shift=${shift}]`)).includes('६.५'), 'offline reload: ६.५ L still there');
  await click('[data-tab=hisab]');
  ok(Number(await page.$eval('[data-expected]', (e) => e.getAttribute('data-expected'))) === 52000, 'offline reload: period total still रु ५२०');
  await page.setOfflineMode(false);

  ok(errors.length === 0, `zero console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
} catch (e) {
  console.error(e);
  failed++;
} finally {
  await browser.close();
  server.kill();
}
console.log(failed ? `\n${failed} check(s) failed` : '\nsmoke: all checks passed');
process.exit(failed ? 1 : 0);
