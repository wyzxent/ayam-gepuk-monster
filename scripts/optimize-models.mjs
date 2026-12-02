// Size pass for the GLBs (SPEC §1 asset pipeline, §9.7 step 5, art/3d/CLEANUP.md "Still open"):
//   art/3d/export/models/*.glb → public/models/   dedup, prune, Meshopt + quantize
//   art/3d/export/anims/*.glb  → public/anims/    + resample (drops redundant keys)
// Blender exports go to art/3d/export/ (the untouched originals); re-run after every export.
// Textures stay JPEG: Blender's KTX2 (UASTC) came out larger here (CLEANUP.md).
//
// Usage: node scripts/optimize-models.mjs
import { readdirSync, statSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, resample } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

const kb = (p) => (statSync(p).size / 1024).toFixed(0);

for (const [src, dst, anims] of [
  ['art/3d/export/models', 'public/models', false],
  ['art/3d/export/anims', 'public/anims', true],
]) {
  for (const f of readdirSync(src).filter((f) => f.endsWith('.glb'))) {
    const doc = await io.read(`${src}/${f}`);
    const steps = [
      dedup(),
      ...(anims ? [resample()] : []),
      // keepLeaves: the empty anchor nodes (fire, slot_*, timun_sneak, sockets) are the code's contract.
      prune({ keepAttributes: true, keepLeaves: true }),
      meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
    ];
    await doc.transform(...steps);
    await io.write(`${dst}/${f}`, doc);
    console.log(`${dst}/${f}`.padEnd(34), `${kb(`${src}/${f}`).padStart(5)} KB → ${kb(`${dst}/${f}`).padStart(5)} KB`);
  }
}
