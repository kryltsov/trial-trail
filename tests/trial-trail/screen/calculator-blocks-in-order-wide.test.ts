import { describe, it, expect } from 'vitest';
import { allTags, containerBlocks, rulesIn, styleOf } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * The calculator on a wide screen, from 62rem of the tool's own width (step 7 of the simple
 * version, the owner, 2026-11-21 and 22): the results in the wide column on the left, the controls
 * in a column on the right, so a control changed sits beside the chart and its lines. Since step 8b
 * the right-hand column is the drawer's width (`--tt-drawer`, 420 to 640 px since step 11) less the host's
 * right-hand margin, which the drawer reaches across to the window's edge. The slim bar at the foot
 * is not shown: the results are beside the controls.
 *
 * Since step 10 (the owner, 2026-11-23) the grid is `.tt-frame`, which holds the heading as well, so
 * the drawer starts level with the heading: a row above the heading (the offline note and the row of
 * ways back), the heading's row, then the results' row, with the drawer beside the last two. The
 * boxes between (`.tt-intro`, the calculator's part, `.tt-work`) give way to it.
 *
 * The grid places the two columns by name. The markup is the same as in one column (controls
 * first), so the order read aloud, the order of the focus and paper do not change with the width.
 */

const SOURCE = screenSource('MortgageVsSuper.svelte');
const [wide] = containerBlocks(styleOf(SOURCE), /^tt \(min-width: 62rem\)$/);
/** Every declaration for a selector in the width rule, also where it is one of a list of selectors (step 8b). */
const rule = (selector: string) =>
	rulesIn(wide)
		.filter((r) => r.selector.split(', ').includes(selector))
		.map((r) => r.declarations)
		.join(' ');

describe('The calculator on a wide screen (62rem and over)', () => {
	it('a grid of two columns: the results, wide, on the left; the controls, the drawer width, on the right', () => {
		const grid = rule(".tt[data-open-view='calculator'] .tt-frame").replace(/\s+/g, ' ');
		expect(grid).toMatch(/display: grid;/);
		expect(grid).toMatch(/grid-template-columns: minmax\(0, 1fr\) calc\(var\(--tt-drawer\) - var\(--tt-gutter-right, 0px\)\);/);
		expect(grid).toMatch(/grid-template-rows: auto auto 1fr;/);
		expect(grid).toMatch(/grid-template-areas: 'above \.' 'title controls' 'results controls';/);
		for (const box of [".tt[data-open-view='calculator'] .tt-intro", ".tt[data-open-view='calculator'] [data-part='work']", ".tt[data-open-view='calculator'] .tt-work"]) {
			expect(rule(box), box).toBe('display: contents;');
		}
		expect(rule(".tt[data-open-view='calculator'] .tt-above")).toMatch(/grid-area: above;/);
		expect(rule(".tt[data-open-view='calculator'] h1")).toMatch(/grid-area: title;/);
		expect(rule('.tt-results-col')).toMatch(/grid-area: results;/);
		expect(rule('.tt-fields')).toMatch(/grid-area: controls;/);
	});

	it('the bar is not shown', () => {
		expect(rule('.tt-bar')).toBe('display: none;');
	});

	it('the markup still puts the controls before the results', () => {
		const columns = allTags(SOURCE)
			.filter((tag) => tag.attributes['data-column'])
			.map((tag) => tag.attributes['data-column']);
		expect(columns).toEqual(['controls', 'results']);
	});
});
