#!/usr/bin/env node
/**
 * CI gate: fail if any docs page references an externally hosted image.
 * All screenshots must live in public/images/ (see STYLE.md).
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const DOCS = new URL('../src/content/docs', import.meta.url).pathname;
const OG = new URL('../public/og', import.meta.url).pathname;
const IMG = /https?:\/\/[^\s"')]+?\.(?:png|jpe?g|gif|webp|svg)(?:\?[^\s"')]*)?/gi;
// Our own CDN. Training-chapter posters live next to their .mp4 under a versioned
// prefix (sessionboard-tam/training-videos PROTOCOL §10) and are written into the
// videos/ articles by `npm run docs` from published.json, so they are first-party,
// immutable, and not something to copy into public/images/.
const FIRST_PARTY = /^https:\/\/static\.sessionboard\.com\/training\/videos\//;

const failures = [];
function ogKey(slug) {
  return slug === 'index' ? 'home' : slug.replaceAll('/', '--');
}
// Starlight serves foo/index.mdx at /foo, and Head.astro keys the share image on that id.
function pageSlug(rel) {
  const slug = rel.replace(/\.mdx?$/, '');
  if (slug.endsWith('/index')) return slug.slice(0, -'/index'.length);
  return slug;
}
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.mdx') || name.endsWith('.md')) {
      const rel = relative(DOCS, p);
      const matches = readFileSync(p, 'utf8').match(IMG) ?? [];
      for (const url of matches) if (!FIRST_PARTY.test(url)) failures.push(`${rel}: ${url}`);
      const slug = pageSlug(rel);
      if (!existsSync(join(OG, `${ogKey(slug)}.png`))) {
        failures.push(`${rel}: missing share image public/og/${ogKey(slug)}.png — run scripts/generate-og.py`);
      }
    }
  }
}
walk(DOCS);

if (failures.length) {
  console.error(`Found ${failures.length} external image reference(s) — re-host with scripts/rehost-images.py:`);
  for (const f of failures) console.error('  ' + f);
  process.exit(1);
}
console.log('No external image references.');
