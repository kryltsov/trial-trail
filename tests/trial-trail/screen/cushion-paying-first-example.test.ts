import { describe, it, expect } from 'vitest';
import { byHand, CHART_NOTE, dDrawnIn, HEADING, otherWay, paying, PAYING, startAt, TODAYS } from '../lib/cushion-paying.js';

/**
 * The first example with $50,000: four TTR payments from the month after point D, then the normal
 * repayments bring the loan down to the cushion, which could pay the rest.
 */
describe('Paying off the cushion trail, first example with $50,000', () => {
	it('every word, in order', () => {
		expect(paying(PAYING.byRepayments)).toEqual({
			heading: HEADING,
			point: dDrawnIn('August 2042'),
			opening: startAt('September 2042', 'the month after point \u25CF D'),
			payments: ['September 2042: $9,331', 'July 2043: $9,362', 'July 2044: $8,954', 'July 2045: $8,354'],
			after: [
				"After these 4 TTR payments, the loan's normal repayments bring what is owed down to what the offset holds in August 2045, at 63 and 11 months. The loan could then be paid off with $24,900 from the cushion.",
				otherWay('$91,504', 'September 2042', '$28,043'),
				CHART_NOTE,
				TODAYS
			]
		});
	});

	it('its amounts agree with the separate arithmetic', () => {
		expect(byHand(PAYING.byRepayments)).toEqual({ payments: ['$9,331', '$9,362', '$8,954', '$8,354'], at65: null, fromOffset: '$24,900' });
	});
});
