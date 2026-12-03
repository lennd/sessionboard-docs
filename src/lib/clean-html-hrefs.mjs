/**
 * Astro `build.format: 'file'` emits /path.html files so Workers Assets can
 * serve the clean URL /path with a 200. Starlight still writes href="/path.html"
 * in the sidebar, pagination and article links. The Worker 301s those to the
 * clean URL, so every in-page nav link is a "Page with redirect" in Search
 * Console. Rewrite hrefs in the built HTML to the canonical extensionless path.
 * The on-disk .html files and the Worker 301 stay, so old inbound .html links
 * keep working.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const OUR_HOSTS = new Set([
  'learn.sessionboard.com',
  'help.sessionboard.com',
  'support.sessionboard.com',
  'feedback.sessionboard.com',
  'apidocs.sessionboard.com',
]);

/** /foo/index.html → /foo; /foo.html → /foo; /index.html or index.html → /. */
export function stripHtmlPath(pathname) {
  if (!pathname) return pathname;
  if (/index\.html$/i.test(pathname)) {
    return pathname.replace(/\/?index\.html$/i, '') || '/';
  }
  if (/\.html$/i.test(pathname)) {
    return pathname.replace(/\.html$/i, '');
  }
  return pathname;
}

/** One href value, or the original string when it is not our .html URL. */
export function cleanHref(href) {
  if (href == null || href === '') return href;
  const trimmed = String(href);
  if (/^(mailto:|tel:|javascript:|data:|#)/i.test(trimmed)) return href;

  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('//')) {
    try {
      const absolute = trimmed.startsWith('//') ? `https:${trimmed}` : trimmed;
      const u = new URL(absolute);
      if (!OUR_HOSTS.has(u.hostname.toLowerCase())) return href;
      const next = stripHtmlPath(u.pathname);
      if (next === u.pathname) return href;
      u.pathname = next;
      let out = u.toString();
      if (trimmed.startsWith('//')) out = out.replace(/^https:/, '');
      return out;
    } catch {
      return href;
    }
  }

  const m = trimmed.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/);
  if (!m) return href;
  const path = m[1];
  if (!/\.html$/i.test(path)) return href;
  return stripHtmlPath(path) + (m[2] || '') + (m[3] || '');
}

const HREF_ATTR = /(\bhref\s*=\s*["'])([^"']+)(["'])/gi;

/** Rewrite every href attribute in an HTML document. */
export function cleanHtmlHrefs(html) {
  return html.replace(HREF_ATTR, (all, pre, url, post) => {
    const cleaned = cleanHref(url);
    return cleaned === url ? all : `${pre}${cleaned}${post}`;
  });
}

function htmlFiles(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...htmlFiles(full));
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

/** Astro integration: strip .html from hrefs in every built page. */
export function cleanHtmlHrefsIntegration() {
  return {
    name: 'sb-clean-html-hrefs',
    hooks: {
      'astro:build:done': ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        let pages = 0;
        let leftover = 0;
        for (const file of htmlFiles(root)) {
          const html = readFileSync(file, 'utf8');
          const cleaned = cleanHtmlHrefs(html);
          if (cleaned !== html) {
            writeFileSync(file, cleaned);
            pages += 1;
          }
          leftover += countOurHtmlHrefs(cleaned);
        }
        if (pages) logger.info(`stripped .html from hrefs on ${pages} page(s)`);
        if (leftover) {
          throw new Error(
            `sb-clean-html-hrefs: ${leftover} in-site href(s) still end in .html after the rewrite`,
          );
        }
      },
    },
  };
}

function countOurHtmlHrefs(html) {
  let n = 0;
  html.replace(HREF_ATTR, (_all, _pre, url) => {
    if (cleanHref(url) !== url && /\.html(?:[?#]|$)/i.test(url)) n += 1;
    else if (/\.html(?:[?#]|$)/i.test(url)) {
      // Already our host or relative and still .html — cleanHref should have fixed it.
      try {
        if (url.startsWith('/') || url.startsWith('.') || !/^https?:/i.test(url)) {
          if (/\.html(?:[?#]|$)/i.test(url)) n += 1;
        } else {
          const u = new URL(url);
          if (OUR_HOSTS.has(u.hostname.toLowerCase()) && /\.html$/i.test(u.pathname)) n += 1;
        }
      } catch {
        /* ignore */
      }
    }
    return _all;
  });
  return n;
}
