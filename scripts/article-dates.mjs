#!/usr/bin/env node
/**
 * Write src/data/article-published.json: slug → YYYY-MM-DD, the day each
 * TechArticle was first published.
 *
 *   node scripts/article-dates.mjs
 *
 * A docs page uses the HubSpot `published_at` when exactly one published legacy
 * article redirects to it (redirects-301.csv + .kb-archive/index.json). Otherwise
 * it uses the commit that added the file, following renames. An API page uses the
 * commit that added its operationId to api-spec/openapi.yaml, and a reference
 * domain page uses the commit that added its slug to src/data/api/layout.json.
 *
 * Refuses to run in a shallow clone, which would record today's commit as the
 * publish date. Needs a full history (`git fetch --unshallow` if you have one).
 */
import { execFile, spawn } from 'node:child_process';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import { listOperations } from '../src/lib/api-docs/urls.mjs';

// Same path split as scripts/api-spec.mjs. Inlined so this script does not import
// api-spec.mjs, which writes the generated spec when it loads.
const PRODUCT_PATHS = {
  marketing: [/^\/v1\/marketing(\/|$)/, /^\/v1\/organization\/\{orgId\}\/marketing(\/|$)/],
  learning: [/^\/v1\/learning(\/|$)/, /^\/v1\/organization\/\{orgId\}\/learning(\/|$)/],
  awards: [/^\/v1\/awards\/workspace(\/|$)/, /^\/v1\/organization\/\{orgId\}\/awards\/workspace(\/|$)/],
  sessions: [/^\/v1\/sessions-workspace(\/|$)/, /^\/v1\/organization\/\{orgId\}\/sessions-workspace(\/|$)/],
  crm: [/^\/v1\/crm(\/|$)/, /^\/v1\/org\/\{orgId\}\/crm(\/|$)/, /^\/v1\/organization\/\{orgId\}\/crm(\/|$)/],
};

function productsOf(path, op) {
  const own = op && op['x-sb-product'];
  if (own) return [].concat(own);
  for (const [product, patterns] of Object.entries(PRODUCT_PATHS)) {
    if (patterns.some((re) => re.test(path))) return [product];
  }
  return ['platform'];
}

function withoutHidden(spec) {
  const out = structuredClone(spec);
  for (const [path, item] of Object.entries(out.paths || {})) {
    for (const [method, op] of Object.entries(item)) {
      if (!METHODS.includes(method) || !op) continue;
      if (op['x-hidden'] === true) delete item[method];
    }
    if (!Object.keys(item).some((k) => METHODS.includes(k))) delete out.paths[path];
  }
  return out;
}

const exec = promisify(execFile);
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'src/data/article-published.json');
const TODAY = new Date().toISOString().slice(0, 10);
const METHODS = ['get', 'post', 'put', 'patch', 'delete'];

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (name.endsWith('.mdx')) acc.push(p);
  }
  return acc;
}

/** Starlight id. foo/index.mdx → foo; the help center home is "index". */
function docsSlug(file) {
  let slug = relative(join(ROOT, 'src/content/docs'), file).replace(/\.mdx$/, '');
  if (slug.endsWith('/index')) slug = slug.slice(0, -'/index'.length);
  return slug;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else quoted = false;
      } else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(cur);
      cur = '';
    } else if (c === '\n') {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = '';
    } else if (c !== '\r') cur += c;
  }
  if (cur || row.length) {
    row.push(cur);
    rows.push(row);
  }
  return rows;
}

function ymdFromMs(value) {
  let n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n < 1e12) n *= 1000;
  const iso = new Date(n).toISOString().slice(0, 10);
  if (iso < '2015-01-01' || iso > TODAY) return null;
  return iso;
}

function earlier(a, b) {
  if (!a) return b;
  if (!b) return a;
  return a < b ? a : b;
}

async function git(args) {
  const { stdout } = await exec('git', args, { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 });
  return stdout;
}

async function addedDate(path) {
  let out = await git(['log', '--follow', '--diff-filter=A', '--format=%cs', '--', path]);
  let lines = out.trim().split('\n').filter(Boolean);
  if (!lines.length) {
    out = await git(['log', '--follow', '--format=%cs', '--', path]);
    lines = out.trim().split('\n').filter(Boolean);
  }
  const date = lines.at(-1);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || date > TODAY) {
    throw new Error(`no publish date for ${path} (${date || 'none'})`);
  }
  return date;
}

async function mapPool(items, size, fn) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: size }, worker));
  return results;
}

/** First day each operationId (or layout "slug") was added, from `git log -p`. */
function firstAdded(path, pattern) {
  return new Promise((resolve, reject) => {
    const child = spawn('git', ['log', '--reverse', '-p', '--format=COMMIT %cs', '--', path], { cwd: ROOT });
    let date = null;
    const found = new Map();
    let buf = '';
    child.stdout.on('data', (chunk) => {
      buf += chunk.toString();
      let nl;
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl);
        buf = buf.slice(nl + 1);
        if (line.startsWith('COMMIT ')) date = line.slice('COMMIT '.length).trim();
        else if (date && line.startsWith('+') && !line.startsWith('+++')) {
          const match = line.match(pattern);
          if (match && !found.has(match[1]) && date <= TODAY) found.set(match[1], date);
        }
      }
    });
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve(found) : reject(new Error(`git log ${path} exited ${code}`))));
  });
}

function hubspotDates() {
  const archive = JSON.parse(readFileSync(join(ROOT, '.kb-archive/index.json'), 'utf8'));
  const byHubSlug = new Map();
  for (const article of archive) {
    const slug = String(article.slug || '').split('/').pop();
    const date = ymdFromMs(article.published_at);
    if (slug && date) byHubSlug.set(slug, date);
  }
  const rows = parseCsv(readFileSync(join(ROOT, 'redirects-301.csv'), 'utf8'));
  const header = rows[0];
  const col = (name) => header.indexOf(name);
  const grouped = new Map();
  for (const row of rows.slice(1)) {
    if (row[col('status')] !== 'PUBLISHED') continue;
    const disposition = (row[col('disposition')] || '').trim();
    if (disposition !== 'imported' && disposition !== 'hand-migrated') continue;
    const newPath = (row[col('new_path')] || '').trim().replace(/^\//, '');
    const oldUrl = row[col('old_url')] || '';
    const hubSlug = oldUrl.split('/').pop();
    const date = byHubSlug.get(hubSlug);
    if (!newPath || !date) continue;
    if (!grouped.has(newPath)) grouped.set(newPath, new Set());
    grouped.get(newPath).add(date);
  }
  const unique = new Map();
  let ambiguous = 0;
  for (const [path, dates] of grouped) {
    if (dates.size === 1) unique.set(path, [...dates][0]);
    else ambiguous++;
  }
  return { unique, ambiguous };
}

const shallow = (await git(['rev-parse', '--is-shallow-repository'])).trim();
if (shallow === 'true') {
  console.error('article-dates: shallow clone — refusing to invent publish dates. Unshallow and rerun.');
  process.exit(1);
}

const files = walk(join(ROOT, 'src/content/docs'));
const gitDates = await mapPool(files, 8, (file) => addedDate(relative(ROOT, file)));
const { unique: hubspot, ambiguous } = hubspotDates();
const dates = {};
let fromHubspot = 0;
files.forEach((file, i) => {
  const slug = docsSlug(file);
  const hub = hubspot.get(slug);
  if (hub && hub < gitDates[i]) fromHubspot++;
  dates[slug] = earlier(gitDates[i], hub);
});

const spec = withoutHidden(yaml.load(readFileSync(join(ROOT, 'api-spec/openapi.yaml'), 'utf8')));
const operationAdded = await firstAdded('api-spec/openapi.yaml', /operationId:\s*['"]?([A-Za-z0-9_-]+)/);
const products = JSON.parse(readFileSync(join(ROOT, 'src/data/api/products.json'), 'utf8')).products;
const byProduct = new Map();
for (const [path, item] of Object.entries(spec.paths || {})) {
  for (const method of METHODS) {
    const op = item?.[method];
    if (!op) continue;
    for (const product of productsOf(path, op)) {
      if (!byProduct.has(product)) byProduct.set(product, { paths: {} });
      const paths = byProduct.get(product).paths;
      paths[path] = paths[path] || {};
      paths[path][method] = op;
    }
  }
}
const missingOps = [];
for (const [product, partial] of byProduct) {
  const base = products[product]?.base;
  if (!base) continue;
  for (const op of listOperations(partial, base)) {
    const slug = `${base.replace(/^\//, '')}/reference/${op.slug}`;
    const date = operationAdded.get(op.op.operationId);
    if (!date) missingOps.push(`${slug} (${op.op.operationId || 'no operationId'})`);
    else dates[slug] = date;
  }
}
if (missingOps.length) {
  console.error(`article-dates: ${missingOps.length} operations have no commit date, e.g. ${missingOps.slice(0, 5).join('; ')}`);
  process.exit(1);
}

const layoutAdded = await firstAdded('src/data/api/layout.json', /"slug":\s*"([a-z0-9-]+)"/);
const layout = JSON.parse(readFileSync(join(ROOT, 'src/data/api/layout.json'), 'utf8'));
for (const domain of layout.reference || []) {
  const slug = `api/reference/${domain.slug}`;
  const date = layoutAdded.get(domain.slug);
  if (!date) {
    console.error(`article-dates: no commit date for reference domain ${domain.slug}`);
    process.exit(1);
  }
  if (!dates[slug]) dates[slug] = date;
}

const ordered = Object.fromEntries(Object.entries(dates).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(OUT, JSON.stringify(ordered, null, 2) + '\n');
console.log(
  `article-published.json: ${Object.keys(ordered).length} pages (${fromHubspot} docs pages use an earlier HubSpot publish date; ${ambiguous} legacy paths were ambiguous and kept the git date)`,
);
