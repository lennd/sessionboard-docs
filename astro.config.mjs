// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLlmsTxt from 'starlight-llms-txt';
import starlightLinksValidator from 'starlight-links-validator';
import sitemap from '@astrojs/sitemap';
import sidebar from './src/sidebar.json' with { type: 'json' };
import site from './site.json' with { type: 'json' };
import rehypeAppLinks from './plugins/rehype-app-links.mjs';
import { isStaffOnlyHref, staffOnlyGlobs } from './src/lib/staff-only.mjs';
import suitesConfig from './src/data/suites.json' with { type: 'json' };
import { suiteStaticFiles } from './src/lib/suites-build.mjs';
import { restrictedCards } from './src/lib/restricted-cards.mjs';
import { cleanHtmlHrefsIntegration } from './src/lib/clean-html-hrefs.mjs';
import { ACADEMY_SLUG, academyPageListed } from './src/lib/academy.mjs';
import { createLastmodLookup } from './src/lib/sitemap-lastmod.mjs';

// The staff-only enablement section (src/pages/<internalPrefix>/) is unlisted.
// Starlight adds @astrojs/sitemap itself unless one is configured here, so
// this is the only way to keep those URLs out of sitemap.xml.
const INTERNAL = `https://${site.canonicalHost}/${site.internalPrefix}`;
// Pages with `unlisted: true` in frontmatter (src/content.config.ts) — reached
// only from a link we email, so kept out of the sitemap as well as noindexed.
// Git commit date when history is available, otherwise frontmatter `reviewed`.
// Pages with neither are omitted rather than stamped with the build time.
const lastmodFor = createLastmodLookup();

const UNLISTED = new Set([
  `https://${site.canonicalHost}/help/release-notes/email`,
  // Sign-in landing pages are noindex, follow; keep them out of the sitemap too.
  `https://${site.canonicalHost}/welcome`,
  `https://${site.canonicalHost}/api/welcome`,
  // The Academy until it opens (site.json `academy.open`, src/lib/academy.mjs).
  ...(academyPageListed(site) ? [] : [`https://${site.canonicalHost}/${ACADEMY_SLUG}`]),
]);

/**
 * starlight-llms-txt only applies its `exclude` option to llms-small.txt: its /llms-full.txt (and
 * llms-custom) routes call generateLlmsTxt() without it, so every restricted page (site.json
 * staffOnly / signedInOnly) was published to the public and to crawlers. Make the generator fall
 * back to the plugin's configured `exclude` (set below to staffOnlyGlobs). Fails the build if a
 * plugin upgrade changes the line we rewrite, so the guard can never silently stop working.
 * scripts/check-public-exports.mjs verifies the result in dist/.
 */
const llmsExcludeFix = {
  name: 'sessionboard-llms-exclude',
  enforce: 'pre',
  transform(code, id) {
    if (!/starlight-llms-txt[\\/]generator\.ts$/.test(id.split('?')[0])) return null;
    const needle = 'if (exclude) {';
    if (!code.includes(needle)) throw new Error('starlight-llms-txt generator changed: update llmsExcludeFix in astro.config.mjs');
    return code.replace(needle, 'exclude = [...(exclude ?? []), ...starlightLllmsTxtContext.exclude];\n\tif (exclude.length) {');
  },
};

export default defineConfig({
  vite: { plugins: [llmsExcludeFix] },
  site: `https://${site.canonicalHost}`,
  trailingSlash: 'never',
  // Emit /path.html instead of /path/index.html so Workers assets serve
  // /sessions/create-a-session without a trailing-slash redirect hop.
  build: { format: 'file' },
  markdown: {
    // Turns `[label](app:RouteId)` into a data-sb-route marker the in-app
    // reader resolves against the reader's own event. Throws on an unknown id.
    rehypePlugins: [rehypeAppLinks],
  },
  integrations: [
    // Suites left out of an SB_PUBLIC_SUITES_ONLY build leave no static files behind.
    // Otherwise unreleased suites are deployed staff-only (src/lib/staff-only.mjs).
    suiteStaticFiles(suitesConfig),
    // Cards linking to a restricted page carry its tier marker, so the Worker drops the whole card.
    restrictedCards(site),
    // Starlight emits /path.html hrefs with build.format 'file'; the Worker 301s those.
    cleanHtmlHrefsIntegration(),
    // Staff-only sections (site.json `staffOnly`, src/lib/staff-only.mjs) stay out too.
    sitemap({
      filter: (page) =>
        page !== INTERNAL &&
        !page.startsWith(`${INTERNAL}/`) &&
        !UNLISTED.has(page.replace(/\.html$/, '')) &&
        !isStaffOnlyHref(page, site),
      serialize(item) {
        const lastmod = lastmodFor(item.url);
        if (lastmod) item.lastmod = lastmod;
        return item;
      },
    }),
    starlight({
      title: 'Sessionboard Help Center',
      logo: {
        light: './src/assets/wordmark-light.png',
        dark: './src/assets/wordmark-dark.png',
        replacesTitle: true,
        alt: 'Sessionboard',
      },
      favicon: '/favicon.png',
      customCss: ['./src/styles/custom.css', './src/styles/api.css'],
      components: {
        Head: './src/components/Head.astro',
        // Adds the Help Center | API Docs tabs; the API tab's sidebar is set in src/route-data.ts.
        Header: './src/components/Header.astro',
        Sidebar: './src/components/Sidebar.astro',
        PageTitle: './src/components/PageTitle.astro',
        Footer: './src/components/Footer.astro',
        ThemeSelect: './src/components/ThemeSelect.astro',
        SocialIcons: './src/components/SocialIcons.astro',
      },
      sidebar,
      // Keeps staff-only pages out of the Pagefind index.
      routeMiddleware: './src/route-data.ts',
      plugins: [
        starlightLlmsTxt({
          projectName: 'Sessionboard Help Center',
          description:
            'Official Help Center and API documentation for Sessionboard, the speaker and content management platform for conferences, field events, webinars and awards programs.',
          details: [
            'Sessionboard runs the program side of an event on one record: call for papers and abstract management, committee review, the agenda builder, speaker portals and the speaker CRM, awards, session capture and transcription, and publishing to the event website. It integrates with the registration and event tools a team already uses rather than replacing them.',
            '',
            'How to use these files:',
            '- Product how-to guides live under the Guides section; start with Get started, then the module you need (Program, Awards, Webinars, Portals, CRM).',
            '- Connectors with Cvent, Bizzabo, Swoogo and Stova are documented under Apps. iMIS is under Apps too, and Fonteva and Nimble AMS are under the CRM section. Each article says what syncs and in which direction.',
            '- The Public API, webhooks, OAuth for AI clients and the MCP server are documented under /api. A machine-readable index is at /api/llms.txt and the OpenAPI spec is at /api/openapi.json.',
            '- Product marketing pages, comparisons and integration overviews are on https://www.sessionboard.com/ (plain-text guides at https://www.sessionboard.com/llms.txt). Integration overviews are listed at https://www.sessionboard.com/works-with/.',
          ].join('\n'),
          optionalLinks: [
            { label: 'Public API index', url: 'https://learn.sessionboard.com/api/llms.txt', description: 'Guides and reference for the REST API, webhooks and MCP server' },
            { label: 'Sessionboard website', url: 'https://www.sessionboard.com/llms.txt', description: 'Products, integrations and platform overviews for Sessionboard' },
            { label: 'Integrations overview', url: 'https://www.sessionboard.com/works-with/', description: 'How Sessionboard works beside Cvent, Bizzabo, Swoogo, Stova, iMIS, Fonteva, Nimble AMS and more' },
          ],
          exclude: [...staffOnlyGlobs(site), ...(academyPageListed(site) ? [] : [ACADEMY_SLUG])],
        }),
        // /_account/sign-in (the 404 page's sign-in link) is a Worker route, not a page.
        // API endpoint pages and the spec files are generated (src/pages/api, public/api), which
        // the validator cannot see; scripts/api-spec.mjs and tests/api-docs.test.mjs check them.
        starlightLinksValidator({
          errorOnRelativeLinks: false,
          exclude: [
            '/_account/**',
            '/api/reference/*/*',
            '/api/reference/*/*#*',
            '/api/openapi.yaml',
            '/api/openapi.json',
            '/api/llms.txt',
            // Self-serve products' API sections (src/pages/[product]/api) exist only in builds
            // that include the product; tests/api-docs.test.mjs checks their links instead.
            '/sessionboard-*/api',
            '/sessionboard-*/api/**',
            '/sessionboard-*/api#*',
          ],
        }),
      ],
      pagination: true,
      lastUpdated: false,
      social: [{ icon: 'external', label: 'sessionboard.com', href: 'https://www.sessionboard.com' }],
    }),
  ],
});
