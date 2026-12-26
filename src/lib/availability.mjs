/**
 * The facts behind an article's "Available with / Where / Turn it on /
 * Requires" box, shared by the page (src/components/Availability.astro) and
 * the Ask index (scripts/build-help-index.mjs).
 *
 * The box renders under the title, outside the article body the index reads,
 * so before this module Ask never saw it: "How do I get Exhibitors turned on?"
 * had no chunk to retrieve on the 77 articles whose body leaves the answer to
 * the box. One function for both keeps what the reader sees and what Ask
 * answers from the same.
 */
import { AVAILABILITY, ENABLE_HOW, featureFacts } from './release-notes.mjs';

const RANK = { everyone: 0, preview: 1, on_request: 2, beta: 3, limited_release: 4, add_on: 5, enterprise: 6 };
const SCOPE_LABEL = { org: 'Organization', event: 'Event', both: 'Organization and event' };
// "Settings · Update" exists at both scopes; qualify so the two read differently.
const SCOPE_WORD = { org: 'Organization', event: 'Event' };
export const INCLUDED_LINKS = { crm: '/speaker-crm/overview' };
const SESSIONBOARD_ENABLES = ['beta', 'on_request', 'add_on', 'limited_release', 'enterprise'];
export const SESSIONBOARD_ENABLES_TEXT = 'Sessionboard turns this on for you — ask your Customer Success Manager.';

/**
 * @param {{features?: string[], where?: string, availability?: string, cs_enabled?: boolean,
 *   enable_path?: string, permissions?: string[], included_with?: string}} props frontmatter
 * @param {object} contract src/data/product-contract.json
 * @returns {null | {avail: string, availLabel: string, availShort: string, names: string[],
 *   scopeLabel: string|null, includedName: string|null, includedHref: string|undefined,
 *   turnOn: string, sessionboardEnables: boolean, permissionNames: string[]}}
 *   null when the article declares nothing the box would show.
 */
export function availabilityFacts(props, contract) {
  const { features = [], where, availability, cs_enabled, enable_path, included_with, permissions = [] } = props;
  const show = features.length > 0 || where || availability || enable_path || included_with || permissions.length > 0;
  if (!show) return null;

  const facts = features.map((f) => featureFacts(f, contract));
  // Most restrictive wins when an article spans several features.
  const derived = facts.reduce((acc, f) => (RANK[f.availability] > RANK[acc] ? f.availability : acc), 'everyone');
  const avail = availability || derived;
  const scopes = new Set();
  for (const f of facts) for (const s of f.scopes) scopes.add(s);
  const derivedWhere = scopes.size === 2 ? 'both' : scopes.size === 1 ? [...scopes][0] : null;
  const scopeLabel = SCOPE_LABEL[where || derivedWhere] || null;
  const enableHow = facts.find((f) => f.availability === avail)?.enable_how || (avail === 'everyone' ? 'default_on' : 'csm');
  // Included with another product (Contracts with CRM, GA 2026-10-28): it is on
  // wherever that product is on, so the add-on / CSM wording would be wrong.
  const includedName = included_with ? contract.featureNames?.[included_with] || included_with : null;
  const sessionboardEnables = includedName ? false : cs_enabled ?? SESSIONBOARD_ENABLES.includes(avail);
  const permissionNames = [
    ...new Set(
      permissions.map((p) => {
        const name = contract.permissionNames?.[p] || p;
        const sc = (contract.permissionScopes?.[p] || [])[0];
        return sc && SCOPE_WORD[sc] ? `${SCOPE_WORD[sc]} ${name}` : name;
      }),
    ),
  ];
  return {
    avail,
    availLabel: AVAILABILITY[avail]?.label ?? '',
    availShort: AVAILABILITY[avail]?.short ?? '',
    names: facts.map((f) => f.name),
    scopeLabel,
    includedName,
    includedHref: included_with ? INCLUDED_LINKS[included_with] : undefined,
    turnOn: enable_path
      ? enable_path
      : includedName
        ? `On whenever ${includedName} is on — nothing to turn on`
        : ENABLE_HOW[enableHow],
    includedSub: includedName
      ? enable_path
        ? `Comes with ${includedName}; nothing extra to buy.`
        : `Every organization with ${includedName} has it; nothing extra to buy.`
      : null,
    sessionboardEnables,
    permissionNames,
  };
}

/**
 * The box as plain sentences for the Ask index, led by the feature names so a
 * question that names the feature ("turn on Exhibitors") retrieves it.
 */
export function availabilityText(f, title) {
  if (!f) return '';
  const subject = f.names.length ? f.names.join(', ') : title;
  const lines = [];
  if (f.includedName) {
    lines.push(`${subject}: included with ${f.includedName}. ${f.includedSub}`);
  } else if (f.availLabel) {
    lines.push(`${subject}: available with ${f.availLabel}.${f.availShort ? ` ${f.availShort.replace(/\.?$/, '.')}` : ''}`);
  }
  if (f.scopeLabel) lines.push(`Where: ${f.scopeLabel}.`);
  if (f.turnOn) lines.push(`How to turn on ${subject}: ${f.turnOn.replace(/\.?$/, '.')}`);
  // The page shows this under the menu path; skip it when the path already says it.
  if (f.sessionboardEnables && !/Customer Success Manager/.test(f.turnOn)) lines.push(SESSIONBOARD_ENABLES_TEXT);
  if (f.permissionNames.length) {
    lines.push(`Requires the ${f.permissionNames.join(', ')} permission${f.permissionNames.length > 1 ? 's' : ''}.`);
  }
  return lines.join(' ');
}
