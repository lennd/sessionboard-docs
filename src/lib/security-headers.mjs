// SB-12365: every Help Center response (learn.sessionboard.com and the hosts
// this Worker redirects) carries HSTS, no MIME sniffing, a referrer policy and
// frame-ancestors, so other sites can't frame the pages (clickjacking).
// Sessionboard's own apps may still frame them. A response that already set a
// referrer policy or frame-ancestors keeps its own value. HSTS has no
// includeSubDomains: this Worker does not own every sessionboard.com host.
export const HSTS = 'max-age=31536000';
export const FRAME_ANCESTORS = "frame-ancestors 'self' https://*.sessionboard.com";

export function withSecurityHeaders(res) {
  if (!res || res.status === 101 || res.webSocket) return res;
  const headers = new Headers(res.headers);
  if (!headers.has('strict-transport-security')) headers.set('strict-transport-security', HSTS);
  headers.set('x-content-type-options', 'nosniff');
  if (!headers.has('referrer-policy')) headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  const csp = headers.get('content-security-policy');
  if (!csp) headers.set('content-security-policy', FRAME_ANCESTORS);
  else if (!/frame-ancestors/i.test(csp)) headers.set('content-security-policy', `${csp}; ${FRAME_ANCESTORS}`);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}
