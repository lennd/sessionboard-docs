import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  HUBSPOT_TRACKING_ORIGIN,
  hubSpotTrackingResponse,
  hubSpotTrackingTarget,
  isHubSpotTrackingPath,
} from '../src/lib/hubspot-tracking-proxy.mjs';

const worker = readFileSync(new URL('../worker.js', import.meta.url), 'utf8');

const E3T_PATH = '/e3t/Ctc/RD+50013/abc123/xyz';
const E3T_QUERY = '?utm_source=hs_email&utm_medium=email&_hsenc=p2ANqtz';
const TRACK_PATH = '/events/public/v1/encoded/track/tc/RD+50013/click-token';
const TRACK_QUERY = '?_hsmi=12345&utm_campaign=northwind';

function fakeFetch(status, headers, body = '') {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    return new Response(body, { status, headers });
  };
  impl.calls = calls;
  return impl;
}

function trackingRequest(host, path, init = {}) {
  return new Request(`https://${host}${path}`, init);
}

test('recognises HubSpot click-tracking prefixes and nothing else', () => {
  assert.equal(isHubSpotTrackingPath('/e3t'), true);
  assert.equal(isHubSpotTrackingPath('/e3t/'), true);
  assert.equal(isHubSpotTrackingPath(E3T_PATH), true);
  assert.equal(isHubSpotTrackingPath('/events/public/v1/encoded/track'), true);
  assert.equal(isHubSpotTrackingPath(TRACK_PATH), true);

  assert.equal(isHubSpotTrackingPath('/'), false);
  assert.equal(isHubSpotTrackingPath('/sessions/accept-decline'), false);
  assert.equal(isHubSpotTrackingPath('/registration/overview'), false);
  assert.equal(isHubSpotTrackingPath('/agents/reviewer'), false);
  assert.equal(isHubSpotTrackingPath('/help/release-notes'), false);
  assert.equal(isHubSpotTrackingPath('/en/knowledge-base/bizzabo-integration'), false);
  assert.equal(isHubSpotTrackingPath('/e3tfoo'), false);
  assert.equal(isHubSpotTrackingPath('/events/public/v1/encoded/tracking'), false);
  assert.equal(isHubSpotTrackingPath('/events/public/v1/encoded'), false);
});

test('/e3t/Ctc/RD+50013/... with query params is proxied with redirect manual and HubSpot Location intact', async () => {
  const location = 'https://learn.sessionboard.com/sessions/accept-decline?utm_source=hs_email';
  const fetchImpl = fakeFetch(
    302,
    {
      Location: location,
      'Content-Type': 'text/html; charset=utf-8',
      'Set-Cookie': '__hstc=abc; Path=/; Domain=sessionboard.com',
    },
    '',
  );
  const path = `${E3T_PATH}${E3T_QUERY}`;
  const request = trackingRequest('learn.sessionboard.com', path, {
    headers: {
      'User-Agent': 'Mozilla/5.0 EmailClient',
      Accept: 'text/html',
      'Accept-Language': 'en-US,en;q=0.9',
      Cookie: 'hubspotutk=xyz',
      Referer: 'https://mail.example.com/',
      Host: 'learn.sessionboard.com',
    },
  });
  const url = new URL(request.url);
  const res = await hubSpotTrackingResponse(request, url, fetchImpl);

  assert.equal(fetchImpl.calls.length, 1);
  const [{ url: upstreamUrl, init }] = fetchImpl.calls;
  assert.equal(upstreamUrl, `${HUBSPOT_TRACKING_ORIGIN}${E3T_PATH}${E3T_QUERY}`);
  assert.equal(upstreamUrl, hubSpotTrackingTarget(url));
  assert.equal(init.redirect, 'manual');
  assert.equal(init.method, 'GET');
  assert.equal(init.headers.get('User-Agent'), 'Mozilla/5.0 EmailClient');
  assert.equal(init.headers.get('Accept'), 'text/html');
  assert.equal(init.headers.get('Accept-Language'), 'en-US,en;q=0.9');
  assert.equal(init.headers.get('Cookie'), 'hubspotutk=xyz');
  assert.equal(init.headers.get('Referer'), 'https://mail.example.com/');
  assert.equal(init.headers.get('Host'), null);

  assert.equal(res.status, 302);
  assert.equal(res.headers.get('Location'), location);
  assert.equal(res.headers.get('Content-Type'), 'text/html; charset=utf-8');
  assert.equal(res.headers.get('Set-Cookie'), '__hstc=abc; Path=/; Domain=sessionboard.com');
  assert.equal(res.headers.get('X-Robots-Tag'), 'noindex, nofollow');
});

test('/events/public/v1/encoded/track/tc/RD+50013/... is proxied to hs-service with the same path', async () => {
  const location = 'https://www.sessionboard.com/northwind';
  const fetchImpl = fakeFetch(301, { Location: location, 'Content-Type': 'text/plain' });
  const path = `${TRACK_PATH}${TRACK_QUERY}`;
  const request = trackingRequest('learn.sessionboard.com', path);
  const res = await hubSpotTrackingResponse(request, new URL(request.url), fetchImpl);

  assert.equal(fetchImpl.calls[0].url, `${HUBSPOT_TRACKING_ORIGIN}${TRACK_PATH}${TRACK_QUERY}`);
  assert.equal(fetchImpl.calls[0].init.redirect, 'manual');
  assert.equal(res.status, 301);
  assert.equal(res.headers.get('Location'), location);
});

test('legacy help and support hosts proxy the same tracking paths instead of rewriting them', async () => {
  for (const host of ['help.sessionboard.com', 'support.sessionboard.com']) {
    const fetchImpl = fakeFetch(307, { Location: 'https://example.com/done' });
    const request = trackingRequest(host, `${E3T_PATH}${E3T_QUERY}`);
    const res = await hubSpotTrackingResponse(request, new URL(request.url), fetchImpl);
    assert.equal(fetchImpl.calls[0].url, `${HUBSPOT_TRACKING_ORIGIN}${E3T_PATH}${E3T_QUERY}`, host);
    assert.equal(res.status, 307, host);
    assert.equal(res.headers.get('Location'), 'https://example.com/done', host);
  }
});

test('HEAD is forwarded and 308 Location is preserved', async () => {
  const fetchImpl = fakeFetch(308, { Location: 'https://example.com/next' });
  const request = trackingRequest('learn.sessionboard.com', E3T_PATH, { method: 'HEAD' });
  const res = await hubSpotTrackingResponse(request, new URL(request.url), fetchImpl);
  assert.equal(fetchImpl.calls[0].init.method, 'HEAD');
  assert.equal(fetchImpl.calls[0].init.redirect, 'manual');
  assert.equal(res.status, 308);
  assert.equal(res.headers.get('Location'), 'https://example.com/next');
});

test('multiple Set-Cookie headers from HubSpot are preserved', async () => {
  const headers = new Headers({ 'Content-Type': 'image/gif' });
  headers.append('Set-Cookie', '__hstc=one; Path=/');
  headers.append('Set-Cookie', 'hubspotutk=two; Path=/');
  const fetchImpl = async () => new Response('gif', { status: 200, headers });
  const request = trackingRequest('learn.sessionboard.com', E3T_PATH);
  const res = await hubSpotTrackingResponse(request, new URL(request.url), fetchImpl);
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Content-Type'), 'image/gif');
  const cookies = res.headers.getSetCookie();
  assert.deepEqual(cookies, ['__hstc=one; Path=/', 'hubspotutk=two; Path=/']);
});

test('an unreachable HubSpot tracker answers 502 and is not indexed', async () => {
  const request = trackingRequest('learn.sessionboard.com', E3T_PATH);
  const res = await hubSpotTrackingResponse(request, new URL(request.url), async () => {
    throw new Error('ECONNRESET');
  });
  assert.equal(res.status, 502);
  assert.equal(res.headers.get('X-Robots-Tag'), 'noindex, nofollow');
});

test('the Worker proxies tracking before host redirects, staff-only gates, and the 404 fallback', () => {
  const trackingAt = worker.indexOf('isHubSpotTrackingPath(url.pathname)');
  const retiredAt = worker.indexOf('RETIRED_FEEDBACK_HOSTS.has(url.hostname)');
  const legacyRedirectAt = worker.indexOf('if (isLegacyHost) {\n      return Response.redirect(`${targetOrigin}${url.pathname}${url.search}`, 301);');
  const staff404At = worker.indexOf('if (staffOnlyPage && !staff) return notFoundPage(url, env);');
  const assetsAt = worker.indexOf('const asset = await env.ASSETS.fetch(request);');

  assert.ok(trackingAt > 0, 'worker.js calls isHubSpotTrackingPath');
  assert.match(worker, /hubSpotTrackingResponse\(request, url\)/);
  assert.ok(retiredAt > trackingAt, 'tracking runs before retired-host redirects');
  assert.ok(legacyRedirectAt > trackingAt, 'tracking runs before the legacy-host 301');
  assert.ok(staff404At > trackingAt, 'tracking runs before the staff-only 404');
  assert.ok(assetsAt > trackingAt, 'tracking runs before ASSETS / the 404 page');
});

test('normal Help Center paths, staff-only 404s, and existing redirects stay in the Worker', () => {
  assert.match(worker, /if \(staffOnlyPage && !staff\) return notFoundPage\(url, env\);/);
  assert.match(worker, /'\/agents\/reviewer': '\/agents\/screener'/);
  assert.match(worker, /return Response.redirect\(`\$\{targetOrigin\}\$\{url\.pathname\}\$\{url\.search\}`, 301\);/);
  assert.match(worker, /LEGACY_HOSTS = new Set\(site\.legacyHosts\)/);
  assert.match(worker, /const asset = await env\.ASSETS\.fetch\(request\);/);
  assert.doesNotMatch(worker, /isHubSpotTrackingPath\('\/sessions/);
  // Tracking is a prefix check, not a rewrite of article or staff-only paths.
  assert.equal(isHubSpotTrackingPath('/sessions/accept-decline'), false);
  assert.equal(isHubSpotTrackingPath('/registration/overview'), false);
  assert.equal(isHubSpotTrackingPath('/agents/reviewer'), false);
});
