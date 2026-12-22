# Held docs — written, not published

Pages and sections in this folder are **finished copy for product that is not in
production yet**. They are deliberately outside `src/content/docs/`, so the build
cannot pick them up and no customer can reach them.

A Help Center page describing a surface customers cannot see is worse than a thin
one, so the rule is: write it when you understand it, hold it until the deploy,
then move the section into the live article and delete it here.

| File | Waiting on | Check with |
| --- | --- | --- |
| `posters-not-yet-live.md` | Brand kit inheritance for the poster hall; the Opens/Closes window; the poster studio; real session filters on the Content tab | `node scripts/release-status.mjs --dry-run`, or compare each PR's merge commit against the latest successful `publish-prod-us-legacy.yml` run |
| `product-call-features-not-yet-live.md` | SB-12061 quiz check-in switch leaving the super-user gate | `git grep -n isSuperUser` on the files named in the held file |
| `awards-ceremony-session-not-yet-live.md` | SB-11196 Ceremony session card leaving the super-user gate | `git grep -n CeremonySessionCard` in web-ui-v2 and check it is no longer wrapped in `isSuperUser` |
| `self-serve/sessionboard-awards/` | self-serve products back online (sessionboard-tam docs/self-serve-offline.md) | `ls held/self-serve/sessionboard-awards`; restore with `git mv held/self-serve/sessionboard-awards src/content/docs/` |
| `self-serve/sessionboard-crm/` | self-serve products back online (sessionboard-tam docs/self-serve-offline.md) | `ls held/self-serve/sessionboard-crm`; restore with `git mv held/self-serve/sessionboard-crm src/content/docs/` |
| `self-serve/sessionboard-learning/` | self-serve products back online (sessionboard-tam docs/self-serve-offline.md) | `ls held/self-serve/sessionboard-learning`; restore with `git mv held/self-serve/sessionboard-learning src/content/docs/` |
| `self-serve/sessionboard-marketing/` | self-serve products back online (sessionboard-tam docs/self-serve-offline.md) | `ls held/self-serve/sessionboard-marketing`; restore with `git mv held/self-serve/sessionboard-marketing src/content/docs/` |
| `self-serve/sessionboard-sessions/` | self-serve products back online (sessionboard-tam docs/self-serve-offline.md) | `ls held/self-serve/sessionboard-sessions`; restore with `git mv held/self-serve/sessionboard-sessions src/content/docs/` |
| `self-serve/release-notes/`, `self-serve/sidebars/` | Same: the self-serve entries removed from `src/data/release-notes/<date>.json`, and the suite sidebars from `src/data/suites/` | Merge each file's `entries` back into the same-dated file; move sidebars back to `src/data/suites/` |

Nothing in here is linked from the sidebar, from `redirects-301.csv` or from a
release entry. Adding a release entry is part of *releasing* the held section,
not of writing it.

**Self-serve offline (2026-12-13).** The five suites above are unpublished, not deleted. Their old URLs 302 to Platform pages (`HELD_SUITE_REDIRECTS` in `worker.js`), and each is `held: true` in `src/data/suites.json`. To bring one back: move the folder to `src/content/docs/`, restore its release-note entries and sidebar, remove `held` and its `worker.js` row, and re-add `sessionboard-marketing/events/run-an-in-person-event` to `signedInOnly.pages` in `site.json`. The suites' API sections (`/sessionboard-<key>/api`) were not touched.
