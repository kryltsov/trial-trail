import { describe, it, expect } from 'vitest';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';

/**
 * The field's words, as approved. They say it counts new money only, because the loan is already
 * entered less anything in the offset, and that the chart, in today's dollars, usually draws the
 * full cushion lower than the amount entered (with no growth it does not).
 */
describe("The offset cushion's words", () => {
	const words = TEXT.fields.cushion;

	it('its label, its short name and its hint', () => {
		expect(words.label).toBe('Offset cushion (optional)');
		expect(words.short).toBe('the offset cushion');
		expect(words.hint).toBe('Adds a third trail: the extra amount goes into your offset until it holds this much, then into super. Count new money only, as the loan is already entered less anything in your offset.');
	});

	it('its drawer', () => {
		expect(words.drawer(FACTS).map((paragraph) => paragraph.text)).toEqual([
			'An amount you may want to hold in your offset. With a figure here, the calculator follows a third trail, the cushion trail, and the chart shows it from the month the cushion is full. If the offset could pay off the loan before then, a line under the chart says so. The extra amount is taken as pay and put in the offset, as in the offset trail, until the new money there reaches this amount. From then on the extra amount is salary sacrificed into super, as in the super trail. The cushion stays in the offset and goes on cutting the interest charged.',
			'It counts new money only. The loan is already entered less anything in your offset, so money already there is not part of it. With $40,000 there now, someone who wants $100,000 in the account enters $60,000.',
			"It is the balance in the account, in the dollars of the month it is reached. The chart is in today's dollars, so the point where the cushion is full usually sits lower on the chart than the amount you enter.",
			'Left blank, or at $0, the chart shows the super trail and the offset trail only.'
		]);
	});

	it('the line above the fields names it as one that may stay blank', () => {
		expect(TEXT.common.yours.intro).toBe(
			'Six figures only you know, and an offset cushion you may leave blank. Each starts blank. Drag a slider, or type an exact figure in the box beside it. The results are worked out once all 10 figures on this page are set. The retirement age may be left blank.'
		);
	});
});
