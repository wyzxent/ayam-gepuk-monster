# Ayam Gepuk Monster

3D scroll-story site for the Ayam Gepuk Monster stall. The full brief is in
[SPEC.md](SPEC.md).

## Status

| Milestone | State |
|-----------|-------|
| M0 Images + character | Done: cleaned, Rigify-rigged models (3 tiers), story and kitchen clips, stall, reban, kampung (see [art/3d/CLEANUP.md](art/3d/CLEANUP.md)). Clips are a rough first pass that still needs polishing by hand. |
| M1 Skeleton | Done |
| M2 Hero + Transformation | Story, scrubbed rooster and Monster clips, reban debris, smoke swap, embers, Meter Pedas, shake. Reversal test passes 0–860vh. |
| M3 Kampung + Dapur | Distance-driven walk, follow camera, statements, stall, fire, signboard logo, hand-off to K0. Footfall dust, cat, sarongs and headband are not built yet. |
| M4 Monster Kitchen | Director, all sequences, rapid clicks, FX, menu panel (desktop and mobile). `qa:kitchen` passes. |
| M5 Order + Lokasi | Cart, WhatsApp builder, delivery links, hours with KL-time badge, embedded map (shown by default), JSON-LD |
| M6 Tiers + Mobile | Tier guess, runtime monitor, mobile framing, reduced motion. **Still needs a test on a real budget Android.** |
| M7 Fallback + Stills | Still capture, static journey, Mode ringan, no-JS menu and WhatsApp link, context-loss fallback |
| M8 Content + Polish | **Needs the owner:** §13 details, copy sign-off, real food photos. `build:release` blocks launch until the details are filled in. |

## Commands

```sh
npm install
npm run dev               # http://localhost:5173 (dev GUI top-right)
npm test                  # prices, copy, story maths, order/WhatsApp/hours, kitchen director
npm run build             # typecheck + production build → dist/
npm run build:release     # build + fail on any {{PLACEHOLDER}} or unapproved claim (§12)

npm run assets:download   # fetch §9.9/§9.10 images and raw models (skips existing)
npm run assets:food       # art/food/*.png → public/food/*-{480,800,1200}.{avif,webp}
npm run assets:photos     # Images/*.jpeg → art/food/ayam-*.png (real photos), then assets:food
npm run assets:brand      # logo cutout → nav logo, favicons, signboard texture
npm run assets:models     # art/3d/export/*.glb → public/models + public/anims (Meshopt + quantize)
npm run assets:stills     # (dev server running) scene stills + OG image from the 3D build

npm run qa:reversal       # (dev server running) §4.5: 50 points down vs up, ≤ 0.5% diff
npm run qa:kitchen        # (dev server running) §5.6: rapid clicks, leave mid-cook, 24 plates
```

QA and stills scripts take the base URL as an argument, defaulting to
`http://localhost:5173`.

## URL flags

| Flag | Effect |
|------|--------|
| `?vh=320` | Open at story position 320vh |
| `?freeze` | Idle time held at 0; exposes `window.__gepuk` for QA |
| `?tier=low` | Force a quality tier |
| `?force3d` | Skip the software-renderer fallback and the frame monitor (for QA) |
| `?lite` | Static fallback ("Mode ringan") |

## Before launch

1. Fill `src/data/business.ts` (§13). `npm run build:release` must pass.
2. The owner signs off the copy in `src/copy.ts`, including the build-time labels marked "Not in §6".
3. Real food photos go in `art/food/`, then run `assets:food` (A11).
4. After any Blender change: export to `art/3d/export/`, run `assets:models`, then `assets:stills`.
   The [model contract](public/models/README.md) is checked by `npm test`.
5. Trace the logo to SVG (§9.1). The PNG/WebP exports in `public/brand/` are stand-ins.
6. Save dated copies of the GSAP, Higgsfield and Tripo terms in `licenses/`.
