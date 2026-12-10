/**
 * Markdown twin of one built Help Center page.
 *
 * Same idea as the marketing site (sessionboard-tam/growth-pages: markdown-twins.js + the
 * index.md files site_files.py writes): every public page gets a Markdown copy that the
 * Worker serves at `<page>.md` and to `Accept: text/markdown` on the page URL.
 *
 * The source here is the built HTML `<main>` (the article, without the sidebar, header and
 * table of contents), so generated API reference pages (src/pages/api/reference) get a twin
 * the same way as MDX articles. Page chrome that is not article content (breadcrumbs,
 * prev/next, the release-notes subscribe dialog, the footer CTA, scripts, icons, the API
 * "Try it" console) is dropped; interactive widgets that carry text (training-video
 * chapters, tabs) keep their text.
 */
import { parseHTML } from 'linkedom';
import rehypeParse from 'rehype-parse';
import rehypeRemark from 'rehype-remark';
import remarkGfm from 'remark-gfm';
import remarkStringify from 'remark-stringify';
import { unified } from 'unified';

const DROP = [
  'script', 'style', 'svg', 'noscript', 'template', 'link', 'dialog', 'form', 'input', 'select', 'textarea',
  'nav.sb-breadcrumbs', 'footer', 'aside.sb-footer-cta', 'a.sl-anchor-link', '.sr-only', '.api-tryit',
  '.sb-sub', '.copy',
].join(', ');

const pipeline = unified()
  .use(rehypeParse, { fragment: true })
  .use(rehypeRemark)
  .use(remarkGfm)
  .use(remarkStringify, { bullet: '-', fences: true, rule: '-', emphasis: '*', listItemIndent: 'one' });

const squash = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

function unwrap(el) {
  const parent = el.parentNode;
  while (el.firstChild) parent.insertBefore(el.firstChild, el);
  parent.removeChild(el);
}

/** Expressive Code: put the language on <code> as `language-x`, which hast-util-to-mdast reads. */
function fixCodeBlocks(main) {
  for (const fig of main.querySelectorAll('.expressive-code')) {
    const pre = fig.querySelector('pre');
    const code = pre?.querySelector('code');
    const lang = pre?.getAttribute('data-language');
    if (code && lang && lang !== 'plaintext' && lang !== 'text') code.setAttribute('class', `language-${lang}`);
    // Copy buttons and terminal captions are UI.
    for (const el of fig.querySelectorAll('figcaption, .copy')) el.remove();
  }
}

/** Starlight tabs: one labelled block per panel, all panels kept. */
function expandTabs(main, document) {
  for (const tabs of main.querySelectorAll('starlight-tabs')) {
    const labels = [...tabs.querySelectorAll('[role="tab"]')].map((t) => squash(t.textContent));
    const panels = [...tabs.querySelectorAll(':scope > [role="tabpanel"]')];
    const box = document.createElement('div');
    panels.forEach((panel, i) => {
      panel.removeAttribute('hidden');
      if (labels[i]) {
        const p = document.createElement('p');
        const strong = document.createElement('strong');
        strong.textContent = `${labels[i]}:`;
        p.appendChild(strong);
        box.appendChild(p);
      }
      box.appendChild(panel);
    });
    for (const list of tabs.querySelectorAll('.tablist-wrapper')) list.remove();
    tabs.replaceWith(box);
  }
}

/** Availability box (a <dl> of divs): one bullet per row, "Term: value". */
function flattenAvailability(main, document) {
  for (const aside of main.querySelectorAll('aside.sb-availability')) {
    const ul = document.createElement('ul');
    for (const row of aside.querySelectorAll('dl > div')) {
      const dt = squash(row.querySelector('dt')?.textContent);
      const dd = squash(row.querySelector('dd')?.textContent).replace(/\s*·\s*/g, ' · ');
      const li = document.createElement('li');
      li.textContent = dt ? `${dt}: ${dd}` : dd;
      ul.appendChild(li);
    }
    aside.replaceWith(ul);
  }
}

/** API field lists: "name (type, in) — description" on one line per field. */
function flattenApiFields(main, document) {
  for (const head of main.querySelectorAll('.api-field-head')) {
    const parts = [...head.children].map((c) => squash(c.textContent)).filter(Boolean);
    if (!parts.length) continue;
    const [name, ...rest] = parts;
    head.textContent = rest.length ? `${name} (${rest.join(', ')})` : name;
  }
  for (const bar of main.querySelectorAll('.api-endpoint-bar')) {
    const method = squash(bar.querySelector('.api-method')?.textContent);
    const path = squash(bar.querySelector('.api-endpoint-path')?.textContent);
    if (method || path) {
      const p = document.createElement('p');
      p.innerHTML = `<strong>${method}</strong> <code></code>`;
      p.querySelector('code').textContent = path;
      bar.replaceWith(p);
    }
  }
  for (const h of main.querySelectorAll('.api-response-head')) {
    h.textContent = [...h.childNodes].map((n) => squash(n.textContent)).filter(Boolean).join(' ');
  }
}


const BLOCK = new Set(['address','article','aside','blockquote','details','div','dl','dd','dt','fieldset','figcaption','figure','footer','form','h1','h2','h3','h4','h5','h6','header','hr','li','main','nav','ol','p','pre','section','table','tbody','td','tfoot','th','thead','tr','ul','video','iframe']);
const isBlock = (n) => n && n.nodeType === 1 && BLOCK.has(n.tagName.toLowerCase());

/**
 * Adjacent inline elements with no whitespace between them ("0:02" + "Deciding…", a training
 * video's eyebrow + title + summary) would run together in Markdown. Put a space between them.
 */
function spaceInlineSiblings(main, document) {
  for (const parent of [main, ...main.querySelectorAll('*')]) {
    if (parent.closest?.('pre, code, table')) continue;
    const kids = [...parent.childNodes];
    for (let i = 0; i < kids.length - 1; i += 1) {
      const a = kids[i];
      const b = kids[i + 1];
      if (a.nodeType !== 1 || b.nodeType !== 1 || isBlock(a) || isBlock(b)) continue;
      if (['br', 'img'].includes(a.tagName.toLowerCase()) || ['br', 'img'].includes(b.tagName.toLowerCase())) continue;
      if (!squash(a.textContent) || !squash(b.textContent)) continue;
      parent.insertBefore(document.createTextNode(' '), b);
    }
  }
}

/** Starlight asides (Tip / Note / Caution / Danger) → a Markdown blockquote starting with the label. */
function asidesToQuotes(main, document) {
  for (const aside of [...main.querySelectorAll('aside.starlight-aside')]) {
    const label = squash(aside.querySelector('.starlight-aside__title')?.textContent) || squash(aside.getAttribute('aria-label'));
    const content = aside.querySelector('.starlight-aside__content') || aside;
    const quote = document.createElement('blockquote');
    if (label) {
      const p = document.createElement('p');
      const strong = document.createElement('strong');
      strong.textContent = `${label}:`;
      p.appendChild(strong);
      quote.appendChild(p);
    }
    while (content.firstChild) quote.appendChild(content.firstChild);
    aside.replaceWith(quote);
  }
}

/** Training-video caption: eyebrow, title and summary each on their own line. */
function splitTrainingHead(main, document) {
  for (const cap of main.querySelectorAll('figcaption.sb-training__head')) {
    for (const part of [...cap.children]) {
      const p = document.createElement('p');
      while (part.firstChild) p.appendChild(part.firstChild);
      cap.insertBefore(p, part);
      part.remove();
    }
  }
}

/** Training-video chapters are <button>s; keep their text. */
function unwrapButtons(main) {
  for (const b of [...main.querySelectorAll('button')]) unwrap(b);
}

/** Card tiles (home, hubs): one link wrapping a title, a blurb and a "→". One bullet per card: [Title](url): blurb. */
function tidyCards(main, document) {
  for (const tile of [...main.querySelectorAll('a.sb-start-tile')]) {
    const href = tile.getAttribute('href');
    const title = squash(tile.querySelector('.sb-start-title')?.textContent);
    const body = squash(tile.querySelector('.sb-start-body')?.textContent);
    const li = document.createElement('li');
    const a = document.createElement('a');
    if (href) a.setAttribute('href', href);
    a.textContent = title || href || '';
    li.appendChild(a);
    if (body) li.appendChild(document.createTextNode(`: ${body}`));
    tile.replaceWith(li);
  }
  for (const grid of [...main.querySelectorAll('.sb-start-grid')]) {
    const ul = document.createElement('ul');
    while (grid.firstChild) ul.appendChild(grid.firstChild);
    grid.replaceWith(ul);
  }
}

/** In-app deep links (`<a data-sb-route>` with no href) and empty links become plain text. */
function fixLinks(main, origin) {
  for (const a of [...main.querySelectorAll('a')]) {
    const href = a.getAttribute('href');
    if (!href || href.trim() === '') {
      unwrap(a);
      continue;
    }
    // Root-relative, like llms-full.txt: check-public-exports treats `](/slug)` as a link, not the page.
  }
  for (const img of main.querySelectorAll('img[src]')) {
    const src = img.getAttribute('src');

  }
}

/** <video src> → a link to the video, so the twin names it. */
function linkVideos(main, document) {
  for (const v of [...main.querySelectorAll('video')]) {
    const src = v.getAttribute('src') || v.querySelector('source')?.getAttribute('src');
    if (!src) {
      v.remove();
      continue;
    }
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.setAttribute('href', src);
    a.textContent = `Video: ${squash(v.getAttribute('title')) || src}`;
    p.appendChild(a);
    v.replaceWith(p);
  }
  for (const f of [...main.querySelectorAll('iframe[src]')]) {
    const p = document.createElement('p');
    const a = document.createElement('a');
    a.setAttribute('href', f.getAttribute('src'));
    a.textContent = squash(f.getAttribute('title')) || f.getAttribute('src');
    p.appendChild(a);
    f.replaceWith(p);
  }
}

/**
 * @param {string} html built page
 * @param {{ url: string, origin: string }} opts canonical URL of the page and site origin
 * @returns {string | null} Markdown, or null when the page has no <main>
 */
export function pageToMarkdown(html, { url, origin }) {
  const { document } = parseHTML(html);
  const main = document.querySelector('main');
  if (!main) return null;

  const title =
    squash(main.querySelector('h1')?.textContent) ||
    squash(document.querySelector('title')?.textContent).replace(/\s*\|\s*Sessionboard.*$/, '');
  const desc = squash(document.querySelector('meta[name="description"]')?.getAttribute('content'));

  for (const el of [...main.querySelectorAll(DROP)]) el.remove();
  fixCodeBlocks(main);
  expandTabs(main, document);
  unwrapButtons(main);
  spaceInlineSiblings(main, document);
  flattenAvailability(main, document);
  flattenApiFields(main, document);
  asidesToQuotes(main, document);
  splitTrainingHead(main, document);
  linkVideos(main, document);
  tidyCards(main, document);
  fixLinks(main, origin);

  // A heading left with nothing under it (the API "Try it" console is an interactive widget we drop).
  for (const h of [...main.querySelectorAll('h2, h3, h4')]) {
    let n = h.nextSibling;
    while (n && n.nodeType === 3 && !squash(n.textContent)) n = n.nextSibling;
    const nextIsHeading = n && n.nodeType === 1 && /^h[1-6]$/i.test(n.tagName);
    if (!n || nextIsHeading) h.remove();
  }

  // The H1 is written once, at the top, with the description under it.
  const h1 = main.querySelector('h1');
  if (h1) h1.remove();

  let body = String(pipeline.processSync(main.innerHTML)).trim();
  // Linked images that are only a poster link: fine. Collapse 3+ blank lines.
  body = body.replace(/\n{3,}/g, '\n\n');

  const head = [`# ${title}`, `URL: ${url}`];
  const plain = (t) => squash(t).replace(/[*_`\\]/g, '');
  if (desc && !plain(body).includes(plain(desc))) head.push(desc);
  return `${head.join('\n\n')}\n\n${body}\n`;
}
