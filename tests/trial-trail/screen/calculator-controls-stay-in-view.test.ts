import { describe, it, expect } from 'vitest';
import { containerBlocks, mediaBlocks, rulesIn, styleOf } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * What stays in view while a control is changed, on a wide screen. From step 7 to step 11 of the
 * simple version it was the controls column: held below the host's header (`--tt-header` since
 * step 8b), the window's height, scrolling on its own, while the results flowed with the page.
 *
 * Since step 12 (the owner's option D, 2026-11-23) there is one scroll, and it is the result that
 * stays in view: the drawer is an ordinary column that moves with the page (no `position: sticky`,
 * no height of its own, no scroll), its band ("Close" and the part's heading) held below the header;
 * and while the result is held (`tt-hold-all`, or `tt-hold-chart` in a window too short for its
 * lines), its held part sticks below the header beside the fields. The results column itself does
 * not stick: it is taller than a window.
 *
 * On paper the column is held to no height and cut by no scroll, so every figure set is printed.
 */

const CSS = styleOf(screenSource('MortgageVsSuper.svelte'));
const [wide] = containerBlocks(CSS, /^tt \(min-width: 62rem\)$/);
const [paper] = mediaBlocks(CSS, /^print$/);
const ruleIn = (block: string, selector: string) =>
	rulesIn(block)
		.filter((r) => r.selector === selector)
		.map((r) => r.declarations)
		.join(' ');

describe('The controls stay in view while one is changed', () => {
	it('the controls column moves with the page: not sticky, no height of its own, no scroll; its band held below the header', () => {
		const controls = ruleIn(wide, '.tt-fields');
		expect(controls).not.toMatch(/position: sticky|(^|\s)height:|overflow|scrollbar/);
		for (const band of ['.tt-drawer-top', '.tt-fields section > h2']) {
			expect(ruleIn(wide, band), band).toMatch(/position: sticky;/);
			expect(ruleIn(wide, band), band).toMatch(/top: var\(--tt-header, 0px\);/);
		}
	});

	it('while the result is held, its held part sticks below the header (all of it, or the chart alone)', () => {
		const held = rulesIn(wide)
			.filter((r) => r.selector.includes('[data-held]') && r.selector.includes('[data-chart-room] > .tt-simple') && !r.selector.includes('::after'))
			.map((r) => r.declarations)
			.join(' ');
		expect(held).toMatch(/position: sticky;/);
		expect(held).toMatch(/top: var\(--tt-header, 0px\);/);
		expect(held).toMatch(/background: var\(--tt-bg\);/);
	});

	it('the results column does not stick and does not scroll on its own', () => {
		const results = ruleIn(wide, '.tt-results-col');
		expect(results).toMatch(/grid-area: results;/);
		expect(results).not.toMatch(/sticky|overflow|max-height/);
	});

	it('on paper the controls column is static, held to no height, and cut by no scroll', () => {
		const controls = ruleIn(paper, '.tt-fields');
		expect(controls).toMatch(/position: static;/);
		expect(controls).toMatch(/(^|\s)height: auto;/);
		expect(controls).toMatch(/max-height: none;/);
		expect(controls).toMatch(/overflow: visible;/);
		expect(ruleIn(paper, '.tt-work')).toMatch(/display: block;/);
	});

	it('the print rules come after the width rule, so on paper they win', () => {
		expect(CSS.indexOf('@media print')).toBeGreaterThan(CSS.indexOf('@container tt (min-width: 62rem)'));
	});
});
