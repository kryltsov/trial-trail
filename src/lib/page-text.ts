/**
 * The package's second entry: the calculator's page words alone, for a host's launcher page.
 *
 *     import { PAGE_TEXT } from 'trial-trail/page-text';
 *
 * `PAGE_TEXT` holds the calculator's name, what it is for and the rest of its opening. This entry
 * loads none of the calculator: no engine, no tax, no screen component (the owner's D1, "the
 * launcher loads no engine"; `tests/package/page-text-entry-needs-no-engine.test.ts`). The words
 * still quote the dated rules, so the rules file comes with them. The calculator itself is
 * imported from the package's main entry, `trial-trail`.
 */
export { PAGE_TEXT } from './trial-trail/mortgage-vs-super/screen/page-text.js';
