/**
 * Meta descriptions Google shows in full are about 155 characters. Longer ones are cut
 * mid-sentence in search results. This keeps a whole leading clause, the keywords at the
 * start of the description, and a finished sentence.
 *
 * Used for the `<meta name="description">` tag. Callers that store the description
 * (article frontmatter, API endpoint pages) should save this result so the tag, the
 * share description and JSON-LD agree. Generated skill pages keep their catalog summary
 * as the article opening; only the meta tag is shortened.
 */

const MAX = 155;
const MIN = 70;
// check-style fails a description that ends on one of these (scripts/check-style.mjs).
// "to" and "in" are allowed there; they are still poor endings for a cut clause, so
// a cut backs up past them when another cut still fits.
const STYLE_END = /\b(that|the|and|with|for|of|is|are|will|can|a|an)\.?$/i;
const WEAK_END = /\b(that|the|and|with|for|of|is|are|will|can|a|an|to|or|your|its|from|by|on|in|into|as|their)\.?$/i;
// "and a day." is a list item sliced off "a day, session or event", not a sentence.
const SPLIT_ITEM = /\band (a|an|the) [\w'-]+\.$/i;

function finish(piece) {
  let text = piece.replace(/[\s,;:–—-]+$/g, '').trim();
  if (!text) return '';
  if (!/[.!?]$/.test(text)) text += '.';
  return text;
}

/** Indexes of clause breaks that are not inside parentheses. */
function breakIndexes(text) {
  const cuts = [];
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    else if (depth === 0 && (ch === ',' || ch === ';' || ch === ':')) cuts.push(i);
    else if (depth === 0 && text.startsWith(' — ', i)) cuts.push(i);
    else if (depth === 0 && text.startsWith(' – ', i)) cuts.push(i);
    else if (depth === 0 && text.startsWith(' - ', i)) cuts.push(i);
  }
  return cuts;
}

function acceptable(text, { weak = true } = {}) {
  if (text.length < MIN || text.length > MAX) return false;
  if ((text.match(/\(/g) || []).length !== (text.match(/\)/g) || []).length) return false;
  if (STYLE_END.test(text)) return false;
  // A cut at "speakers'," or "Sessionboard's:" leaves a dangling possessive.
  if (weak && (WEAK_END.test(text) || SPLIT_ITEM.test(text) || /,\s+in turn\.$/i.test(text) || /'s?\.$/.test(text))) return false;
  return true;
}

/**
 * @param {string} description
 * @returns {string} the description, shortened to at most 155 characters when a clean cut exists
 */
export function shortenMetaDescription(description) {
  const text = String(description || '').replace(/\s+/g, ' ').trim();
  if (text.length <= MAX) return text;

  const sentences = text.match(/[^.!?]+[.!?]+(?=\s|$)/g) || [];
  let acc = '';
  for (const sentence of sentences) {
    const next = (acc ? `${acc} ` : '') + sentence.trim();
    if (next.length > MAX) break;
    acc = next;
  }
  if (acceptable(acc, { weak: false })) return acc;

  const head = (sentences[0] && sentences[0].trim().length > MAX ? sentences[0] : text).replace(/[.!?]+$/, '').trim();
  let best = '';
  for (const index of breakIndexes(head)) {
    const piece = finish(head.slice(0, index));
    if (acceptable(piece) && piece.length >= best.length) best = piece;
  }
  if (best) return best;

  // No clause fits. Back up word by word so the result is still a finished sentence.
  const words = head.split(' ');
  while (words.length > 4) {
    words.pop();
    const piece = finish(words.join(' '));
    if (acceptable(piece)) return piece;
  }
  return text;
}
