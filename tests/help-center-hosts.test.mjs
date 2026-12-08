import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

import site from '../site.json' with { type: 'json' };
import { ga4LinkerDomains } from '../src/lib/ga4.mjs';

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), 'utf8');

test('support.sessionboard.com is a legacy host, bound like help', () => {
  assert.deepEqual(site.legacyHosts, ['help.sessionboard.com', 'support.sessionboard.com']);
  const wrangler = read('wrangler.toml');
  assert.match(wrangler, /pattern = "help\.sessionboard\.com"\ncustom_domain = true/);
  assert.match(wrangler, /pattern = "support\.sessionboard\.com"\ncustom_domain = true/);
});

test('GA4 linker follows legacy hosts and keeps the single Help Center measurement id', () => {
  const domains = ga4LinkerDomains(site);
  assert.ok(domains.includes('support.sessionboard.com'));
  assert.ok(domains.includes('help.sessionboard.com'));
  assert.ok(domains.includes('learn.sessionboard.com'));
  assert.ok(domains.includes('www.sessionboard.com'));
  const head = read('src/components/Head.astro');
  assert.match(head, /G-Y3H82ZJMKG/);
  assert.doesNotMatch(head, /G-FMG151L6ME/);
  assert.match(head, /ga4LinkerDomains\(site\)/);
});

test('public pages carry the marketing site tag set, and GTM starts after gtag.js', () => {
  const head = read('src/components/Head.astro');
  for (const id of ['GTM-T69ZL692', 'AW-10960876464', "HUBSPOT_PORTAL_ID = '657654'", "RB2B_KEY = 'GNLKQHMEGQ6Q'"]) {
    assert.ok(head.includes(id), id);
  }
  // GTM starts after gtag.js so the container reuses it.
  assert.match(head, /g\.onload=g\.onerror=loadGTM/);
  assert.equal(head.match(/googletagmanager\.com\/gtm\.js/g).length, 1);
  // The container sends the page_view; a second one from our config doubles every page in GA4.
  assert.match(head, /send_page_view:false/);
  assert.doesNotMatch(head, /send_page_view:true,/);
  // The container's page_view reads its page params from the data layer.
  assert.match(head, /event:'site_page_meta',page_type:'help_center'/);
  // Tracking only: no chat widget on the Help Center.
  assert.match(head, /hsConversationsSettings=\{loadImmediately:false\}/);
  // RB2B verifies its snippet as shipped, so it is its own script and not part of the deferred loader.
  assert.match(head, /<script is:inline set:html=\{rb2bJs\} \/>/);
  // Staff-only and unlisted pages take the first branch and carry no tags.
  const internalBranch = head.slice(head.indexOf('{isInternal ? ('), head.indexOf(') : ('));
  assert.doesNotMatch(internalBranch, /marketingJs|rb2bJs/);
});

test('the release-notes email widget is not a second h1', () => {
  for (const rel of [
    'src/components/ReleaseNotesSubscribe.astro',
    'src/components/ReleaseNotesUpdatesDialog.astro',
    'src/components/Footer.astro',
  ]) {
    const src = read(rel);
    assert.doesNotMatch(src, /<h1[\s>]/, rel);
    assert.doesNotMatch(src, /headingLevel="h1"/, rel);
    assert.doesNotMatch(src, /['"]h1['"]/, rel);
  }
  assert.match(read('src/components/ReleaseNotesUpdatesDialog.astro'), /headingLevel="h2"/);
  assert.match(read('src/components/PageTitle.astro'), /<h1 id="_top">/);
});

test('IndexNow is already wired: one public key file, submitted from Docs CI', () => {
  const keys = readdirSync(new URL('../public/', import.meta.url)).filter((name) => /^[0-9a-f]{32}\.txt$/.test(name));
  assert.equal(keys.length, 1);
  const key = read(`public/${keys[0]}`).trim();
  assert.equal(`${key}.txt`, keys[0]);
  assert.match(read('.github/workflows/docs-ci.yml'), /node scripts\/indexnow-submit\.mjs/);
  assert.match(read('scripts/indexnow-submit.mjs'), /sitemap-index\.xml/);
});
