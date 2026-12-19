import { test } from 'node:test';
import assert from 'node:assert/strict';
import { labelsInSource } from '../scripts/lib/labels.mjs';

const texts = (src, jsx = true) => labelsInSource(src, { jsx }).map((l) => l.text);

test('JSX text written with an entity is read as the label people see', () => {
  assert.ok(texts('<h3>\n  Attendance &amp; engagement\n</h3>').includes('Attendance & engagement'));
});

test('both branches of a label ternary are labels', () => {
  const t = texts("<Button>{p.recap_sent_at ? 'Send again' : 'Send this recap'}</Button>");
  assert.ok(t.includes('Send again'));
  assert.ok(t.includes('Send this recap'));
});

test('option labels: object literals and [value, label] pairs', () => {
  const t = texts("const TABS = [{ id: 'instagram', label: 'Instagram' }]; const F = [['all', 'Everyone'], ['no_show', 'No-shows']];", false);
  assert.ok(t.includes('Instagram'));
  assert.ok(t.includes('Everyone'));
  assert.ok(t.includes('No-shows'));
});

test('ternaries and pairs of plain values are not labels', () => {
  const t = texts("const a = x ? 'asc' : 'desc'; const b = ['id', 'name'];");
  assert.deepEqual(t, []);
});
