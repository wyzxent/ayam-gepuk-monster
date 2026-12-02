/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import { copyAt } from './src/copy.ts';
import { businessAt, jsonLd, menuTableHtml } from './src/data/static.ts';

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Fills index.html from data at build time, so the static HTML (LCP headline,
 * SEO, no-JS) still has a single source (A7, §8.3, §6.11):
 *   %copy:path%       → src/copy.ts (unknown path fails the build)
 *   %business:path%   → src/data/business.ts
 *   <!--menu-table--> → full menu table with prices
 *   <!--jsonld-->     → Restaurant JSON-LD with all 24 sets
 */
function dataIntoHtml(): Plugin {
  return {
    name: 'gepuk:data-into-html',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html
          .replace(/%copy:([\w.]+)%/g, (_, path: string) => escapeHtml(copyAt(path)))
          .replace(/%business:([\w.]+)%/g, (_, path: string) => escapeHtml(businessAt(path)))
          .replace('<!--menu-table-->', menuTableHtml())
          .replace('<!--jsonld-->', `<script type="application/ld+json">${JSON.stringify(jsonLd()).replace(/</g, '\\u003c')}</script>`),
    },
  };
}

export default defineConfig({
  plugins: [dataIntoHtml()],
  build: {
    target: 'es2022',
    sourcemap: true,
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
