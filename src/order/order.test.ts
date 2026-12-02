import { describe, expect, it } from 'vitest';
import { getSet } from '../data/menu';
import { Cart, Selection } from './cart';
import { formatTime, localTime, statusAt } from './hours';
import { buildMessage, formatPhoneMY, validateOrder, whatsappUrl } from './whatsapp';
import type { WeeklyHours } from '../data/business';

describe('cart', () => {
  it('adds, merges, totals and removes', () => {
    const c = new Cart();
    c.add(getSet('ayam', 'B'));
    c.add(getSet('talapia', 'D'), 2);
    c.add(getSet('ayam', 'B'));
    expect(c.count).toBe(4);
    expect(c.totalRM).toBe(12 * 2 + 21 * 2);
    c.remove('ayam-B');
    expect(c.totalRM).toBe(42);
    c.setQty('talapia-D', 0);
    expect(c.items).toHaveLength(0);
  });

  it('selection keeps the set letter when the protein changes (§5.1)', () => {
    const s = new Selection();
    s.setCode('D');
    s.setProtein('talapia');
    expect(s.set.id).toBe('talapia-D');
    expect(s.set.priceRM).toBe(21);
  });
});

describe('WhatsApp message (§6.8)', () => {
  const lines = [
    { set: getSet('ayam', 'B'), qty: 1 },
    { set: getSet('talapia', 'D'), qty: 2 },
  ];

  it('matches the spec example exactly', () => {
    const msg = buildMessage(lines, { name: 'Aiman', method: 'takeaway', note: 'sambal asing' });
    expect(msg).toBe(
      [
        'Salam Ayam Gepuk Monster! Saya nak order:',
        '',
        '1x Set B Ayam Gepuk + Telur — RM12',
        '2x Set D Talapia + Paru Crispy — RM42',
        '',
        'Jumlah: RM54',
        'Cara: Bungkus',
        'Nama: Aiman',
        'Nota: sambal asing',
        '',
        '(Order dari laman web)',
      ].join('\n'),
    );
  });

  it('drops the Nota line when empty and flattens newlines', () => {
    const msg = buildMessage(lines, { name: ' Siti\nAminah ', method: 'dineIn', note: '  ' });
    expect(msg).not.toContain('Nota:');
    expect(msg).toContain('Nama: Siti Aminah');
    expect(msg).toContain('Cara: Makan di kedai');
  });

  it('adds the Tahap pedas line after Cara when chosen', () => {
    const msg = buildMessage(lines, { name: 'Aiman', method: 'takeaway', note: '', spice: 'extra' });
    expect(msg).toContain('Cara: Bungkus\nTahap pedas: Extra Spicy\nNama: Aiman');
  });

  it('builds an encoded wa.me link', () => {
    expect(whatsappUrl('+60 12-345 6789', 'a & b\nc')).toBe('https://wa.me/60123456789?text=a%20%26%20b%0Ac');
    expect(whatsappUrl('60123456789')).toBe('https://wa.me/60123456789');
  });

  it('formats Malaysian mobile numbers for display', () => {
    expect(formatPhoneMY('60139391839')).toBe('013-939 1839');
    expect(formatPhoneMY('+60 11-1234 5678')).toBe('011-1234 5678');
    expect(formatPhoneMY('6531234567')).toBe('6531234567');
  });

  it('validates name and empty cart', () => {
    expect(validateOrder([], { name: '', method: 'takeaway', note: '' })).toEqual(['empty', 'name']);
    expect(validateOrder(lines, { name: 'A', method: 'takeaway', note: '' })).toEqual([]);
  });
});

describe('hours in Malaysia time (§6.9, §12)', () => {
  // Example: 17:00–00:30 every day, closed Isnin (Monday).
  const shift = [{ open: 17 * 60, close: 30 }];
  const hours: WeeklyHours = [shift, [], shift, shift, shift, shift, shift];

  it('reads the KL wall clock whatever the visitor time zone', () => {
    // 2026-12-01T10:00Z is Tuesday 18:00 in KL (UTC+8).
    const t = localTime(new Date('2026-12-01T10:00:00Z'), 'Asia/Kuala_Lumpur');
    expect(t).toEqual({ day: 2, minutes: 18 * 60 });
  });

  it('is open in the evening and just past midnight', () => {
    expect(statusAt({ day: 2, minutes: 18 * 60 }, hours).open).toBe(true);
    expect(statusAt({ day: 3, minutes: 15 }, hours).open).toBe(true); // Tue shift running into Wed
  });

  it('is closed on the off day, and says when it reopens', () => {
    // Monday 20:00: closed; Sunday's shift ended 00:30 Monday.
    expect(statusAt({ day: 1, minutes: 20 * 60 }, hours)).toEqual({ open: false, nextDay: 2, nextMinutes: 17 * 60 });
    expect(statusAt({ day: 1, minutes: 10 }, hours).open).toBe(true); // Sunday night spill-over
  });

  it('is closed in the afternoon, reopening the same day', () => {
    expect(statusAt({ day: 4, minutes: 12 * 60 }, hours)).toEqual({ open: false, nextDay: 4, nextMinutes: 17 * 60 });
  });

  it('formats times', () => {
    expect(formatTime(30)).toBe('00:30');
    expect(formatTime(17 * 60 + 5)).toBe('17:05');
  });
});
