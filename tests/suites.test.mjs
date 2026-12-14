import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import vm from 'node:vm';

import {
  PLATFORM,
  anySelfServeBuilt,
  availableSuites,
  builtSuites,
  crossSuiteLinks,
  deployedSuites,
  readableSuites,
  staffOnlySuites,
  internalLinks,
  keepEntry,
  keepResult,
  landingTarget,
  resolveSidebar,
  sidebarSlugs,
  suiteForId,
  suiteForPath,
  suiteHeadScript,
} from '../src/lib/suites.mjs';

const root = new URL('..', import.meta.url).pathname;
const live = JSON.parse(readFileSync(join(root, 'src/data/suites.json'), 'utf8'));
// The mechanics below are tested on the live suites with every self-serve suite unreleased,
// so a release (2026-11-14: every suite is public) does not change what they prove.
// Since 2026-12-13 every self-serve suite is `held` (copy in held/self-serve/, not deployed), so the
// machinery is tested on the suite list with `held` lifted: the day a suite comes back it behaves as below.
const unheld = ({ held, ...v }) => v;
const config = { ...live, suites: Object.fromEntries(Object.entries(live.suites).map(([k, v]) => [k, k === 'platform' ? v : { ...unheld(v), released: false }])) };
const ALL = builtSuites(config, { SB_PREVIEW_SUITES: '1' });
const NONE = builtSuites(config, {});

test('every self-serve suite is staff-only, Platform is public (Josh, 2026-12-08: "Lock all self-serve")', () => {
  for (const [key, s] of Object.entries(live.suites)) {
    assert.equal(s.released ?? true, key === 'platform', `${key} released is ${key === 'platform'}`);
  }
});

test('held suites (self-serve offline, 2026-12-13) are not deployed or built, even with a preview flag', () => {
  for (const key of Object.keys(live.suites).filter((k) => k !== PLATFORM)) assert.equal(live.suites[key].held, true, `${key} is held`);
  assert.deepEqual([...deployedSuites(live, {})], [PLATFORM]);
  assert.deepEqual([...builtSuites(live, { SB_PREVIEW_SUITES: '1' })], [PLATFORM]);
  assert.equal(anySelfServeBuilt(deployedSuites(live, {})), false);
});

test('production builds only Platform until a suite is released', () => {
  assert.deepEqual([...NONE], [PLATFORM]);
  assert.equal(anySelfServeBuilt(NONE), false);
  assert.deepEqual([...ALL].sort(), ['awards', 'crm', 'learning', 'marketing', 'platform', 'sessions']);
  assert.deepEqual([...builtSuites(config, { SB_PREVIEW_SUITES: 'learning' })].sort(), ['learning', 'platform']);
  assert.ok(builtSuites({ suites: { ...config.suites, awards: { ...config.suites.awards, released: true } } }, {}).has('awards'));
});

test('a path belongs to a suite only under its own prefix; everything else is Platform', () => {
  assert.equal(suiteForPath('/sessionboard-marketing/get-started', config), 'marketing');
  assert.equal(suiteForPath('/sessionboard-marketing', config), 'marketing');
  assert.equal(suiteForPath('https://learn.sessionboard.com/sessionboard-learning/courses/create-a-course.html', config), 'learning');
  assert.equal(suiteForPath('/sessionboard-awards/', config), 'awards');
  // Platform folders with product-like names stay Platform.
  assert.equal(suiteForPath('/marketing/advocacy', config), PLATFORM);
  assert.equal(suiteForPath('/awards/getting-started', config), PLATFORM);
  assert.equal(suiteForPath('/get-started/marketing', config), PLATFORM);
  assert.equal(suiteForPath('/sessionboard-marketingx/a', config), PLATFORM);
  assert.equal(suiteForId('index', config), PLATFORM);
  assert.equal(suiteForId('sessionboard-awards/programs/open-nominations', config), 'awards');
});

test('the content loader drops unbuilt suites and never a Platform page', () => {
  assert.equal(keepEntry('marketing/advocacy', config, NONE), true);
  assert.equal(keepEntry('sessionboard-marketing/get-started', config, NONE), false);
  assert.equal(keepEntry('sessionboard-marketing/get-started', config, ALL), true);
});

test('landing: ?via= goes to a built suite home; platform/all and unbuilt suites stay put', () => {
  assert.equal(landingTarget({ path: '/', via: 'marketing' }, config, ALL), '/sessionboard-marketing/get-started');
  assert.equal(landingTarget({ path: '/get-started/marketing', via: 'marketing' }, config, ALL), '/sessionboard-marketing/get-started');
  assert.equal(landingTarget({ path: '/sessionboard-marketing/campaigns', via: 'marketing' }, config, ALL), null);
  assert.equal(landingTarget({ path: '/', via: 'platform' }, config, ALL), null);
  assert.equal(landingTarget({ path: '/', via: 'all' }, config, ALL), null);
  assert.equal(landingTarget({ path: '/', via: 'marketing' }, config, NONE), null);
});

test('landing: the remembered suite and the token decide only on the site root', () => {
  assert.equal(landingTarget({ path: '/', remembered: 'awards' }, config, ALL), '/sessionboard-awards/get-started');
  assert.equal(landingTarget({ path: '/sessions/agenda', remembered: 'awards' }, config, ALL), null);
  assert.equal(landingTarget({ path: '/', products: ['learning'] }, config, ALL), '/sessionboard-learning/get-started');
  // Platform plus a self-serve product, or two self-serve products: stay on Platform, switcher shown.
  assert.equal(landingTarget({ path: '/', products: ['platform', 'learning'] }, config, ALL), null);
  assert.equal(landingTarget({ path: '/', products: ['marketing', 'learning'] }, config, ALL), null);
  // Unknown products (signed out, older API) default to Platform.
  assert.equal(landingTarget({ path: '/', products: null }, config, ALL), null);
  assert.equal(landingTarget({ path: '/', products: ['learning'] }, config, NONE), null);
});

test('the switcher lists only the suites the token holds and the build has', () => {
  assert.deepEqual(availableSuites(['awards', 'platform'], config, ALL), ['platform', 'awards']);
  assert.deepEqual(availableSuites(['awards', 'platform'], config, NONE), ['platform']);
  assert.deepEqual(availableSuites(null, config, ALL), []);
});

test('search keeps results inside the reader’s suite in both directions', () => {
  assert.equal(keepResult('/sessionboard-marketing/people/import', 'marketing', config), true);
  assert.equal(keepResult('/marketing/advocacy', 'marketing', config), false);
  assert.equal(keepResult('/sessionboard-learning/courses', 'marketing', config), false);
  assert.equal(keepResult('/marketing/advocacy', PLATFORM, config), true);
  assert.equal(keepResult('/sessionboard-marketing/get-started', PLATFORM, config), false);
});

test('resolveSidebar builds Starlight entries and refuses unknown slugs', () => {
  const entries = [
    { id: 'sessionboard-awards/get-started', data: { title: 'Get started with Sessionboard Awards', sidebar: { label: 'Get started' } } },
    { id: 'sessionboard-awards/review/invite-reviewers', data: { title: 'Invite reviewers' } },
  ];
  const tree = resolveSidebar(
    [{ slug: 'sessionboard-awards/get-started' }, { label: 'Review', items: [{ slug: 'sessionboard-awards/review/invite-reviewers' }] }],
    { entries, currentPath: '/sessionboard-awards/review/invite-reviewers' },
  );
  assert.deepEqual(tree[0], { type: 'link', label: 'Get started', href: '/sessionboard-awards/get-started', isCurrent: false, badge: undefined, attrs: {} });
  assert.equal(tree[1].type, 'group');
  assert.equal(tree[1].entries[0].isCurrent, true);
  assert.throws(() => resolveSidebar([{ slug: 'sessionboard-awards/nope' }], { entries, currentPath: '/' }), /not a page/);
});

test('internal link extraction ignores assets, anchors and externals', () => {
  const src = '[a](/sessionboard-awards/x#y) [b](https://x.com/a) ![c](/images/kb/a.png) <a href="/marketing/advocacy">x</a> [d](#here)';
  assert.deepEqual(internalLinks(src), ['/sessionboard-awards/x', '/marketing/advocacy']);
});

test('crossSuiteLinks flags any link across a suite boundary', () => {
  const problems = crossSuiteLinks(
    [
      { id: 'sessionboard-awards/a', source: '[ok](/sessionboard-awards/b) [bad](/awards/getting-started)' },
      { id: 'sessions/agenda', source: '[bad](/sessionboard-learning/get-started) [ok](/sessions/x)' },
    ],
    config,
  );
  assert.deepEqual(
    problems.map((p) => `${p.id} -> ${p.href}`),
    ['sessionboard-awards/a -> /awards/getting-started', 'sessions/agenda -> /sessionboard-learning/get-started'],
  );
});

// ── The head script, run as the browser runs it ────────────────────────────

function runHead({ path, search = '', cookie = '', publicSuites = ALL }) {
  const replaced = [];
  const attrs = {};
  const doc = {
    cookie,
    documentElement: { setAttribute: (k, v) => (attrs[k] = v) },
  };
  const cookies = [];
  Object.defineProperty(doc, 'cookie', { get: () => cookie, set: (v) => cookies.push(v) });
  const window = {};
  const location = { pathname: path, search, protocol: 'https:', replace: (u) => replaced.push(u) };
  vm.runInNewContext(suiteHeadScript(config, ALL, publicSuites), { document: doc, location, window, URLSearchParams });
  return { replaced, attrs, cookies, state: window.sbSuites };
}

test('head script: ?via=learning remembers the suite and goes to its home', () => {
  const r = runHead({ path: '/', search: '?via=learning' });
  assert.deepEqual(r.replaced, ['/sessionboard-learning/get-started']);
  assert.match(r.cookies[0], /^sb_help_suite=learning; path=\/; SameSite=Lax; Secure$/);
});

test('head script: a suite page stamps its suite and does not move', () => {
  const r = runHead({ path: '/sessionboard-awards/review/invite-reviewers.html', cookie: 'sb_help_suite=awards' });
  assert.deepEqual(r.replaced, []);
  assert.equal(r.attrs['data-sb-suite'], 'awards');
  assert.equal(r.state.here, 'awards');
});

test('head script: remembered suite only redirects the root; ?via=platform clears it', () => {
  assert.deepEqual(runHead({ path: '/', cookie: 'sb_help_suite=marketing' }).replaced, ['/sessionboard-marketing/get-started']);
  assert.deepEqual(runHead({ path: '/sessions/agenda', cookie: 'sb_help_suite=marketing' }).replaced, []);
  const cleared = runHead({ path: '/', search: '?via=platform', cookie: 'sb_help_suite=marketing' });
  assert.deepEqual(cleared.replaced, []);
  assert.match(cleared.cookies[0], /Max-Age=0/);
  assert.equal(cleared.attrs['data-sb-suite'], PLATFORM);
});

test('head script: an unreleased (staff-only) suite is never remembered or landed on, but its pages know their suite', () => {
  const r = runHead({ path: '/', search: '?via=awards', publicSuites: NONE });
  assert.deepEqual(r.replaced, []);
  assert.match(r.cookies[0], /Max-Age=0/);
  assert.deepEqual(runHead({ path: '/', cookie: 'sb_help_suite=awards', publicSuites: NONE }).replaced, []);
  const page = runHead({ path: '/sessionboard-awards/get-started', publicSuites: NONE });
  assert.equal(page.attrs['data-sb-suite'], 'awards');
  assert.equal(page.state.suites.awards.staff, 1);
});

// ── Staff read every suite (Josh, 2026-11-07) ─────────────────────────────

test('every suite is deployed; unreleased ones are the staff-only ones', () => {
  assert.deepEqual([...deployedSuites(config, {})].sort(), Object.keys(config.suites).sort());
  assert.deepEqual([...deployedSuites(config, { SB_PUBLIC_SUITES_ONLY: '1' })].sort(), [...NONE].sort());
  assert.deepEqual(
    staffOnlySuites(config).sort(),
    Object.keys(config.suites).filter((k) => k !== PLATFORM && !config.suites[k].released).sort(),
  );
});

test('staff can read every deployed suite; everyone else only the public ones', () => {
  const deployed = deployedSuites(config, {});
  assert.deepEqual([...readableSuites({ staff: true }, config, deployed, NONE)].sort(), [...deployed].sort());
  assert.deepEqual([...readableSuites({ staff: false, products: ['marketing'] }, config, deployed, NONE)], [...NONE]);
  assert.deepEqual([...readableSuites(null, config, deployed, NONE)], [...NONE]);
});

// ── The suites on disk ─────────────────────────────────────────────────────

const docsDir = join(root, 'src/content/docs');
function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : /\.mdx?$/.test(name) ? [full] : [];
  });
}
// The suites' pages live in held/self-serve/ while self-serve is offline; the checks below cover them
// as if they were in src/content/docs/, so restoring a suite finds it intact.
const heldDir = join(root, 'held/self-serve');
const pages = [
  ...walk(docsDir).map((file) => ({ dir: docsDir, file })),
  ...walk(heldDir).map((file) => ({ dir: heldDir, file })),
].map(({ dir, file }) => ({
  id: relative(dir, file).replace(/\.mdx?$/, '').replace(/\/index$/, ''),
  source: readFileSync(file, 'utf8'),
}));

test('no page links across a suite boundary', () => {
  assert.deepEqual(crossSuiteLinks(pages, config), []);
});

test('each suite sidebar lists every page of its suite and nothing else', () => {
  for (const [key, suite] of Object.entries(config.suites)) {
    if (key === PLATFORM) continue;
    const listed = sidebarSlugs(JSON.parse(readFileSync(join(root, `held/self-serve/sidebars/${suite.sidebar}.sidebar.json`), 'utf8')));
    // A `draft: true` page is left out of production builds, so it has no sidebar entry yet.
    const onDisk = pages
      .filter((p) => suiteForId(p.id, config) === key && !/^draft:\s*true\s*$/m.test(p.source.split(/^---\s*$/m)[1] ?? ''))
      .map((p) => p.id);
    assert.deepEqual([...listed].sort(), [...onDisk].sort(), `${key} sidebar vs ${suite.path}`);
    assert.ok(onDisk.includes(suite.home.slice(1)), `${key} home ${suite.home} exists`);
  }
});

test('Platform sidebar never lists a suite page', () => {
  const platform = sidebarSlugs(JSON.parse(readFileSync(join(root, 'src/sidebar.json'), 'utf8')));
  assert.deepEqual(platform.filter((slug) => suiteForId(slug, config) !== PLATFORM), []);
});

test('suites.mjs normalizes paths exactly like help-scope.mjs', async () => {
  const { normalizePath: a } = await import('../src/lib/suites.mjs');
  const { normalizePath: b } = await import('../src/lib/help-scope.mjs');
  for (const p of ['/a/b.html#x', '/a/b/?q=1', 'https://learn.sessionboard.com/get-started', '/index.html', '/', '', '/sessionboard-awards/index']) {
    assert.equal(a(p), b(p), p);
  }
});

// ── Static files of unreleased suites ────────────────────────────────────

test('unbuiltSuiteFiles lists the screenshots and share images of every suite not built, nothing else', async () => {
  const { mkdtempSync, mkdirSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { unbuiltSuiteFiles } = await import('../src/lib/suites-build.mjs');
  const dist = mkdtempSync(join(tmpdir(), 'sb-suites-dist-'));
  for (const k of ['awards', 'learning']) {
    mkdirSync(join(dist, 'images', 'suites', k), { recursive: true });
    writeFileSync(join(dist, 'images', 'suites', k, 'x.png'), '');
  }
  mkdirSync(join(dist, 'images', 'kb'), { recursive: true });
  writeFileSync(join(dist, 'images', 'kb', 'platform.png'), '');
  mkdirSync(join(dist, 'og'));
  for (const f of ['sessionboard-awards--ask.png', 'sessionboard-learning--site.png', 'awards--getting-started.png', 'marketing--advocacy.png']) writeFileSync(join(dist, 'og', f), '');

  assert.deepEqual(unbuiltSuiteFiles(dist, config, NONE), [
    'images/suites/awards',
    'images/suites/learning',
    'og/sessionboard-awards--ask.png',
    'og/sessionboard-learning--site.png',
  ]);
  assert.deepEqual(unbuiltSuiteFiles(dist, config, builtSuites(config, { SB_PREVIEW_SUITES: 'awards' })), [
    'images/suites/learning',
    'og/sessionboard-learning--site.png',
  ]);
  assert.deepEqual(unbuiltSuiteFiles(dist, config, ALL), []);
});

test('suite screenshots live in their own suite folder', () => {
  for (const page of pages) {
    const suite = suiteForId(page.id, config);
    for (const m of page.source.matchAll(/\]\((\/images\/[^)\s]+)\)/g)) {
      if (suite === PLATFORM) assert.ok(!m[1].startsWith('/images/suites/'), `${page.id} uses a suite image ${m[1]}`);
      else assert.ok(m[1].startsWith(`/images/suites/${suite}/`), `${page.id} image ${m[1]} must be under /images/suites/${suite}/`);
    }
  }
});
