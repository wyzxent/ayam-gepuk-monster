// Real food photos (README "Before launch" step 3, A11):
//   Images/*.jpeg (owner's phone photos) → art/food/ayam-{set}.png (2400×1792, 4:3)
// then `npm run assets:food` makes the shipped sizes.
//
// Usage: node scripts/import-food-photos.mjs && npm run assets:food
//
// Only sets with a photo are replaced; the rest (Ayam D, all Talapia and Keli) keep their
// generated images. The generated PNG a photo replaces is kept once in art/food/generated/.
// Portrait photos are fitted whole over a blurred fill rather than cropped, so the plate stays in frame.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const SRC = 'Images';
const OUT = 'art/food';
const BACKUP = 'art/food/generated';
const W = 2400;
const H = 1792;

/** Set id → photo file. Set letters per src/data/menu.ts SET_ADDON. */
const PHOTOS = {
  'ayam-A': 'Ayam.jpeg',
  'ayam-B': 'Ayam Telur.jpeg',
  'ayam-C': 'Ayam Bayam.jpeg',
  // ayam-D (paru): no photo yet
  'ayam-E': 'Ayam Kobis .jpeg',
  'ayam-F': 'Ayam Enoki.jpeg',
  'ayam-G': 'Ayam Kangkung.jpeg',
  'ayam-H': 'Ayam Cendawan.jpeg',
};

mkdirSync(BACKUP, { recursive: true });

for (const [id, file] of Object.entries(PHOTOS)) {
  const src = join(SRC, file);
  const out = join(OUT, `${id}.png`);
  const backup = join(BACKUP, `${id}.png`);
  if (existsSync(out) && !existsSync(backup)) copyFileSync(out, backup);

  const photo = sharp(src).rotate(); // honour EXIF orientation
  const { width, height } = await photo.metadata();
  const landscape = width / height >= 1.2;
  if (landscape) {
    await photo.resize(W, H, { fit: 'cover' }).png().toFile(out);
  } else {
    const fill = await sharp(src).rotate().resize(W, H, { fit: 'cover' }).blur(40).modulate({ brightness: 0.7 }).toBuffer();
    const fg = await sharp(src).rotate().resize(W, H, { fit: 'inside' }).toBuffer();
    await sharp(fill).composite([{ input: fg, gravity: 'centre' }]).png().toFile(out);
  }
  console.log(`${file} → ${out}${landscape ? '' : ' (fitted)'}`);
}
