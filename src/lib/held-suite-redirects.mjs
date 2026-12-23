/**
 * Redirects for the retired self-serve Help Center suites.
 *
 * `/sessionboard-learning/certifications` and every path under it (including
 * the retired create-a-certification article Google still sends queries to)
 * 301 to the Platform certifications guide. Other held-suite paths keep the
 * temporary 302 to the closest Platform landing page.
 */

export const HELD_LEARNING_CERTIFICATIONS_TARGET = '/learning/certifications';

/** Permanent target for a retired Learning certifications URL, or null. */
export function heldLearningCertificationsTarget(pathname) {
  const key = String(pathname || '')
    .replace(/\/$/, '')
    .replace(/\.html$/i, '');
  if (
    key === '/sessionboard-learning/certifications' ||
    key.startsWith('/sessionboard-learning/certifications/')
  ) {
    return HELD_LEARNING_CERTIFICATIONS_TARGET;
  }
  return null;
}
