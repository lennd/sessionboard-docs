// RFC 9727 API catalog (src/lib/api-catalog.mjs), served by worker.js at /.well-known/api-catalog.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { API_CATALOG, API_CATALOG_CONTENT_TYPE, API_CATALOG_LINK, apiCatalogResponse } from '../src/lib/api-catalog.mjs';

test('GET returns the linkset with the RFC 9727 content type', async () => {
  const res = apiCatalogResponse(new Request('https://learn.sessionboard.com/.well-known/api-catalog'));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('content-type'), 'application/linkset+json;profile="https://www.rfc-editor.org/info/rfc9727"');
  assert.equal(API_CATALOG_CONTENT_TYPE, res.headers.get('content-type'));
  const body = await res.json();
  assert.deepEqual(body, API_CATALOG);
  const hrefs = body.linkset.flatMap((e) => [...(e.item ?? []), ...(e['service-desc'] ?? []), ...(e['service-doc'] ?? [])]).map((l) => l.href);
  for (const h of ['https://learn.sessionboard.com/api', 'https://learn.sessionboard.com/api/openapi.json', 'https://learn.sessionboard.com/api/openapi.yaml', 'https://learn.sessionboard.com/api/llms.txt']) {
    assert.ok(hrefs.includes(h), h);
  }
});

test('HEAD returns the same headers with no body; other methods 405', async () => {
  const head = apiCatalogResponse(new Request('https://learn.sessionboard.com/.well-known/api-catalog', { method: 'HEAD' }));
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('content-type'), API_CATALOG_CONTENT_TYPE);
  assert.equal(await head.text(), '');
  const post = apiCatalogResponse(new Request('https://learn.sessionboard.com/.well-known/api-catalog', { method: 'POST' }));
  assert.equal(post.status, 405);
});

test('the worker serves the catalog and advertises it on /api', () => {
  assert.equal(API_CATALOG_LINK, '</.well-known/api-catalog>; rel="api-catalog"');
  const worker = readFileSync(new URL('../worker.js', import.meta.url), 'utf8');
  assert.match(worker, /url\.pathname === API_CATALOG_PATH/);
  assert.match(worker, /url\.pathname === '\/api' && response\.status === 200/);
});
