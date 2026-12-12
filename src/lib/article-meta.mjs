/**
 * TechArticle author and datePublished (schema.org).
 *
 * No article has a byline, so the author is the Sessionboard organization.
 * datePublished is the day the article was first published: the HubSpot publish
 * date when one legacy article maps to this page, otherwise the day the file
 * was added to this repo (renames followed). See scripts/article-dates.mjs.
 * Dates are never guessed. dateModified is not set here.
 */
import published from '../data/article-published.json' with { type: 'json' };

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** @param {string} slug Starlight route id; '' is the help center home. */
export function datePublishedFor(slug) {
  const key = slug === '' ? 'index' : slug;
  const date = published[key];
  return DATE.test(date || '') ? date : null;
}

/** @param {string} orgUrl https://www.sessionboard.com */
export function articleAuthor(orgUrl) {
  return {
    '@type': 'Organization',
    '@id': `${orgUrl}/#organization`,
    name: 'Sessionboard',
    url: orgUrl,
  };
}
