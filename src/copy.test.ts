/**
 * Every visible string comes from copy.ts (A7). index.html carries only
 * %copy:path% tokens; this checks each one resolves (the build would fail
 * otherwise, this just fails faster) and spot-checks §6 wording.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { copy, copyAt } from './copy';

const html = readFileSync(fileURLToPath(new URL('../index.html', import.meta.url)), 'utf8');
const tokens = [...html.matchAll(/%copy:([\w.]+)%/g)].map((m) => m[1]!);

describe('copy', () => {
  it('index.html uses copy tokens', () => {
    expect(tokens.length).toBeGreaterThan(40);
  });

  it.each([...new Set(tokens)])('token %s resolves to a string', (path) => {
    expect(copyAt(path)).toEqual(expect.any(String));
  });

  it('rejects unknown paths', () => {
    expect(() => copyAt('hero.nope')).toThrow();
    expect(() => copyAt('menu.setName')).toThrow(); // a function, not a string
  });

  it('matches §6 for the strings with a fixed format', () => {
    expect(copy.meta.title).toBe('Ayam Gepuk Monster — Pedas Padu, Confirm Berapi!');
    expect(copy.menu.addButton(12)).toBe('Tambah ke order · RM12');
    expect(copy.menu.addedToast(3)).toBe('Masuk! 3 set dalam order.');
    expect(copy.order.lineItem(2, 'D', 'Talapia + Paru Crispy', 42)).toBe('2× Set D · Talapia + Paru Crispy — RM42');
    expect(copy.order.whatsapp.line(1, 'B', 'Ayam Gepuk + Telur', 12)).toBe('1x Set B Ayam Gepuk + Telur — RM12');
    expect(copy.order.total(54)).toBe('Jumlah: RM54');
  });

  it('holds no halal claim (A12)', () => {
    expect(JSON.stringify(copy).toLowerCase()).not.toContain('halal');
  });
});
