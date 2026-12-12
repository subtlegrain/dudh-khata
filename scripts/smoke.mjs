// Smoke test: real Chrome at 390×844 against `vite preview` on port 4182.
// Logs ६.५ L, sets a rate, checks the period total, reloads offline, checks it persisted.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const PORT = 4182;
const URL = `http://localhost:${PORT}/`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${msg}`); if (!cond) failed++; };

const server = spawn('node_modules/.bin/vite', ['preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe' });
server.stderr.on('data', (d) => process.stderr.write(d));
for (let i = 0; i < 50; i++) {
  try { if ((await fetch(URL)).ok) break; } catch { /* not up yet */ }
  await wait(200);
}

async function run(W, H, shots) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: W, height: H, deviceScaleFactor: 2 });
  const errors = [];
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

  ok((await text('main')).includes('आज डेरीमा कति लिटर दूध हाल्नुभयो?'), 'empty state teaches the first action');
  const shift = await page.evaluate(() => new Date().getHours() < 14 ? 'am' : 'pm');
  ok(await page.$eval(`[data-shift=${shift}]`, (b) => b.getAttribute('aria-pressed') === 'true'), `card picked from the clock (${shift})`);

  // Daily loop: type ६.५ in Devanagari digits and save.
  await type('#litres', '६.५');
  await click('[data-save]');
  ok((await text(`[data-shift=${shift}]`)).includes('६.५'), 'saved ६.५ L on today\'s card');
  ok(!!(await page.$('[data-saved-banner]')) && !(await page.$('[data-save]')), 'after saving: green banner replaces the button');
  await click('[data-step="+100"]');
  ok((await text('[data-save]')).includes('सच्याउनुहोस्'), 'changing the value brings back the सच्याउनुहोस् button');
  await click('[data-step="-100"]');
  ok(!!(await page.$('[data-saved-banner]')), 'back to the saved value: banner again');

  // Rate screen: no default rates, then set Rs 80/L.
  await click('[data-tab=rates]');
  ok((await text('h1')) === 'डेरीको दूधको भाउ', 'rate screen title');
  ok((await text('main')).includes('अहिलेसम्म कुनै भाउ टिपेको छैन'), 'no default rates shipped');
  ok(!(await page.$('[name=fatRate]')), 'fat/SNF hidden until enabled');
  await type('[name=perLitre]', '80');
  await click('[data-add-rate]');

  // Period total: 6.5 L × Rs 80 = Rs 520.
  await click('[data-tab=hisab]');
  ok(Number(await page.$eval('[data-expected]', (e) => e.getAttribute('data-expected'))) === 52000, 'period total is 52000 paisa');
  ok((await text('[data-expected]')) === 'रु ५२०', 'shows रु ५२०');
  await type('[name=paid]', '500');
  await click('[data-save-paid]');
  ok((await text('.diff')).includes('रु २० कम आयो'), 'difference highlighted: रु २० कम आयो');
  ok((await page.$$('[data-daytable] tbody tr')).length >= 1, 'day-by-day table present');
  // Clearing the payment removes it.
  await type('[name=paid]', '');
  await page.$eval('[name=paid]', (el) => { el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await click('[data-save-paid]');
  ok(!(await page.$('.diff')) && (await text('main')).includes('अझै टिपेको छैन'), 'clearing the payment removes it');
  await type('[name=paid]', '500');
  await click('[data-save-paid]');
  await wait(6200); // let the toast fade for clean screenshots
  await page.evaluate(() => window.scrollTo(0, 0));
  if (shots) await page.screenshot({ path: 'docs/hisab.png' });
  if (shots) {
    await page.$eval('[data-daytable]', (el) => el.scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: 'docs/table.png' });
  }

  await click('[data-share]');
  await page.waitForSelector('[data-share-text]');
  ok((await text('[data-share-text]')).includes('डेरीले दिनुपर्ने: रु ५२०'), 'share sheet shows plain-text summary');
  await page.keyboard.press('Escape');
  await wait(2800);

  await click('[data-tab=month]');
  await wait(300);
  if (shots) await page.screenshot({ path: 'docs/month.png' });
  await click('[data-tab=today]');
  await wait(300);
  await page.evaluate(() => window.scrollTo(0, 0));
  if (shots) await page.screenshot({ path: 'docs/screenshot.png' });

  // Offline reload.
  await page.setOfflineMode(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  await wait(300);
  ok((await text(`[data-shift=${shift}]`)).includes('६.५'), 'offline reload: ६.५ L still there');
  await click('[data-tab=hisab]');
  ok(Number(await page.$eval('[data-expected]', (e) => e.getAttribute('data-expected'))) === 52000, 'offline reload: period total still रु ५२०');
  await page.setOfflineMode(false);

  // Large text: a two-digit value must not be clipped in the litre box.
  await click('[data-tab=today]');
  await click('.chip');
  await type('#litres', '१२.५');
  const fits = await page.$eval('#litres', (el) => el.scrollWidth <= el.clientWidth + 1);
  ok(fits, `large text: १२.५ fits the litre box at ${W}px`);
  await page.screenshot({ path: `/tmp/dk-big-${W}.png` });

  ok(errors.length === 0, `zero console errors${errors.length ? ': ' + errors.join(' | ') : ''}`);
  await ctx.close();
}

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--headless=new', '--no-sandbox'] });
try {
  for (const [w, h, shots] of [[390, 844, true], [360, 800, false]]) {
    console.log(`\n— ${w}×${h} —`);
    await run(w, h, shots);
  }
} catch (e) {
  console.error(e);
  failed++;
} finally {
  await browser.close();
  server.kill();
}
console.log(failed ? `\n${failed} check(s) failed` : '\nsmoke: all checks passed');
process.exit(failed ? 1 : 0);
