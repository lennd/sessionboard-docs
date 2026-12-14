import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import site from '../site.json' with { type: 'json' };
import { isSignedInOnlyPath, isSignedInOnlySlug, isStaffOnlyHref, isStaffOnlyPath, isStaffOnlySlug, isStaffTierPath, staffOnlyGlobs } from '../src/lib/staff-only.mjs';
import { findProblems } from '../scripts/check-restricted-terms.mjs';

// The Help Center is public (2026-11-14) with two restricted tiers: staff (site.json staffOnly)
// and signed-in (site.json signedInOnly: registration, check-in, badges, lead scanning, Expo).

test('staff tier: registration, expo, onsite and attend are staff-only, not signed-in-only', () => {
  for (const p of ['/registration/overview', '/expo/floor-plan', '/onsite/web-desk', '/attend/leads', '/participants/attend-app']) {
    assert.equal(isStaffOnlyPath(p, site), true, p);
    assert.equal(isStaffTierPath(p, site), true, p);
    assert.equal(isSignedInOnlyPath(p, site), false, p);
  }
});

test('staff tier: Registration API reference and recipe are super users only (Josh, 2026-11-15)', () => {
  for (const p of ['/api/reference/registration/list-ticket-types', '/api/reference/registration', '/api/recipes/push-registrations-in']) {
    assert.equal(isStaffOnlyPath(p, site), true, p);
    assert.equal(isStaffTierPath(p, site), true, p);
    assert.equal(isSignedInOnlyPath(p, site), false, p);
  }
});

test('signed-in tier: registration-and-expo guide, Expo reference, field events', () => {
  for (const p of ['/api/guides/registration-and-expo', '/api/reference/expo/list-booths', '/field-events/checkin', '/og/field-events--checkin.png']) {
    assert.equal(isStaffOnlyPath(p, site), true, p);
    assert.equal(isStaffTierPath(p, site), false, p);
    assert.equal(isSignedInOnlyPath(p, site), true, p);
  }
  assert.equal(isSignedInOnlySlug('field-events/registration-form', site), true);
});

test('pathways docs are public, including repurpose run (Josh, 2026-11-30)', () => {
  for (const p of [
    '/pathways/overview',
    '/pathways/engagement',
    '/pathways/content',
    '/pathways/approvals-and-messages',
    '/pathways/cohorts',
    '/pathways/surveys',
    '/pathways/app',
    '/pathways/member-app',
    '/pathways/roles-and-permissions',
    '/pathways/repurpose-run',
    '/og/pathways--overview.png',
    '/og/pathways--repurpose-run.png',
    '/images/kb/pathways-setup-checklist.png',
    '/participants/connect-your-assistant',
  ]) {
    assert.equal(isStaffOnlyPath(p, site), false, p);
    assert.equal(isStaffTierPath(p, site), false, p);
    assert.equal(isSignedInOnlyPath(p, site), false, p);
  }
  assert.equal(staffOnlyGlobs(site).some((g) => g === 'pathways' || g === 'pathways/**'), false);
});

test('session attendance, enablement and the other staff subjects stay staff-only', () => {
  for (const p of [
    '/sessions/session-attendance-and-room-fit',
    '/og/sessions--session-attendance-and-room-fit.png',
    '/images/kb/pathways-session-fill-by-session.png',
    '/images/kb/pathways-agenda-room-fit.png',
    '/enablement',
    '/registration/overview',
    '/expo/floor-plan',
    '/onsite/web-desk',
    '/attend/leads',
  ]) {
    assert.equal(isStaffOnlyPath(p, site), true, p);
    assert.equal(isStaffTierPath(p, site), true, p);
    assert.equal(isSignedInOnlyPath(p, site), false, p);
  }
});

test('ordinary pages and every product suite are public', () => {
  for (const p of ['/', '/sessions/accept-decline', '/api/insights/mcp-server', '/api/reference/overview', '/skills/build-the-agenda', '/learning/courses']) {
    assert.equal(isStaffOnlyPath(p, site), false, p);
  }
});

test('every self-serve suite is staff-only; Platform, including Learning, stays public (Josh, 2026-12-08)', () => {
  for (const p of ['/sessionboard-learning/get-started', '/sessionboard-marketing/get-started', '/sessionboard-awards/get-started', '/sessionboard-crm/people', '/sessionboard-sessions/get-started', '/sessionboard-crm/api/mcp-tools']) {
    assert.equal(isStaffOnlyPath(p, site), true, p);
  }
  for (const p of ['/learning/credits', '/learning/courses', '/api/insights/mcp-server', '/api/reference/overview']) {
    assert.equal(isStaffOnlyPath(p, site), false, p);
  }
});

test('every build surface (sitemap, llms.txt, search, noindex) keeps out both tiers', () => {
  assert.equal(isStaffOnlySlug('api/guides/registration-and-expo', site), true);
  assert.equal(isStaffOnlySlug('registration/overview', site), true);
  const globs = staffOnlyGlobs(site);
  assert.ok(globs.includes('field-events/**'));
  assert.ok(globs.includes('registration/**'));
  assert.equal(isStaffOnlyHref('/field-events/checkin', site), true);
  assert.equal(isStaffOnlyHref('/field-events/checkin', site, 'staff'), false);
});

test('no public page mentions a restricted subject, and the public spec has no restricted operation', () => {
  assert.deepEqual(findProblems(), []);
  const spec = JSON.parse(readFileSync(new URL('../public/api/openapi.json', import.meta.url), 'utf8'));
  assert.equal(Object.keys(spec.paths).some((p) => /registration|ticket-types|check-ins|badge-print|booths/.test(p)), false);
});

test('attend/delete-my-data is public (Play Store data-deletion URL, Josh 2026-12-13); the rest of /attend stays staff-only', () => {
  for (const p of ['/attend/delete-my-data', '/attend/delete-my-data/', '/attend/delete-my-data.html', '/og/attend--delete-my-data.png']) {
    assert.equal(isStaffOnlyPath(p, site), false, p);
    assert.equal(isStaffTierPath(p, site), false, p);
    assert.equal(isSignedInOnlyPath(p, site), false, p);
  }
  assert.equal(isStaffOnlySlug('attend/delete-my-data', site), false);
  for (const p of ['/attend', '/attend/leads', '/attend/delete-my-data-old']) assert.equal(isStaffOnlyPath(p, site), true, p);
});
