/**
 * Model contract (public/models/README.md, SPEC §9.10): every GLB that is
 * present must be a real glTF binary, carry the node names the code looks up,
 * and stay inside the size budgets. Catches an exporter or optimiser step
 * silently dropping empty anchor nodes (fire, slot_*, hand socket).
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ASSETS, type AssetKey } from './assets';

const pub = (f: string) => fileURLToPath(new URL(`../../public/${f}`, import.meta.url));

function nodeNames(file: string): Set<string> {
  const b = readFileSync(file);
  expect(b.toString('latin1', 0, 4)).toBe('glTF');
  const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as { nodes?: { name?: string }[] };
  return new Set((json.nodes ?? []).map((n) => n.name ?? ''));
}

/** §9.10 step 5 budgets (KB) for the top tier. */
const BUDGET_KB: Partial<Record<AssetKey, number>> = { monster: 1536, rooster: 1536, ayam: 150, talapia: 150, keli: 150 };

const present = (Object.keys(ASSETS) as AssetKey[]).filter((k) => existsSync(pub(ASSETS[k].file)));

describe.skipIf(present.length === 0)('public GLBs meet the contract', () => {
  it.each(present)('%s has its required nodes', (key) => {
    const entry = ASSETS[key] as { file: string; nodes?: readonly string[] };
    const names = nodeNames(pub(entry.file));
    for (const n of entry.nodes ?? []) expect(names, `${entry.file} lost node "${n}"`).toContain(n);
  });

  it.each(present.filter((k) => BUDGET_KB[k]))('%s is within its size budget', (key) => {
    const kb = statSync(pub(ASSETS[key].file)).size / 1024;
    expect(kb).toBeLessThanOrEqual(BUDGET_KB[key]!);
  });

  it('kitchen clips cover every Director beat', async () => {
    const { BEAT_SECONDS } = await import('../kitchen/director');
    const f = pub(ASSETS.kitchenAnims.file);
    if (!existsSync(f)) return;
    const b = readFileSync(f);
    const json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')) as { animations?: { name: string }[] };
    const clips = new Set((json.animations ?? []).map((a) => a.name));
    for (const beat of Object.keys(BEAT_SECONDS)) expect(clips, `kitchen.glb has no "${beat}" clip`).toContain(beat);
    expect(clips).toContain('kitchen_idle');
  });
});
