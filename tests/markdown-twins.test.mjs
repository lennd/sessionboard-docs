// Markdown twins of Help Center pages (src/lib/markdown-negotiation.mjs, src/lib/markdown-twin.mjs,
// scripts/build-markdown-twins.mjs), served by worker.js at <page>.md and for Accept: text/markdown.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  markdownLinkHeader,
  markdownTwinPath,
  pagePathForMarkdown,
  prefersMarkdown,
} from '../src/lib/markdown-negotiation.mjs';
import { pageToMarkdown } from '../src/lib/markdown-twin.mjs';

test('Accept: text/markdown wins over HTML; browsers do not match', () => {
  assert.equal(prefersMarkdown('text/markdown'), true);
  assert.equal(prefersMarkdown('text/markdown, text/html;q=0.8'), true);
  assert.equal(prefersMarkdown('text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'), false);
  assert.equal(prefersMarkdown('text/html, text/markdown;q=0.9'), false);
  assert.equal(prefersMarkdown('*/*'), false);
  assert.equal(prefersMarkdown(''), false);
});

test('twin URLs follow the Help Center shape (no trailing slash)', () => {
  assert.equal(markdownTwinPath('/'), '/index.md');
  assert.equal(markdownTwinPath('/sessions/accept-decline'), '/sessions/accept-decline.md');
  assert.equal(pagePathForMarkdown('/index.md'), '/');
  assert.equal(pagePathForMarkdown('/sessions/accept-decline.md'), '/sessions/accept-decline');
  assert.equal(pagePathForMarkdown('/sessions/accept-decline'), null);
  assert.equal(
    markdownLinkHeader('https://learn.sessionboard.com', '/sessions/accept-decline'),
    '<https://learn.sessionboard.com/sessions/accept-decline.md>; rel="alternate"; type="text/markdown"',
  );
});

const page = (main, { robots = 'index, follow', desc = 'A description.' } = {}) => `<!doctype html><html><head>
<title>Sample | Sessionboard Help Center</title><meta name="description" content="${desc}"><meta name="robots" content="${robots}">
</head><body><nav class="sidebar">Sidebar link</nav><main>${main}</main></body></html>`;

test('a twin has the title, URL and article body, without page chrome', () => {
  const md = pageToMarkdown(
    page(`<nav class="sb-breadcrumbs"><a href="/">Help Center</a></nav><h1 id="_top">Sample article</h1>
      <div class="sl-markdown-content"><p>Read the <a href="/sessions/agenda">agenda</a>.</p>
      <aside class="starlight-aside starlight-aside--tip"><p class="starlight-aside__title">Tip</p><div class="starlight-aside__content"><p>Try this.</p></div></aside>
      <a data-sb-route="EventSubmissions" class="sb-app-link">Submissions</a></div>
      <footer><div class="pagination-links">Previous Next</div></footer><aside class="sb-footer-cta">New to Sessionboard?</aside>`),
    { url: 'https://learn.sessionboard.com/sample', origin: 'https://learn.sessionboard.com' },
  );
  assert.match(md, /^# Sample article\n\nURL: https:\/\/learn\.sessionboard\.com\/sample\n\nA description\.\n/);
  assert.match(md, /\[agenda\]\(\/sessions\/agenda\)/);
  assert.match(md, /> \*\*Tip:\*\*/);
  assert.match(md, /Submissions/);
  assert.doesNotMatch(md, /Sidebar link|Previous Next|New to Sessionboard\?|Breadcrumb|\]\(\)/);
});

test('the worker gates a .md URL by the page it stands for', async () => {
  const { readFileSync } = await import('node:fs');
  const worker = readFileSync(new URL('../worker.js', import.meta.url), 'utf8');
  assert.match(worker, /const gatePath = mdPage \?\? url\.pathname;/);
  assert.match(worker, /isSignedInOnlyPath\(gatePath, site\)/);
  assert.match(worker, /isStaffOnlyPath\(gatePath, site\)/);
});
