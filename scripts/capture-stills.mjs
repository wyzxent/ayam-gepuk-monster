// Captures the scene stills from the running 3D build (SPEC §7.4, §8.3, §9.8 #21):
//   public/stills/{id}-{960|1600|2400}.{avif|webp}   one per entry in src/core/stills.ts
//   public/brand/og-1200x630.jpg                     kitchen still + logo top-left (§6.11)
// Re-run whenever the 3D changes (e.g. after the real GLBs land).
//
// Usage: npm run dev (or preview) in one terminal, then
//   node scripts/capture-stills.mjs [baseUrl=http://localhost:5173]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { STILLS, STILL_WIDTHS } from '../src/core/stills.ts';

const base = (process.argv[2] ?? 'http://localhost:5173').replace(/\/$/, '');
mkdirSync('public/stills', { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1.5 });
let kitchenPng = null;

for (const s of STILLS) {
  await page.goto(`${base}/?freeze&force3d&tier=high&vh=${s.at}`, { waitUntil: 'load' });
  await page.waitForSelector('#gl.is-ready', { timeout: 90_000 });
  await page.waitForFunction(() => window.__gepuk?.loaded(), null, { timeout: 120_000 }); // all models + clips in
  await page.waitForTimeout(2500); // story + kitchen assets stream in behind the hero set
  await page.addStyleTag({ content: 'body > *:not(#gl) { visibility: hidden !important; } .lil-gui, canvas:not(#gl) { display: none !important; }' });
  await page.waitForTimeout(200);
  const png = await page.screenshot({ type: 'png' });
  if (s.id === 'kitchen') kitchenPng = png;
  for (const w of STILL_WIDTHS) {
    await sharp(png).resize({ width: w }).avif({ quality: 50, effort: 4 }).toFile(`public/stills/${s.id}-${w}.avif`);
    await sharp(png).resize({ width: w }).webp({ quality: 78 }).toFile(`public/stills/${s.id}-${w}.webp`);
  }
  console.log(`still ${s.id} @ ${s.at}vh`);
}
await browser.close();

if (kitchenPng) {
  const logo = await sharp('public/brand/logo-512.webp').resize({ height: 220 }).toBuffer();
  await sharp(kitchenPng)
    .resize({ width: 1200, height: 630, fit: 'cover', position: 'left' })
    .composite([{ input: logo, top: 32, left: 40 }])
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile('public/brand/og-1200x630.jpg');
  console.log('og-1200x630.jpg');
}
