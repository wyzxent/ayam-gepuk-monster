// Kitchen QA (SPEC §5.6), against the real page:
//   1. 50 random selections (tabs + chips, real clicks) at 50–400 ms; within 3 s of the last
//      click the plate must match the selection (shown === target === menu.ts set).
//   2. Leaving the menu mid-cook and coming back shows the finished plate (rule 8).
//   3. Every one of the 24 sets is cooked from Set A of its protein and screenshotted
//      for visual review into test-results/kitchen/.
// Usage: node scripts/qa-kitchen.mjs [baseUrl=http://localhost:5173]
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const base = (process.argv[2] ?? 'http://localhost:5173').replace(/\/$/, '');
const PROTEINS = ['ayam', 'talapia', 'keli'];
const CODES = 'ABCDEFGH'.split('');
const ADDON = { A: null, B: 'telur', C: 'bayam', D: 'paru', E: 'kobis', F: 'inoki', G: 'kangkung', H: 'cendawan' };

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
await page.goto(`${base}/?freeze&force3d`, { waitUntil: 'load' });
await page.waitForSelector('#gl.is-ready', { timeout: 90_000 });
await page.waitForFunction(() => window.__gepuk?.loaded(), null, { timeout: 120_000 }); // all models + clips in
await page.evaluate(() => document.getElementById('menu').scrollIntoView());
await page.waitForTimeout(2500);

const state = () => page.evaluate(() => ({ k: window.__gepuk.kitchen(), protein: window.__gepuk.selection.protein, code: window.__gepuk.selection.code }));
const select = async (protein, code) => {
  await page.click(`[role=tab][data-protein=${protein}]`);
  await page.click(`[role=radio][data-code=${code}]`);
};
const failures = [];
const check = (label, s) => {
  const want = { protein: s.protein, addon: ADDON[s.code] };
  const ok = s.k && !s.k.busy && s.k.shown.protein === want.protein && s.k.shown.addon === want.addon && s.k.target.protein === want.protein;
  if (!ok) failures.push(`${label}: wanted ${JSON.stringify(want)}, kitchen ${JSON.stringify(s.k)}`);
  return ok;
};

// 1. Rapid clicks
const first = await state();
if (!first.k?.active) failures.push(`kitchen not active at the menu: ${JSON.stringify(first.k)}`);
for (let i = 0; i < 50; i++) {
  if (Math.random() < 0.5) await page.click(`[role=tab][data-protein=${PROTEINS[Math.floor(Math.random() * 3)]}]`);
  else await page.click(`[role=radio][data-code=${CODES[Math.floor(Math.random() * 8)]}]`);
  await page.waitForTimeout(50 + Math.random() * 350);
}
await page.waitForTimeout(3000);
console.log(check('50 rapid clicks', await state()) ? '✓ rapid clicks settle within 3 s' : '✗ rapid clicks');

// 2. Leave mid-cook, come back
await select('keli', 'H');
await page.waitForTimeout(400);
await page.evaluate(() => window.__gepuk.scrollToVh(500));
await page.waitForTimeout(400);
await page.evaluate(() => document.getElementById('menu').scrollIntoView());
await page.waitForTimeout(300);
console.log(check('leave mid-cook', await state()) ? '✓ leaving mid-cook shows the finished plate' : '✗ leave mid-cook');

// 3. All 24 sets, each cooked from Set A
mkdirSync('test-results/kitchen', { recursive: true });
await page.addStyleTag({ content: '.lil-gui, canvas:not(#gl) { display: none !important; }' });
for (const p of PROTEINS) {
  for (const c of CODES) {
    await select(p, 'A');
    await page.waitForTimeout(3000);
    await select(p, c);
    await page.waitForTimeout(3000);
    check(`${p}-${c}`, await state());
    await page.screenshot({ path: `test-results/kitchen/${p}-${c}.png` });
  }
}
console.log('✓ 24 plates screenshotted → test-results/kitchen/');
await browser.close();

if (failures.length) {
  console.error(`✗ kitchen QA: ${failures.length} failure(s)\n  ${failures.join('\n  ')}`);
  process.exit(1);
}
console.log('✓ kitchen QA passed');
