// Reversal QA (SPEC §4.5): 50 sample points over the story (0–860vh), rendered scrolling
// down then up; each pair must differ by ≤ 0.5% of pixels. Menu untouched (rule 22).
// Usage: node scripts/qa-reversal.mjs [baseUrl=http://localhost:5173] [maxVh=860]
import { mkdirSync, writeFileSync } from 'node:fs';
import pixelmatch from 'pixelmatch';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const base = (process.argv[2] ?? 'http://localhost:5173').replace(/\/$/, '');
const maxVh = Number(process.argv[3] ?? 860);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
await page.goto(`${base}/?freeze&force3d`, { waitUntil: 'load' });
await page.waitForSelector('#gl.is-ready', { timeout: 90_000 });
await page.waitForFunction(() => window.__gepuk?.loaded(), null, { timeout: 120_000 }); // all models + clips in
await page.waitForTimeout(2500);
// UI transitions (nav frosting, meter fade) are time-based polish, not story state: freeze them.
await page.addStyleTag({ content: '.lil-gui, canvas:not(#gl) { display: none !important; } *, *::before, *::after { transition: none !important; }' });

const points = Array.from({ length: 50 }, (_, i) => Math.round((i / 49) * maxVh * 10) / 10);
const shoot = async (vh) => {
  await page.evaluate((v) => window.__gepuk.scrollToVh(v), vh);
  await page.waitForTimeout(250);
  return PNG.sync.read(await page.screenshot());
};

const down = [];
for (const vh of points) down.push(await shoot(vh));
let worst = 0;
let worstVh = 0;
const fails = [];
mkdirSync('test-results/reversal', { recursive: true });
for (let i = points.length - 1; i >= 0; i--) {
  const up = await shoot(points[i]);
  const a = down[i];
  const diff = new PNG({ width: a.width, height: a.height });
  const n = pixelmatch(a.data, up.data, diff.data, a.width, a.height, { threshold: 0.1 });
  const pct = (n / (a.width * a.height)) * 100;
  if (pct > worst) [worst, worstVh] = [pct, points[i]];
  if (pct > 0.5) {
    fails.push(`${points[i]}vh: ${pct.toFixed(3)}%`);
    writeFileSync(`test-results/reversal/diff-${points[i]}.png`, PNG.sync.write(diff));
  }
}
await browser.close();
console.log(`reversal: ${points.length} points 0–${maxVh}vh, worst ${worst.toFixed(3)}% at ${worstVh}vh`);
if (fails.length) {
  console.error(`✗ ${fails.length} frame(s) over 0.5%:\n  ${fails.join('\n  ')}\n  diffs in test-results/reversal/`);
  process.exit(1);
}
console.log('✓ reversal test passed');
