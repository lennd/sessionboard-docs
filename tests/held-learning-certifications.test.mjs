import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { heldLearningCertificationsTarget } from '../src/lib/held-suite-redirects.mjs';

test('retired Learning certifications URLs 301 to the Platform certifications guide', () => {
  for (const path of [
    '/sessionboard-learning/certifications',
    '/sessionboard-learning/certifications/',
    '/sessionboard-learning/certifications/create-a-certification',
    '/sessionboard-learning/certifications/create-a-certification/',
    '/sessionboard-learning/certifications/create-a-certification.html',
  ]) {
    assert.equal(heldLearningCertificationsTarget(path), '/learning/certifications', path);
  }
});

test('other held Learning URLs are left to the generic suite redirect', () => {
  assert.equal(heldLearningCertificationsTarget('/sessionboard-learning/get-started'), null);
  assert.equal(heldLearningCertificationsTarget('/sessionboard-learning/courses/create-a-course'), null);
  assert.equal(heldLearningCertificationsTarget('/learning/certifications'), null);
});

test('the Worker 301s those certifications paths before the held-suite 302', () => {
  const worker = readFileSync(new URL('../worker.js', import.meta.url), 'utf8');
  const certAt = worker.indexOf('heldLearningCertificationsTarget(url.pathname)');
  const heldAt = worker.indexOf('heldSuiteTarget(url.pathname)');
  assert.ok(certAt > 0, 'worker.js calls heldLearningCertificationsTarget');
  assert.ok(heldAt > certAt, 'certifications 301 is checked before the held-suite 302');
  assert.match(worker, /\$\{certificationsTarget\}\$\{url\.search\}`, 301\)/);
});
