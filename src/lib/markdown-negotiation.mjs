/**
 * Markdown twins on the Help Center, the way www.sessionboard.com does it
 * (sessionboard-tam/growth-pages/markdown-twins.js):
 *   - `<page>.md` (home: `/index.md`) serves the Markdown copy built by scripts/build-markdown-twins.mjs;
 *   - `Accept: text/markdown` on the page URL serves the same copy;
 *   - the HTML response carries `Link: <…md>; rel="alternate"; type="text/markdown"` and `Vary: Accept`.
 *
 * learn.sessionboard.com has no trailing slash (astro trailingSlash 'never', build.format 'file'),
 * so the twin of /sessions/accept-decline is /sessions/accept-decline.md, not /index.md in a folder.
 */

/** True when the client asked for markdown ahead of HTML. Browsers send text/html and do not match. */
export function prefersMarkdown(accept) {
  const header = String(accept || '');
  if (!/text\/markdown/i.test(header)) return false;
  const q = (type) => {
    const escaped = type.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const m = header.match(new RegExp('(?:^|,)\\s*' + escaped + '(?:\\s*;\\s*q=([0-9.]+))?', 'i'));
    if (!m) return 0;
    return m[1] === undefined ? 1 : Number(m[1]);
  };
  return q('text/markdown') > q('text/html');
}

/** The page a `.md` URL is the twin of: /index.md → /, /a/b.md → /a/b. */
export function pagePathForMarkdown(pathname) {
  if (!/\.md$/i.test(pathname)) return null;
  const page = pathname.replace(/\.md$/i, '');
  if (page === '' || page === '/index') return '/';
  return page;
}

/** The twin of a page: / → /index.md, /a/b → /a/b.md. */
export function markdownTwinPath(pagePath) {
  if (pagePath === '/' || pagePath === '') return '/index.md';
  return `${pagePath.replace(/\/$/, '')}.md`;
}

export function markdownLinkHeader(origin, pagePath) {
  return `<${origin}${markdownTwinPath(pagePath)}>; rel="alternate"; type="text/markdown"`;
}

export function mergeHeader(current, extra) {
  if (!current) return extra;
  if (current.toLowerCase().includes(extra.toLowerCase())) return current;
  return `${current}, ${extra}`;
}

/** A twin response: Markdown content type and Vary: Accept (as on www). */
export function markdownResponse(asset, { head = false } = {}) {
  const headers = new Headers(asset.headers);
  headers.set('Content-Type', 'text/markdown; charset=utf-8');
  headers.set('Vary', mergeHeader(headers.get('Vary'), 'Accept'));
  headers.set('X-Content-Type-Options', 'nosniff');
  return new Response(head ? null : asset.body, { status: 200, headers });
}

/** Add the alternate link and Vary: Accept to a public HTML page response. */
export function withMarkdownAlternate(response, origin, pagePath) {
  const headers = new Headers(response.headers);
  headers.set('Link', mergeHeader(headers.get('Link'), markdownLinkHeader(origin, pagePath)));
  headers.set('Vary', mergeHeader(headers.get('Vary'), 'Accept'));
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
