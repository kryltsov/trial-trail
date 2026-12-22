import { describe, it, expect } from 'vitest';
import { byHand, CHART_NOTE, dAfterB, HEADING, otherWay, paying, PAYING, startAt, TODAYS } from '../lib/cushion-paying.js';

/**
 * The third example with $20,000: the goal month comes after point B, so the chart has no point D. The part
 * says so and gives that month; the last TTR payment brings the loan down to the cushion.
 */
describe('Paying off the cushion trail with no point D on the chart', () => {
	it('every word, in order', () => {
		expect(paying(PAYING.dAfterB)).toEqual({
			heading: HEADING,
			point: dAfterB('August 2040'),
			opening: startAt('October 2041', 'the month you turn 60'),
			payments: ['October 2041: $17,013', 'July 2042: $15,234', 'July 2043: $13,618', 'July 2044: $12,174', 'July 2045: $7,814, what was still owed beyond the money in the offset'],
			after: [
				'These 5 TTR payments bring what is owed down to what the offset holds in July 2045, at 63 and 10 months. The loan could then be paid off with $10,120 from the cushion.',
				otherWay('$148,574', 'October 2041', '$11,597'),
				CHART_NOTE,
				TODAYS
			]
		});
	});

	it('its amounts agree with the separate arithmetic', () => {
		expect(byHand(PAYING.dAfterB)).toEqual({ payments: ['$17,013', '$15,234', '$13,618', '$12,174', '$7,814'], at65: null, fromOffset: '$10,120' });
	});
});
