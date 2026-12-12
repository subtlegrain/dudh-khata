// Renders public/icon.svg to the PNG sizes Android needs. Run once: node scripts/icons.mjs
import { readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
const svg = readFileSync(new URL('../public/icon.svg', import.meta.url), 'utf8');
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--headless=new', '--no-sandbox'] });
const p = await b.newPage();
for (const [size, name, pad] of [[192, 'icon-192.png', 0], [512, 'icon-512.png', 0], [512, 'icon-maskable-512.png', 0.1], [180, 'apple-touch-icon.png', 0]]) {
  await p.setViewport({ width: size, height: size });
  const inner = pad ? svg.replace('rx="96"', 'rx="0"') : svg;
  await p.setContent(`<html><body style="margin:0;background:#2f5d3a"><div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center">${inner.replace('<svg ', `<svg width="${size * (1 - pad * 2)}" height="${size * (1 - pad * 2)}" `)}</div></body></html>`);
  await p.screenshot({ path: new URL(`../public/${name}`, import.meta.url).pathname, omitBackground: !pad && name !== 'apple-touch-icon.png' });
}
await b.close();
