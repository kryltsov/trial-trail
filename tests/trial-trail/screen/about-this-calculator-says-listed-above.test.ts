import { describe, it, expect } from 'vitest';
import { PAGE_TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/page-text.js';
import { screenSource } from '../lib/screen.js';

/**
 * Step 21 of the simple version (the ASIC check, NEW words approved by the owner
 * 2026-11-28): "What it is not." ends "They are listed under the results." In "About this
 * calculator", the calculator's box once there are results, the box sits after the limitations, so
 * there it ends "They are listed above." The introduction's box, the calculator's box with no results
 * and paper keep "under the results". One entry gives both forms: the rest of the item is typed once.
 */
const before = PAGE_TEXT.before;
const REST = 'It is not financial advice. It works out figures and describes them, and it does not say which trail to take. It knows nothing about you beyond the figures you enter, and it leaves out things that matter to a real decision.';

describe('"They are listed above." in "About this calculator" only', () => {
	it('the "About this calculator" form ends "They are listed above."', () => {
		expect(before.aboutItems[1]).toEqual({ lead: 'What it is not.', text: `${REST} They are listed above.` });
	});

	it('the other form (introduction, empty box, paper) still ends "They are listed under the results."', () => {
		expect(before.items[1]).toEqual({ lead: 'What it is not.', text: `${REST} They are listed under the results.` });
	});

	it('"What it is for." is the same entry in both forms', () => {
		expect(before.aboutItems).toHaveLength(2);
		expect(before.aboutItems[0]).toBe(before.items[0]);
	});

	it('the rest of the item is typed once in page-text.ts', () => {
		const source = screenSource('page-text.ts');
		expect(source.split('It knows nothing about you beyond the figures you enter').length - 1).toBe(1);
	});

	it('the calculator\'s box takes the "About" form with results, and the introduction\'s keeps the other', () => {
		const source = screenSource('MortgageVsSuper.svelte');
		expect(source).toContain('{#each outcome.ok ? page.before.aboutItems : page.before.items as item (item.lead)}');
		const intro = source.slice(source.indexOf('data-block="before">'));
		expect(intro.slice(0, intro.indexOf('</div>'))).toContain('{#each page.before.items as item (item.lead)}');
	});
});
