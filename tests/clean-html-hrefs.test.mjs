import assert from 'node:assert/strict';
import { test, describe } from 'node:test';

import { cleanHref, cleanHtmlHrefs, stripHtmlPath } from '../src/lib/clean-html-hrefs.mjs';

describe('stripHtmlPath', () => {
  test('strips a file suffix', () => {
    assert.equal(stripHtmlPath('/agents/overview.html'), '/agents/overview');
  });
  test('turns index.html into the parent, or / at the root', () => {
    assert.equal(stripHtmlPath('/index.html'), '/');
    assert.equal(stripHtmlPath('index.html'), '/');
    assert.equal(stripHtmlPath('/get-started/index.html'), '/get-started');
  });
  test('leaves a clean path alone', () => {
    assert.equal(stripHtmlPath('/agents/overview'), '/agents/overview');
  });
});

describe('cleanHref', () => {
  test('strips .html on a root-relative href and keeps the hash', () => {
    assert.equal(cleanHref('/agents/overview.html#personas'), '/agents/overview#personas');
  });
  test('strips .html on a same-host absolute href', () => {
    assert.equal(
      cleanHref('https://learn.sessionboard.com/agents/overview.html'),
      'https://learn.sessionboard.com/agents/overview',
    );
  });
  test('leaves a third-party .html href alone', () => {
    const href = 'https://example.com/manual.html';
    assert.equal(cleanHref(href), href);
  });
  test('leaves a clean Help Center href alone', () => {
    const href = 'https://learn.sessionboard.com/agents/overview';
    assert.equal(cleanHref(href), href);
  });
  test('leaves mailto and in-page hashes alone', () => {
    assert.equal(cleanHref('mailto:hello@example.com'), 'mailto:hello@example.com');
    assert.equal(cleanHref('#section'), '#section');
  });
});

describe('cleanHtmlHrefs', () => {
  test('rewrites sidebar and pagination hrefs in a page', () => {
    const html =
      '<nav><a href="/index.html">Home</a><a href="/agents/overview.html">Overview</a></nav>' +
      '<a href="https://learn.sessionboard.com/get-started.html">Start</a>' +
      '<a href="https://example.com/file.html">External</a>';
    assert.equal(
      cleanHtmlHrefs(html),
      '<nav><a href="/">Home</a><a href="/agents/overview">Overview</a></nav>' +
        '<a href="https://learn.sessionboard.com/get-started">Start</a>' +
        '<a href="https://example.com/file.html">External</a>',
    );
  });
});
