// TechArticle author and datePublished.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { articleAuthor, datePublishedFor } from '../src/lib/article-meta.mjs';
import { listOperations } from '../src/lib/api-docs/urls.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (name.endsWith('.mdx')) acc.push(p);
  }
  return acc;
}

test('the author is the Sessionboard organization', () => {
  const author = articleAuthor('https://www.sessionboard.com');
  assert.equal(author['@type'], 'Organization');
  assert.equal(author.name, 'Sessionboard');
  assert.equal(author['@id'], 'https://www.sessionboard.com/#organization');
});

test('an unknown page has no invented publish date', () => {
  assert.equal(datePublishedFor('not-a-real-page'), null);
});

test('every docs page has a real publish date', () => {
  const docs = join(ROOT, 'src/content/docs');
  for (const file of walk(docs)) {
    let slug = relative(docs, file).replace(/\.mdx$/, '');
    if (slug.endsWith('/index')) slug = slug.slice(0, -'/index'.length);
    const date = datePublishedFor(slug);
    assert.ok(date, `${slug} has no datePublished`);
    assert.match(date, DATE);
    assert.ok(date <= new Date().toISOString().slice(0, 10), `${slug} date ${date} is in the future`);
  }
});

test('every Platform API reference page has a publish date', () => {
  const spec = JSON.parse(readFileSync(join(ROOT, 'src/data/api/openapi.json'), 'utf8'));
  for (const op of listOperations(spec, '/api')) {
    const slug = `api/reference/${op.slug}`;
    const date = datePublishedFor(slug);
    assert.ok(date, `${slug} has no datePublished`);
    assert.match(date, DATE);
  }
});
