import { describe, it, expect } from 'vitest';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';

/**
 * The introduction and "Before you start" say there is an optional third trail and how it works, in words
 * that also read true for a visitor who enters no cushion. The first four examples keep two trails; the words above them name the
 * third, and say which example has it.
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

	it('the examples say which one has a cushion, and what its chart has more', () => {
		const intro = TEXT.charts.simple.describe.intro(FACTS);
		expect(intro[0]).toMatch(/^Each chart follows one extra amount a year, before tax, down two trails, and in Example 5 down a third, the cushion trail\. In the super trail /);
		expect(intro[0]).toContain(' In the cushion trail it goes into the offset until the offset holds the cushion, then into super. ');
		expect(intro[4]).toMatch(/^Example 5 has an offset cushion, so its chart has two more marks\. The diamond is the month the cushion is full\. /);
	});
});
