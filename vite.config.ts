/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import { copyAt } from './src/copy.ts';
import { businessAt, jsonLd, menuTableHtml } from './src/data/static.ts';

/**
 * Changes whenever any file in public/food changes. Food images are cached for a day
 * under fixed names (vercel.json), so their URLs carry this as ?v= to show new photos at once.
 */
const FOOD_VERSION = (() => {
  const hash = createHash('sha256');
  for (const f of readdirSync('public/food').sort()) hash.update(f).update(readFileSync(`public/food/${f}`));
  return hash.digest('hex').slice(0, 8);
})();

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Fills index.html from data at build time, so the static HTML (LCP headline,
 * SEO, no-JS) still has a single source (A7, §8.3, §6.11):
 *   %copy:path%       → src/copy.ts (unknown path fails the build)
 *   %business:path%   → src/data/business.ts
 *   <!--menu-table--> → full menu table with prices
 *   <!--jsonld-->     → Restaurant JSON-LD with all 24 sets
 *   food/*.avif|webp  → gets ?v=FOOD_VERSION
 */
function dataIntoHtml(): Plugin {
  return {
    name: 'gepuk:data-into-html',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html
          .replace(/(["\s])(food\/[\w-]+\.(?:avif|webp))(?=[\s"])/g, `$1$2?v=${FOOD_VERSION}`)
          .replace(/%copy:([\w.]+)%/g, (_, path: string) => escapeHtml(copyAt(path)))
          .replace(/%business:([\w.]+)%/g, (_, path: string) => escapeHtml(businessAt(path)))
          .replace('<!--menu-table-->', menuTableHtml())
          .replace('<!--jsonld-->', `<script type="application/ld+json">${JSON.stringify(jsonLd()).replace(/</g, '\\u003c')}</script>`),
    },
  };
}

export default defineConfig({
  plugins: [dataIntoHtml()],
  define: { __FOOD_VERSION__: JSON.stringify(FOOD_VERSION) },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
