/** Normalization shared by extract-ui-labels.mjs (corpus) and check-labels.mjs (lookup). */
export function normalize(s) {
  return String(s)
    .replace(/\{\{[^}]*\}\}/g, ' ') // i18n interpolations
    .replace(/[…]|\.\.\.$/g, '')
    .replace(/[:*]+$/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const DEFAULT = /defaultValue:\s*(['"`])((?:\\.|(?!\1).)*)\1/g;
// Positional default: t('ns.key', 'Label') — the dominant form in web-ui-v2.
const POSITIONAL = /\bt\(\s*(['"])[\w.:-]+\1\s*,\s*(['"`])((?:\\.|(?!\2).)*)\2/g;
// Object-literal and JSX-prop labels: `{ title: 'Room conflict' }`, `label: 'Accept'`,
// `title="Filterable Fields for Reviewers"` — menu items, rule definitions, section and
// column headers that never pass through t().
const LITERAL = /\b(?:title|label|name|heading|placeholder)\s*[:=]\s*(['"])([A-Z][^'"\n]{1,60})\1/g;
const JSX_TEXT = />\s*([A-Z][A-Za-z0-9 &/'’+\-]{1,48}?)\s*</g;
// Both branches of a ternary that picks a label: `{sent ? 'Send again' : 'Send this recap'}`.
const TERNARY = /\?\s*(['"])([A-Z][^'"\n]{0,48})\1\s*:\s*(['"])([A-Z][^'"\n]{0,48})\3/g;
// A [value, label] pair in a list of options: `['no_show', 'No-shows']`.
const PAIR = /\[\s*(['"])[a-z][\w-]*\1\s*,\s*(['"])([A-Z][^'"\n]{0,48})\2\s*\]/g;
// JSX text writes some characters as entities: `Attendance &amp; engagement`.
const ENTITIES = { '&amp;': '&', '&nbsp;': ' ', '&apos;': "'", '&#39;': "'", '&rsquo;': '’' };
const decode = (src) => src.replace(/&(?:amp|nbsp|apos|rsquo|#39);/g, (e) => ENTITIES[e]);

/** UI labels written in one source file: [{ text, kind }], kind = defaultValue | literal | jsx. */
export function labelsInSource(src, { jsx = false } = {}) {
  const out = [];
  for (const m of src.matchAll(DEFAULT)) out.push({ text: m[2], kind: 'defaultValue' });
  for (const m of src.matchAll(POSITIONAL)) out.push({ text: m[3], kind: 'defaultValue' });
  for (const m of src.matchAll(LITERAL)) out.push({ text: m[2], kind: 'literal' });
  for (const m of src.matchAll(PAIR)) out.push({ text: m[3], kind: 'literal' });
  if (jsx) {
    const text = decode(src);
    for (const m of text.matchAll(JSX_TEXT)) out.push({ text: m[1], kind: 'jsx' });
    for (const m of text.matchAll(TERNARY)) out.push({ text: m[2], kind: 'jsx' }, { text: m[4], kind: 'jsx' });
  }
  return out;
}
