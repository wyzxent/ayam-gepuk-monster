// Brand exports (SPEC §9.1, §9.8 #13):
//   art/logo/logo-upscaled-4k.png → clean sticker cutout → public/brand/
//     logo-nav.webp (208 px tall: 2× for the ~100 px nav badge), logo-512.webp, logo-sign.webp (signboard texture),
//     favicon-32.png, icon-192.png, icon-512.png, apple-touch-icon.png (180, on arang)
// Stand-ins for the hand-traced SVG set (§9.1 steps 2–3), which still needs doing.
// Usage: node scripts/brand.mjs
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const SRC = 'art/logo/logo-upscaled-4k.png';
const OUT = 'public/brand';
const ARANG = { r: 14, g: 11, b: 10, alpha: 1 };
const WHITE = 150; // a channel above this on all three = the sticker's white die-cut line
mkdirSync(OUT, { recursive: true });

/**
 * The logo is a die-cut sticker: a continuous thin white outline around the
 * whole design, on black. Flood-fill from the image edges through everything
 * that is not white; the outline stops it. What it reaches (black background,
 * smoky haze, stray flecks) goes fully transparent; then only the region
 * connected to the centre is kept. The old AI cutout (logo-cutout-4k.png)
 * left ~8% semi-transparent grey haze and an opaque black block that read as
 * a dirty shadow on the dark site.
 */
async function stickerCutout(src) {
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const N = W * info.height;
  const out = new Uint8Array(N); // 1 = transparent
  const q = new Int32Array(N);
  const flood = (seeds, ok) => {
    let head = 0;
    let tail = 0;
    const push = (i) => {
      if (ok(i)) q[tail++] = i;
    };
    seeds.forEach(push);
    while (head < tail) {
      const i = q[head++];
      const x = i % W;
      if (x > 0) push(i - 1);
      if (x < W - 1) push(i + 1);
      if (i >= W) push(i - W);
      if (i < N - W) push(i + W);
    }
  };
  const white = (i) => data[i * 3] > WHITE && data[i * 3 + 1] > WHITE && data[i * 3 + 2] > WHITE;
  const edges = [];
  for (let x = 0; x < W; x++) edges.push(x, N - W + x);
  for (let y = 0; y < info.height; y++) edges.push(y * W, y * W + W - 1);
  flood(edges, (i) => (out[i] || white(i) ? false : (out[i] = 1)));
  const keep = new Uint8Array(N);
  flood([(info.height >> 1) * W + (W >> 1)], (i) => (out[i] || keep[i] ? false : (keep[i] = 1)));

  const rgba = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) {
    rgba[i * 4] = data[i * 3];
    rgba[i * 4 + 1] = data[i * 3 + 1];
    rgba[i * 4 + 2] = data[i * 3 + 2];
    rgba[i * 4 + 3] = keep[i] ? 255 : 0; // downscaling to every export anti-aliases the edge
  }
  return sharp(rgba, { raw: { width: W, height: info.height, channels: 4 } }).png().toBuffer();
}

const trimmed = await sharp(await stickerCutout(SRC)).trim({ threshold: 1 }).png().toBuffer();
const meta = await sharp(trimmed).metadata();
console.log(`trimmed logo ${meta.width}×${meta.height}`);

const nav = await sharp(trimmed).resize({ height: 208 }).webp({ quality: 88 }).toFile(`${OUT}/logo-nav.webp`);
console.log(`logo-nav.webp ${nav.width}×${nav.height}`);
await sharp(trimmed).resize({ height: 512 }).webp({ quality: 88 }).toFile(`${OUT}/logo-512.webp`);
await sharp(trimmed).resize({ width: 1024, height: 1024, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 85 }).toFile(`${OUT}/logo-sign.webp`);

const square = (size, bg) =>
  sharp(trimmed).resize({ width: size, height: size, fit: 'contain', background: bg ?? { r: 0, g: 0, b: 0, alpha: 0 } });
await square(32).png().toFile(`${OUT}/favicon-32.png`);
await square(192).png({ palette: true }).toFile(`${OUT}/icon-192.png`);
await square(512).png({ palette: true }).toFile(`${OUT}/icon-512.png`);
await sharp(await square(150, ARANG).png().toBuffer())
  .extend({ top: 15, bottom: 15, left: 15, right: 15, background: ARANG })
  .png({ palette: true })
  .toFile(`${OUT}/apple-touch-icon.png`);
console.log('brand exports → public/brand/');
