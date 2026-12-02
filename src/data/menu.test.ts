/**
 * Price test (SPEC §6.7): "A unit test checks all 24 prices against this table."
 *
 * EXPECTED below is the §6.7 table copied cell by cell, deliberately kept
 * independent of menu.ts. A second test re-reads the table from SPEC.md, so
 * if the spec is updated and menu.ts is not (or vice versa) this fails.
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { getSet, MENU, priceRange, PROTEINS, SET_ADDON, SET_CODES, type Protein, type SetCode } from './menu';

// | Set | Add-on | Ayam | Ikan Talapia | Keli Gepuk |  (SPEC §6.7)
const EXPECTED: Record<SetCode, { addon: string | null } & Record<Protein, [string, number]>> = {
  A: { addon: null,              ayam: ['Ayam Gepuk', 10],                   talapia: ['Talapia', 17],                   keli: ['Keli Gepuk', 12] },
  B: { addon: 'Telur',           ayam: ['Ayam Gepuk + Telur', 12],           talapia: ['Talapia + Telur', 19],           keli: ['Keli Gepuk + Telur', 14] },
  C: { addon: 'Bayam Crispy',    ayam: ['Ayam Gepuk + Bayam Crispy', 13],    talapia: ['Talapia + Bayam Crispy', 20],    keli: ['Keli Gepuk + Bayam Crispy', 15] },
  D: { addon: 'Paru Crispy',     ayam: ['Ayam Gepuk + Paru Crispy', 14],     talapia: ['Talapia + Paru Crispy', 21],     keli: ['Keli Gepuk + Paru Crispy', 16] },
  E: { addon: 'Kobis Goreng',    ayam: ['Ayam Gepuk + Kobis Goreng', 13],    talapia: ['Talapia + Kobis Goreng', 20],    keli: ['Keli Gepuk + Kobis Goreng', 15] },
  F: { addon: 'Inoki Crispy',    ayam: ['Ayam Gepuk + Inoki Crispy', 14],    talapia: ['Talapia + Inoki Crispy', 21],    keli: ['Keli Gepuk + Inoki Crispy', 16] },
  G: { addon: 'Kangkung Crispy', ayam: ['Ayam Gepuk + Kangkung Crispy', 13], talapia: ['Talapia + Kangkung Crispy', 20], keli: ['Keli Gepuk + Kangkung Crispy', 15] },
  H: { addon: 'Cendawan Crispy', ayam: ['Ayam Gepuk + Cendawan Crispy', 14], talapia: ['Talapia + Cendawan Crispy', 21], keli: ['Keli Gepuk + Cendawan Crispy', 16] },
};

const cells = SET_CODES.flatMap((code) =>
  PROTEINS.map((protein) => {
    const [name, price] = EXPECTED[code][protein];
    return { code, protein, name, price };
  }),
);

describe('menu.ts vs SPEC §6.7', () => {
  it('has exactly 24 sets, one per protein × set code', () => {
    expect(MENU).toHaveLength(24);
    expect(new Set(MENU.map((s) => s.id)).size).toBe(24);
  });

  it.each(cells)('$protein Set $code costs RM$price', ({ protein, code, price }) => {
    expect(getSet(protein, code).priceRM).toBe(price);
  });

  it.each(cells)('$protein Set $code is named "$name"', ({ protein, code, name }) => {
    expect(getSet(protein, code).name).toBe(name);
  });

  it('prices are whole ringgit', () => {
    for (const s of MENU) expect(Number.isInteger(s.priceRM)).toBe(true);
  });

  it('set letters map to the same add-on for every protein', () => {
    for (const s of MENU) expect(s.addon).toBe(SET_ADDON[s.code]);
    expect(SET_ADDON.A).toBeNull();
  });

  it('price range is RM10–RM21 (JSON-LD priceRange, "Dari RM10")', () => {
    expect(priceRange()).toEqual({ min: 10, max: 21 });
  });

  it('image stems follow food/{protein}-{set} (§9.9)', () => {
    expect(getSet('keli', 'H').image).toBe('food/keli-H');
  });

  it.each(MENU.map((s) => s.image))('%s has avif + webp at 480/800/1200 in public/', (stem) => {
    for (const w of [480, 800, 1200]) {
      for (const ext of ['avif', 'webp']) {
        expect(existsSync(fileURLToPath(new URL(`../../public/${stem}-${w}.${ext}`, import.meta.url)))).toBe(true);
      }
    }
  });

  it('is frozen so nothing mutates prices at runtime', () => {
    expect(Object.isFrozen(MENU)).toBe(true);
    expect(Object.isFrozen(MENU[0])).toBe(true);
  });
});

describe('test table vs SPEC.md', () => {
  const specPath = fileURLToPath(new URL('../../SPEC.md', import.meta.url));

  it.skipIf(!existsSync(specPath))('EXPECTED matches the §6.7 table in SPEC.md', () => {
    const spec = readFileSync(specPath, 'utf8');
    const section = spec.split('### 6.7')[1]?.split('\n### ')[0] ?? '';
    const rows = section
      .split('\n')
      .filter((l) => /^\|\s*[A-H]\s*\|/.test(l))
      .map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
    expect(rows).toHaveLength(8);

    const parseCell = (cell: string): [string, number] => {
      const m = /^(.+?)\s*·\s*RM(\d+)$/.exec(cell);
      if (!m) throw new Error(`unparseable cell: ${cell}`);
      return [m[1]!, Number(m[2])];
    };

    for (const [code, addon, ayam, talapia, keli] of rows as string[][]) {
      const exp = EXPECTED[code as SetCode];
      expect(exp.addon ?? '—').toBe(addon);
      expect(exp.ayam).toEqual(parseCell(ayam!));
      expect(exp.talapia).toEqual(parseCell(talapia!));
      expect(exp.keli).toEqual(parseCell(keli!));
    }
  });
});
