/**
 * HubSpot email click-tracking links that still hit the Help Center hosts.
 *
 * After the Knowledge Base cutover, `/e3t/…` and
 * `/events/public/v1/encoded/track/…` on learn / help / support 404 (or 301
 * to learn and then 404). The same path + query on hs-service.sessionboard.com
 * is HubSpot portal 657654's real tracker. Proxy those two prefixes there
 * before any Help Center redirect, gate, or 404.
 *
 * `redirect: "manual"` so HubSpot's 301/302/307/308 + Location reach the
 * visitor's browser. Host is omitted so fetch sets hs-service.sessionboard.com.
 */

export const HUBSPOT_TRACKING_ORIGIN = 'https://hs-service.sessionboard.com';

const TRACK_PREFIXES = ['/e3t', '/events/public/v1/encoded/track'];

const FORWARD_REQUEST_HEADERS = [
  'User-Agent',
  'Accept',
  'Accept-Language',
  'Accept-Encoding',
  'Cookie',
  'Referer',
  'Content-Type',
];

const HOP_BY_HOP = new Set([
  'connection',
  'keep-alive',
  'proxy-authenticate',
  'proxy-authorization',
  'te',
  'trailers',
  'transfer-encoding',
  'upgrade',
  'host',
]);

/** True for HubSpot click-tracking paths (`/e3t/*` and `/events/public/v1/encoded/track/*`). */
export function isHubSpotTrackingPath(pathname) {
  if (typeof pathname !== 'string') return false;
  return TRACK_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/** Upstream URL: hs-service origin + the visitor's path and query, unchanged. */
export function hubSpotTrackingTarget(url) {
  return `${HUBSPOT_TRACKING_ORIGIN}${url.pathname}${url.search}`;
}

function upstreamRequestHeaders(request) {
  const headers = new Headers();
  for (const name of FORWARD_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value != null && value !== '') headers.set(name, value);
  }
  return headers;
}

function visitorResponse(upstream) {
  const headers = new Headers();
  for (const [key, value] of upstream.headers) {
    const lower = key.toLowerCase();
    if (HOP_BY_HOP.has(lower) || lower === 'set-cookie') continue;
    headers.append(key, value);
  }
  const cookies =
    typeof upstream.headers.getSetCookie === 'function' ? upstream.headers.getSetCookie() : [];
  if (cookies.length) {
    for (const cookie of cookies) headers.append('Set-Cookie', cookie);
  } else {
    const single = upstream.headers.get('Set-Cookie');
    if (single) headers.append('Set-Cookie', single);
  }
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('Cache-Control', 'no-store');
  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers,
  });
}

/**
 * Proxy a tracking request to HubSpot. Call only when isHubSpotTrackingPath is true.
 *
 * @param {Request} request
 * @param {URL} url
 * @param {typeof fetch} [fetchImpl]
 */
export async function hubSpotTrackingResponse(request, url, fetchImpl = fetch) {
  const target = hubSpotTrackingTarget(url);
  const init = {
    method: request.method,
    headers: upstreamRequestHeaders(request),
    redirect: 'manual',
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = request.body;
  }

  let upstream;
  try {
    upstream = await fetchImpl(target, init);
  } catch {
    return new Response('Tracking upstream unavailable\n', {
      status: 502,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  }

  return visitorResponse(upstream);
}
