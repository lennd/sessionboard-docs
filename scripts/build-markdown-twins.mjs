#!/usr/bin/env node
/**
 * Write a Markdown twin (`<page>.md`, home `/index.md`) into dist/ for every public Help Center
 * page, for AI agents (worker.js serves it at that URL and for `Accept: text/markdown`).
 * Same idea as the marketing site's index.md twins (sessionboard-tam/growth-pages).
 *
 * Public = the built page says `<meta name="robots" content="index, follow">`, is not the 404
 * page, and is not restricted (site.json staffOnly / signedInOnly, src/lib/staff-only.mjs).
 * Restricted, noindex and unlisted pages (enablement, Academy, welcome) get no twin.
 * Runs in postbuild. scripts/check-public-exports.mjs then checks no restricted page leaked.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isStaffOnlyPath } from '../src/lib/staff-only.mjs';
import { pageToMarkdown } from '../src/lib/markdown-twin.mjs';
import { markdownTwinPath } from '../src/lib/markdown-negotiation.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const site = JSON.parse(readFileSync(join(ROOT, 'site.json'), 'utf8'));
const ORIGIN = `https://${site.canonicalHost}`;

function htmlFiles(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (['_astro', 'pagefind', '_internal'].includes(name) && dir === DIST) continue;
      htmlFiles(p, out);
    } else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

/** dist/a/b.html → /a/b; dist/index.html → / */
export function routeForFile(file, dist = DIST) {
  const rel = relative(dist, file).replace(/\\/g, '/').replace(/\.html$/, '');
  return rel === 'index' ? '/' : `/${rel}`;
}

export function isPublicPage(html, route, siteConfig = site) {
  if (route === '/404') return false;
  if (!/<meta name="robots" content="index, follow"/.test(html)) return false;
  if (isStaffOnlyPath(route, siteConfig)) return false;
  return true;
}

let written = 0;
let skipped = 0;
for (const file of htmlFiles(DIST)) {
  const route = routeForFile(file);
  const html = readFileSync(file, 'utf8');
  if (!isPublicPage(html, route)) {
    skipped += 1;
    continue;
  }
  const md = pageToMarkdown(html, { url: `${ORIGIN}${route}`, origin: ORIGIN });
  if (!md) {
    skipped += 1;
    continue;
  }
  writeFileSync(join(DIST, markdownTwinPath(route).slice(1)), md, 'utf8');
  written += 1;
}
console.log(`markdown twins: ${written} written, ${skipped} pages skipped (restricted, noindex, 404)`);
