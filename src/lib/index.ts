/**
 * The package's entry: what a host website imports.
 *
 *     import { MortgageVsSuper, PAGE_TEXT, type YearMonth } from 'trial-trail';
 *
 * The host hands the calculator today's month (the calculator never reads the clock) and its five
 * colour names; the README lists the rest. `PAGE_TEXT` holds the calculator's name and the words a
 * launcher page can show about it, readable without the engine.
 */
export { default as MortgageVsSuper } from './trial-trail/mortgage-vs-super/screen/MortgageVsSuper.svelte';
export { PAGE_TEXT } from './trial-trail/mortgage-vs-super/screen/page-text.js';
export type { YearMonth } from './trial-trail/mortgage-vs-super/types.js';
