// Release gate (SPEC A10, §12): fail if any {{PLACEHOLDER}} is left in the built site,
// or if a halal claim appears without a certificate (A12).
// Usage: npm run build:release   (build, then this)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist';
const TEXT = /\.(html|js|css|json|md|txt|xml|webmanifest)$/;
const hits = [];

(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (TEXT.test(f) && !f.endsWith('.map')) {
      const text = readFileSync(p, 'utf8');
      for (const m of text.matchAll(/\{\{[A-Z_]+\}\}/g)) hits.push(`${p}: ${m[0]}`);
      if (/halal/i.test(text)) hits.push(`${p}: mentions "halal" — only allowed with a certificate (A12)`);
    }
  }
})(DIST);

if (hits.length) {
  const unique = [...new Set(hits)];
  console.error(`✗ ${unique.length} launch blocker(s) in ${DIST}/:\n  ${unique.join('\n  ')}`);
  console.error('Fill src/data/business.ts (SPEC §13) and rebuild.');
  process.exit(1);
}
console.log(`✓ no placeholders or unapproved claims in ${DIST}/`);
