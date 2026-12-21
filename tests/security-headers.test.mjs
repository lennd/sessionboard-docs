// SB-12365: the Help Center Worker adds security headers to every response.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FRAME_ANCESTORS, withSecurityHeaders } from '../src/lib/security-headers.mjs';

test('adds HSTS, nosniff, referrer policy and frame-ancestors to a page', () => {
  const res = withSecurityHeaders(new Response('<p>hi</p>', { status: 200, headers: { 'content-type': 'text/html' } }));
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('strict-transport-security'), 'max-age=31536000');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
  assert.equal(res.headers.get('content-security-policy'), FRAME_ANCESTORS);
});

test("keeps a route's referrer policy and appends frame-ancestors to its CSP", () => {
  const res = withSecurityHeaders(new Response('x', {
    headers: { 'referrer-policy': 'no-referrer', 'content-security-policy': "default-src 'self'" }
  }));
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(res.headers.get('content-security-policy'), `default-src 'self'; ${FRAME_ANCESTORS}`);
  const own = "frame-ancestors 'none'";
  assert.equal(withSecurityHeaders(new Response('x', { headers: { 'content-security-policy': own } })).headers.get('content-security-policy'), own);
});

test('redirects and 404s keep status and location', async () => {
  const r = withSecurityHeaders(Response.redirect('https://learn.sessionboard.com/x', 301));
  assert.equal(r.status, 301);
  assert.equal(r.headers.get('location'), 'https://learn.sessionboard.com/x');
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  const nf = withSecurityHeaders(new Response('Not found', { status: 404 }));
  assert.equal(nf.status, 404);
  assert.equal(await nf.text(), 'Not found');
});

test('the Worker entry point wraps every response', () => {
  const worker = readFileSync(new URL('../worker.js', import.meta.url), 'utf8');
  assert.match(worker, /export default \{\s*async fetch\(request, env\) \{\s*return withSecurityHeaders\(await handleRequest\(request, env\)\);/);
});
