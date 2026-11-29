import { describe, it, expect } from 'vitest';
import { containerBlocks, mediaBlocks, outsideAtRules, rulesIn, styleOf } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * The controls drawer never covers the results (step 8 of the simple version, the owner,
 * 2026-11-22). It is a column of the calculator's grid, never laid over the page: open, the results
 * narrow to make room (two columns); closed, the grid is one column and the results take the whole
 * width. Since step 12 (the owner's option D, 2026-11-23) it is an ordinary column that moves with
 * the page, as tall as its fields (until then the full height of the window below the host's header,
 * scrolling inside itself), and closed, once its slide is over, it is cut to no height. All of it is
 * inside the width rule, so a phone is unchanged; and a drawer closed on screen is printed all the
 * same.
 *
 * Step 8b (the owner, 2026-11-22): the drawer is the grid's right-hand column, its width the
 * drawer's less the host's margin, which it reaches across to the window's edge. Closed, it slides
 * out (a transform) and is hidden once it has; only then does the grid let its column go. It is
 * still never fixed or laid over the results: the slide moves it within its own column, toward the
 * window's edge. The only stacking order is inside the drawer, for its pinned band.
 *
 * Step 10 (the owner, 2026-11-23): the grid is `.tt-frame`, which holds the heading too, so the
 * drawer starts level with the heading; `.tt-work` gives way to it. The columns are the same.
 */
const GRID = ".tt[data-open-view='calculator'] .tt-frame";
const SHUT = ".tt[data-open-view='calculator'] .tt-shut .tt-frame";

const CSS = styleOf(screenSource('MortgageVsSuper.svelte'));
const [wide] = containerBlocks(CSS, /^tt \(min-width: 62rem\)$/);
const [paper] = mediaBlocks(CSS, /^print$/);
const ruleIn = (block: string, selector: string) =>
	rulesIn(block)
		// Also where the selector is one of a list (step 8b: the heading shares the grid's columns).
		.filter((r) => r.selector.split(', ').includes(selector))
		.map((r) => r.declarations)
		.join(' ');

describe('The controls drawer never covers the results', () => {
	it('open: two columns, the results and the drawer side by side', () => {
		expect(ruleIn(wide, GRID)).toMatch(/grid-template-columns: minmax\(0, 1fr\) calc\(var\(--tt-drawer\) - var\(--tt-gutter-right, 0px\)\);/);
		expect(ruleIn(wide, GRID).replace(/\s+/g, ' ')).toMatch(/grid-template-areas: 'above \.' 'title controls' 'results controls';/);
	});

	it('closed: the drawer slid out and hidden, then its column let go, so the results take the whole width', () => {
		const grid = ruleIn(wide, SHUT);
		expect(grid).toMatch(/grid-template-columns: minmax\(0, 1fr\) 0px;/);
		expect(grid).toMatch(/column-gap: 0px;/);
		expect(grid).toMatch(/grid-template-columns 0s var\(--tt-slide\)/);
		const drawer = ruleIn(wide, '.tt-shut .tt-fields');
		expect(drawer).toMatch(/transform: translateX\(100%\);/);
		expect(drawer).toMatch(/visibility: hidden;/);
		expect(drawer).toMatch(/visibility 0s var\(--tt-slide\)/);
	});

	it('an ordinary column, as tall as its fields, moving with the page; closed, cut to no height once its slide ends', () => {
		const drawer = ruleIn(wide, '.tt-fields');
		expect(drawer).not.toMatch(/position: sticky|(^|\s)height:|overflow/);
		const shut = ruleIn(wide, '.tt-shut .tt-fields');
		expect(shut).toMatch(/max-height: 0;/);
		expect(shut).toMatch(/overflow: clip;/);
		expect(shut).toMatch(/max-height 0s var\(--tt-slide\)/);
	});

	it('nothing lays the drawer over the page', () => {
		const rules = rulesIn(CSS.replace(/@(container|media)[^{]*\{/g, '')).filter((rule) => /tt-fields|tt-results-col|tt-work/.test(rule.selector));
		for (const rule of rules) {
			expect(rule.declarations, rule.selector).not.toMatch(/position\s*:\s*(fixed|absolute)|translate\s*:/);
			// The one transform: the closed drawer slid toward the window's edge; on paper, none.
			for (const [, value] of rule.declarations.matchAll(/(?:^|;|\s)transform\s*:\s*([^;]+);/g)) {
				expect(`${rule.selector}: ${value}`).toMatch(/^\.tt-shut \.tt-fields: (translateX\(100%\)|none)$/);
			}
			// The one stacking order: the band's headings inside the drawer.
			if (/z-index/.test(rule.declarations)) expect(rule.selector).toBe('.tt-fields section > h2');
		}
	});

	it('a closed drawer hides nothing outside the width rule: a phone shows the fields', () => {
		const plain = rulesIn(outsideAtRules(CSS)).filter((rule) => /tt-shut/.test(rule.selector));
		expect(plain).toEqual([]);
	});

	it('on paper a closed drawer is printed: shown, held to no height', () => {
		const closed = ruleIn(paper, '.tt-shut .tt-fields');
		expect(closed).toMatch(/display: block;/);
		expect(closed).toMatch(/transform: none;/);
		expect(closed).toMatch(/visibility: visible;/);
		expect(closed).toMatch(/transition: none;/);
		// Not cut to no height on paper either (step 12).
		expect(closed).toMatch(/max-height: none;/);
		expect(closed).toMatch(/overflow: visible;/);
		expect(ruleIn(paper, '.tt-fields')).toMatch(/(^|\s)height: auto;/);
		expect(CSS.indexOf('@media print')).toBeGreaterThan(CSS.indexOf('@container tt (min-width: 62rem)'));
	});
});
