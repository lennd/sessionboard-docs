/**
 * RFC 9727 API catalog at /.well-known/api-catalog (worker.js).
 *
 * Lists the public Sessionboard Public API documentation on the Help Center:
 *   /api                 the API docs home (service-doc)
 *   /api/openapi.json    the OpenAPI description (service-desc)
 *   /api/openapi.yaml    the same spec as YAML (service-desc)
 *   /api/llms.txt        the machine-readable API index (service-doc)
 * Only URLs that exist and are public are listed. The /api page advertises the catalog with
 * `Link: </.well-known/api-catalog>; rel="api-catalog"`.
 */
import site from '../../site.json' with { type: 'json' };

export const API_CATALOG_PATH = '/.well-known/api-catalog';
export const API_CATALOG_CONTENT_TYPE = 'application/linkset+json;profile="https://www.rfc-editor.org/info/rfc9727"';
export const API_CATALOG_LINK = `<${API_CATALOG_PATH}>; rel="api-catalog"`;

const ORIGIN = `https://${site.canonicalHost}`;

export const API_CATALOG = {
  linkset: [
    {
      anchor: `${ORIGIN}${API_CATALOG_PATH}`,
      item: [{ href: `${ORIGIN}/api`, type: 'text/html' }],
    },
    {
      anchor: `${ORIGIN}/api`,
      'service-desc': [
        { href: `${ORIGIN}/api/openapi.json`, type: 'application/json' },
        { href: `${ORIGIN}/api/openapi.yaml`, type: 'text/yaml' },
      ],
      'service-doc': [
        { href: `${ORIGIN}/api`, type: 'text/html' },
        { href: `${ORIGIN}/api/llms.txt`, type: 'text/plain' },
      ],
    },
  ],
};

export function apiCatalogResponse(request) {
  const headers = {
    'Content-Type': API_CATALOG_CONTENT_TYPE,
    'Cache-Control': 'public, max-age=3600',
    'X-Content-Type-Options': 'nosniff',
  };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method not allowed\n', { status: 405, headers: { ...headers, Allow: 'GET, HEAD' } });
  }
  const body = `${JSON.stringify(API_CATALOG, null, 2)}\n`;
  return new Response(request.method === 'HEAD' ? null : body, { status: 200, headers });
}
