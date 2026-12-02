/**
 * Build-time HTML from data (no DOM): the full menu table for no-JS visitors
 * (§8.3) and the Restaurant JSON-LD (§6.11). Used by vite.config.ts.
 */
import { copy } from '../copy';
import { getSet, MENU, priceRange, PROTEINS, SET_ADDON, SET_CODES } from './menu';
import { business } from './business';
import { formatTime } from '../order/hours';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * A set's add-on is the same for every protein (SET_ADDON), so it is named once
 * in the row header and each cell is just a price. Repeating the full set name
 * ("Ayam Gepuk + Kangkung Crispy") in all 24 cells wrapped to 4–5 lines a cell
 * on phones; the row + column headers still give every price its full context.
 */
export function menuTableHtml(): string {
  const head = PROTEINS.map((p) => `<th scope="col" data-protein="${p}">${esc(copy.menu.proteins[p].tab)}</th>`).join('');
  const rows = SET_CODES.map((c) => {
    const addon = SET_ADDON[c];
    const cells = PROTEINS.map((p) => `<td class="menu-price">${esc(copy.menu.price(getSet(p, c).priceRM))}</td>`).join('');
    const label = addon ? copy.menu.addons[addon] : copy.menu.addonNone;
    return `<tr><th scope="row">${esc(copy.menu.setChip(c))}<span class="menu-addon">${esc(label)}</span></th>${cells}</tr>`;
  }).join('');
  return `<table class="menu-table"><caption>${esc(copy.menu.tableCaption)}</caption><thead><tr><th scope="col">${esc(copy.menu.tableHeadSet)}</th>${head}</tr></thead><tbody>${rows}</tbody></table>`;
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function jsonLd(): Record<string, unknown> {
  const { min, max } = priceRange();
  const url = `https://${business.domain}/`;
  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: copy.brand.name,
    url,
    image: `${url}brand/og-1200x630.jpg`,
    telephone: `+${business.whatsappNumber}`,
    address: { '@type': 'PostalAddress', streetAddress: business.address, addressCountry: 'MY' },
    ...(business.geo ? { geo: { '@type': 'GeoCoordinates', latitude: business.geo.lat, longitude: business.geo.lng } } : {}),
    ...(business.hours
      ? {
          openingHoursSpecification: business.hours.flatMap((shifts, d) =>
            shifts.map((s) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS[d], opens: formatTime(s.open), closes: formatTime(s.close) })),
          ),
        }
      : {}),
    servesCuisine: ['Malay', 'Indonesian'],
    priceRange: `RM${min}–RM${max}`,
    hasMenu: {
      '@type': 'Menu',
      hasMenuSection: PROTEINS.map((p) => ({
        '@type': 'MenuSection',
        name: copy.menu.proteins[p].tab,
        hasMenuItem: MENU.filter((s) => s.protein === p).map((s) => ({
          '@type': 'MenuItem',
          name: `${copy.menu.setChip(s.code)} ${s.name}`,
          description: copy.menu.included,
          offers: { '@type': 'Offer', price: s.priceRM.toFixed(2), priceCurrency: 'MYR' },
        })),
      })),
    },
  };
}

/** Resolve "social.tiktok" style paths on `business` (strings only). */
export function businessAt(path: string): string {
  let node: unknown = business;
  for (const k of path.split('.')) node = (node as Record<string, unknown> | null)?.[k];
  if (typeof node !== 'string') throw new Error(`business: "${path}" is not a string`);
  return node;
}
