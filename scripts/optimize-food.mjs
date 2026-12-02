// Food images (SPEC §9.6 exports, §9.9 "convert as part of M0"):
//   art/food/{protein}-{set}.png  (source, 2400×1792, not shipped)
//   → public/food/{protein}-{set}-{480|800|1200}.{avif|webp}
//
// Usage: node scripts/optimize-food.mjs
// Any PNG still sitting in public/food/ (older download-assets runs put them there) is moved to
// art/food/ first, so the multi-MB originals never reach dist/.
// Re-running skips outputs that are newer than their source.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const SRC = 'art/food';
const OUT = 'public/food';
const WIDTHS = [480, 800, 1200];
const FORMATS = {
  avif: (img) => img.avif({ quality: 50, effort: 4 }),
  webp: (img) => img.webp({ quality: 76 }),
};

mkdirSync(SRC, { recursive: true });
mkdirSync(OUT, { recursive: true });

for (const f of readdirSync(OUT).filter((f) => f.endsWith('.png'))) {
  const from = join(OUT, f);
  const to = join(SRC, f);
  if (existsSync(to)) {
    if (!readFileSync(to).equals(readFileSync(from))) throw new Error(`${to} differs from ${from}; resolve by hand`);
    unlinkSync(from); // identical duplicate (e.g. an old download-assets run)
    console.log(`removed duplicate ${from}`);
    continue;
  }
  renameSync(from, to);
  console.log(`moved ${from} → ${to}`);
}

const sources = readdirSync(SRC).filter((f) => /^(ayam|talapia|keli)-[A-H]\.png$/.test(f)).sort();
let written = 0;
let bytes = 0;
for (const file of sources) {
  const stem = file.replace(/\.png$/, '');
  const srcPath = join(SRC, file);
  const srcTime = statSync(srcPath).mtimeMs;
  for (const w of WIDTHS) {
    for (const [ext, encode] of Object.entries(FORMATS)) {
      const out = join(OUT, `${stem}-${w}.${ext}`);
      if (existsSync(out) && statSync(out).mtimeMs > srcTime) {
        bytes += statSync(out).size;
        continue;
      }
      await encode(sharp(srcPath).resize({ width: w })).toFile(out);
      bytes += statSync(out).size;
      written++;
    }
  }
}
console.log(`${sources.length} sources → ${written} files written; public/food total ${(bytes / 1048576).toFixed(1)} MB`);
