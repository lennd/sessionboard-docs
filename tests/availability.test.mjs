import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { availabilityFacts, availabilityText } from '../src/lib/availability.mjs';

const contract = JSON.parse(readFileSync(new URL('../src/data/product-contract.json', import.meta.url), 'utf8'));

test('nothing declared means no box and no Ask chunk', () => {
  assert.equal(availabilityFacts({}, contract), null);
  assert.equal(availabilityText(null, 'Any'), '');
});

test('a CSM-enabled feature tells Ask who turns it on, once', () => {
  const text = availabilityText(availabilityFacts({ features: ['exhibitors'] }, contract), 'Exhibitors');
  assert.match(text, /^Exhibitors: available with /);
  assert.match(text, /How to turn on Exhibitors: /);
  assert.match(text, /Customer Success Manager/);
  assert.equal(text.match(/Sessionboard turns this on for you/g)?.length ?? 0, 0);
});

test('an included feature says which product brings it and drops the CSM line', () => {
  const f = availabilityFacts({ features: ['contracts'], included_with: 'crm', enable_path: 'Contracts has its own switch' }, contract);
  assert.equal(f.sessionboardEnables, false);
  const text = availabilityText(f, 'Contracts');
  assert.match(text, /included with CRM\. Comes with CRM; nothing extra to buy\./);
  assert.match(text, /How to turn on Contracts: Contracts has its own switch\./);
  assert.doesNotMatch(text, /Sessionboard turns this on/);
});

test('enable_path and permissions come through as written', () => {
  const f = availabilityFacts({ enable_path: 'Event Settings → Features → Awards', cs_enabled: true, permissions: ['x_perm'] }, contract);
  const text = availabilityText(f, 'Awards');
  assert.match(text, /How to turn on Awards: Event Settings → Features → Awards\./);
  assert.match(text, /Sessionboard turns this on for you/);
  assert.match(text, /Requires the x_perm permission\./);
});
