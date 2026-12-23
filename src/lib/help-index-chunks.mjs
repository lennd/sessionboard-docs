/**
 * Chunking for the Help Center index (scripts/build-help-index.mjs): rendered
 * article HTML → heading-scoped, embeddable text chunks. Kept apart from the
 * build script so it can be tested without a built dist/.
 */

// Chunk sizing mirrors the transcript corpus (lib/jobs/corpus-embed.js), which
// is tuned for the same embedding model.
export const MAX_CHUNK_CHARS = 1200;
export const MIN_CHUNK_CHARS = 200;
/**
 * Below this, a chunk cannot carry meaning on its own — "Tip", "Step 1", a
 * card-grid link label, the tail of a hard split. Embedded as-is it becomes a
 * near-random vector that can outrank a real answer, so these are folded into a
 * neighbour rather than kept or discarded.
 */
export const SLIVER_CHARS = 40;

const ENTITIES = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&nbsp;': ' ',
  '&hellip;': '…',
  '&mdash;': '—',
  '&ndash;': '–',
};

/** Rendered HTML → the plain text that gets embedded. */
export function toText(html) {
  return html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    // Starlight puts a visually-hidden "Section titled “…”" span inside every
    // heading anchor. It is invisible to readers but would otherwise prefix a
    // third of the corpus, diluting those chunks' embeddings with boilerplate.
    .replace(/<span\b[^>]*\bclass="[^"]*\bsr-only\b[^"]*"[^>]*>[\s\S]*?<\/span>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    // `</td>` and `</th>` break to a newline too: a wide table row is otherwise
    // one unbroken line with nowhere to split a chunk.
    .replace(/<\/(p|div|li|h[1-6]|tr|td|th|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .replace(/&[a-z]+;/gi, (entity) => ENTITIES[entity.toLowerCase()] ?? ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

// ── chunking ───────────────────────────────────────────────────────────────

/**
 * Split article HTML into heading-scoped sections.
 *
 * Starlight gives every heading an `id`, which becomes the chunk's anchor — so
 * a retrieved chunk deep-links to the exact step rather than the page top.
 *
 * Each accordion (`<details><summary>`, the FAQ pattern) is a section of its
 * own too: its question becomes the section's heading and leads its text, and
 * it keeps the enclosing heading's anchor. Without this, a page of twenty FAQ
 * answers is one long section, cut at arbitrary paragraph or word boundaries,
 * and an answer's second half no longer carries the question it answers.
 *
 * An `<h4>` is a section of its own as well, under its h2/h3 parent, with its
 * own anchor and its heading leading every piece. Before, an h4 was body text
 * inside a long parent section, so its subject never reached the heading path
 * and the step it names lost to shorter pages on retrieval.
 */
export function splitSections(html, title) {
  const boundaryRe =
    /<h([234])\b([^>]*)>([\s\S]*?)<\/h\1>|<summary\b[^>]*>([\s\S]*?)<\/summary>|<\/details\s*>/gi;
  const sections = [];
  let lastIndex = 0;
  let heading = { level: 1, anchor: null, heading: title };
  // The h4 we are inside, if any; an h2/h3 ends it.
  let sub = null;
  let current = heading;

  let match;
  while ((match = boundaryRe.exec(html)) !== null) {
    sections.push({ ...current, html: html.slice(lastIndex, match.index) });
    const [, level, attrs, inner, summary] = match;
    const anchorOf = () => /id="([^"]+)"/.exec(attrs)?.[1] ?? null;
    if (level === '4') {
      const text = toText(inner);
      sub = {
        level: 4,
        anchor: anchorOf() ?? heading.anchor,
        heading: text,
        parent: heading.level === 1 ? null : heading.heading,
        lead: text,
      };
      current = sub;
    } else if (level) {
      heading = {
        level: Number(level),
        anchor: anchorOf(),
        heading: toText(inner),
      };
      sub = null;
      current = heading;
    } else if (summary !== undefined) {
      const question = toText(summary);
      const owner = sub ?? heading;
      current = {
        level: 4,
        anchor: owner.anchor,
        heading: question,
        parent: owner.level === 1 ? null : owner.heading,
        question,
      };
    } else {
      // Text after an accordion closes belongs to the heading again.
      current = sub ?? heading;
    }
    lastIndex = match.index + match[0].length;
  }
  sections.push({ ...current, html: html.slice(lastIndex) });

  return sections;
}

/**
 * Sections → embeddable chunks.
 *
 * Small sections merge into their predecessor and oversized ones split on
 * paragraph boundaries, so a chunk is never a two-word sliver nor a wall of
 * text that dilutes its own embedding.
 */
export function buildChunks(sections, title) {
  const chunks = [];

  const push = (section, text) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const headingPath =
      section.level === 1 || section.heading === title
        ? [title]
        : [title, section.parent, section.heading].filter(Boolean);
    // An accordion answer leads with its question in every piece, so each
    // chunk still says what it answers once the section is split.
    const lead = section.question || section.lead ? `${section.question || section.lead}\n` : '';
    const budget = MAX_CHUNK_CHARS - lead.length;

    // Last-resort bound. Paragraph splitting handles prose, but a single
    // unbroken run — one enormous table cell, a pasted block — has no boundary
    // to split on, and an oversized chunk both dilutes its embedding and risks
    // the model's input limit. Break on whitespace so words stay intact.
    let rest = trimmed;
    while (rest.length > budget) {
      const window = rest.slice(0, budget);
      const cut = window.lastIndexOf(' ') > MIN_CHUNK_CHARS ? window.lastIndexOf(' ') : budget;
      chunks.push({ anchor: section.anchor, headingPath, text: lead + rest.slice(0, cut).trim() });
      rest = rest.slice(cut).trim();
    }
    if (rest) chunks.push({ anchor: section.anchor, headingPath, text: lead + rest });
  };

  for (const section of sections) {
    const text = toText(section.html);
    if (!text) continue;
    const lead = section.question || section.lead ? `${section.question || section.lead}\n` : '';
    const budget = MAX_CHUNK_CHARS - lead.length;

    if (text.length <= budget) {
      const previous = chunks[chunks.length - 1];
      // Merge a sliver forward only when it belongs to the same heading, so a
      // heading's own anchor is never lost to its neighbour.
      if (
        previous &&
        text.length < MIN_CHUNK_CHARS &&
        previous.anchor === section.anchor &&
        previous.text.length + lead.length + text.length <= MAX_CHUNK_CHARS
      ) {
        previous.text += `\n${lead}${text}`;
        continue;
      }
      push(section, text);
      continue;
    }

    let buffer = '';
    for (const paragraph of text.split('\n')) {
      if (buffer && buffer.length + paragraph.length + 1 > budget) {
        push(section, buffer);
        buffer = '';
      }
      buffer = buffer ? `${buffer}\n${paragraph}` : paragraph;
    }
    push(section, buffer);
  }

  return coalesceSlivers(chunks);
}

/**
 * Fold sub-meaningful chunks into an adjacent one, keeping the neighbour's
 * anchor. An article that is nothing but a sliver keeps it — one weak chunk
 * beats being unfindable.
 */
function coalesceSlivers(chunks) {
  if (chunks.length <= 1) return chunks;

  const out = [];
  for (const chunk of chunks) {
    const previous = out[out.length - 1];
    if (
      chunk.text.length < SLIVER_CHARS &&
      previous &&
      previous.text.length + chunk.text.length <= MAX_CHUNK_CHARS
    ) {
      previous.text += `\n${chunk.text}`;
      continue;
    }
    out.push(chunk);
  }

  // A sliver in first position has no predecessor to merge into, so it merges
  // forward instead.
  if (out.length > 1 && out[0].text.length < SLIVER_CHARS) {
    const [first, second, ...rest] = out;
    if (first.text.length + second.text.length <= MAX_CHUNK_CHARS) {
      return [{ ...second, text: `${first.text}\n${second.text}` }, ...rest];
    }
  }

  return out;
}

