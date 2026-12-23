import { test } from 'node:test';
import assert from 'node:assert/strict';

import { MAX_CHUNK_CHARS, buildChunks, splitSections } from '../src/lib/help-index-chunks.mjs';

const TITLE = 'Review plans';
const accordion = (question, body) =>
  `<details class="sb-accordion"><summary>${question}</summary><div class="sb-accordion-body">${body}</div></details>`;

test('headings still split sections and carry their anchor', () => {
  const html = '<p>Intro text.</p><h2 id="set-up">Set up</h2><p>Steps.</p>';
  const sections = splitSections(html, TITLE);
  assert.deepEqual(
    sections.map((s) => [s.level, s.anchor, s.heading]),
    [
      [1, null, TITLE],
      [2, 'set-up', 'Set up'],
    ],
  );
});

test('each accordion is its own section under the enclosing heading', () => {
  const html =
    '<h2 id="faq">FAQ</h2>' +
    accordion('What emails do reviewers receive?', '<p>An invitation.</p>') +
    accordion('When do due reminders go out?', '<p>7 days and 1 day before.</p>') +
    '<p>More FAQ text.</p>';
  const sections = splitSections(html, TITLE).filter((s) => s.html.replace(/<[^>]+>/g, '').trim());
  assert.deepEqual(
    sections.map((s) => [s.anchor, s.heading, s.question ?? null]),
    [
      ['faq', 'What emails do reviewers receive?', 'What emails do reviewers receive?'],
      ['faq', 'When do due reminders go out?', 'When do due reminders go out?'],
      ['faq', 'FAQ', null],
    ],
  );
});

test('an accordion chunk leads with its question and keeps the heading path', () => {
  const answer = 'Reviewers with reviews still pending get a reminder 7 days and 1 day before the deadline. '.repeat(3);
  const html = '<h2 id="faq">FAQ</h2>' + accordion('When do due reminders go out?', `<p>${answer}</p>`);
  const chunks = buildChunks(splitSections(html, TITLE), TITLE);
  assert.equal(chunks.length, 1);
  assert.deepEqual(chunks[0].headingPath, [TITLE, 'FAQ', 'When do due reminders go out?']);
  assert.equal(chunks[0].anchor, 'faq');
  assert.match(chunks[0].text, /^When do due reminders go out\?\n/);
});

test('a long accordion answer is split, and every piece keeps the question within the size cap', () => {
  const paragraph = `<p>${'Reminders follow the reviewer\u2019s own round deadline. '.repeat(12)}</p>`;
  const html = '<h2 id="faq">FAQ</h2>' + accordion('When do due reminders go out?', paragraph.repeat(4));
  const chunks = buildChunks(splitSections(html, TITLE), TITLE);
  assert.ok(chunks.length > 1, 'expected the answer to split');
  for (const chunk of chunks) {
    assert.match(chunk.text, /^When do due reminders go out\?\n/);
    assert.ok(chunk.text.length <= MAX_CHUNK_CHARS, `chunk is ${chunk.text.length} chars`);
  }
});

test('a page without accordions chunks exactly as before', () => {
  const html = '<p>' + 'Intro sentence for the page. '.repeat(10) + '</p><h3 id="b">Bee</h3><p>' + 'Body. '.repeat(50) + '</p>';
  const chunks = buildChunks(splitSections(html, TITLE), TITLE);
  assert.deepEqual(
    chunks.map((c) => [c.anchor, c.headingPath]),
    [
      [null, [TITLE]],
      ['b', [TITLE, 'Bee']],
    ],
  );
  assert.ok(!chunks.some((c) => c.text.includes('\u00a0')));
});

test('an h4 is its own section under its parent, with its own anchor', () => {
  const html =
    '<h3 id="manage-fields">Manage Fields</h3><p>Pick fields.</p>' +
    '<h4 id="hold-edits">Hold profile edits for approval</h4><p>Turn on Profile changes.</p>' +
    accordion('Who is notified?', '<p>The speaker.</p>') +
    '<p>Decide in Approvals.</p>' +
    '<h3 id="appearance">Appearance</h3><p>Colors.</p>';
  const sections = splitSections(html, TITLE).filter((s) => s.html.replace(/<[^>]+>/g, '').trim());
  assert.deepEqual(
    sections.map((s) => [s.anchor, s.heading, s.parent ?? null]),
    [
      ['manage-fields', 'Manage Fields', null],
      ['hold-edits', 'Hold profile edits for approval', 'Manage Fields'],
      ['hold-edits', 'Who is notified?', 'Hold profile edits for approval'],
      ['hold-edits', 'Hold profile edits for approval', 'Manage Fields'],
      ['appearance', 'Appearance', null],
    ],
  );
});

test('an h4 chunk keeps its heading path and leads with its heading', () => {
  const body = 'Edits wait for organizer approval before they go live in the portal. '.repeat(30);
  const html = `<h3 id="manage-fields">Manage Fields</h3><h4 id="hold-edits">Hold profile edits for approval</h4><p>${body}</p>`;
  const chunks = buildChunks(splitSections(html, TITLE), TITLE).filter((c) => c.anchor === 'hold-edits');
  assert.ok(chunks.length >= 2);
  for (const chunk of chunks) {
    assert.deepEqual(chunk.headingPath, [TITLE, 'Manage Fields', 'Hold profile edits for approval']);
    assert.ok(chunk.text.startsWith('Hold profile edits for approval\n'));
    assert.ok(chunk.text.length <= MAX_CHUNK_CHARS);
  }
});
