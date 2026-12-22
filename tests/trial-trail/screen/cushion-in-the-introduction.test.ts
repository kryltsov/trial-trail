import { describe, it, expect } from 'vitest';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';

/**
 * The introduction and "Before you start" say there is an optional third trail and how it works, in words
 * that also read true for a visitor who enters no cushion. The four examples keep two trails, and say so.
 */
describe('The optional third trail in the introduction', () => {
	it('a third trail line, marked as optional', () => {
		expect(TEXT.page.trails[2]).toEqual({
			lead: 'The cushion trail (optional) -',
			text: 'the extra amount goes into your offset, as in the offset trail, until it holds an amount you choose, the cushion. After that it goes into super, as in the super trail.'
		});
		expect(TEXT.page.trailsBoth).toBe("Everything else is the same in every trail: your pay, your loan's repayments, and your employer's super.");
	});

	it('"What it is for" names it, in both forms of the box', () => {
		for (const items of [TEXT.page.before.items, TEXT.page.before.aboutItems]) {
			expect(items[0].lead).toBe('What it is for.');
			expect(items[0].text).toMatch(/ under figures and assumptions you set\. With an optional cushion, it also follows a third trail: your offset first, up to the amount you choose, then super\.$/);
		}
	});

	it('the examples say they have no cushion', () => {
		expect(TEXT.charts.simple.describe.intro(FACTS)[0]).toMatch(/^Each chart follows one extra amount a year, before tax, down two trails; none has an offset cushion\. In the super trail /);
	});
});
