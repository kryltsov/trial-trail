import { describe, it, expect } from 'vitest';
import { byHand, CHART_NOTE, dDrawnIn, HEADING, otherWay, paying, PAYING, startAt, TODAYS } from '../lib/cushion-paying.js';

/**
 * The fourth example with $50,000: two TTR payments, then one payment at 65 of what is owed beyond the
 * offset.
 */
describe('Paying off the cushion trail with one payment at 65', () => {
	it('every word, in order', () => {
		expect(paying(PAYING.at65)).toEqual({
			heading: HEADING,
			point: dDrawnIn('March 2046'),
			opening: startAt('April 2046', 'the month after point \u25CF D'),
			payments: ['April 2046: $3,530', 'July 2046: $3,310'],
			after: [
				'From 65, super can be taken in any amount, whether you work or not: one payment of $19,194 in October 2046 brings what is owed down to what the offset holds, at 65 and 1 month. The loan could then be paid off with $24,177 from the cushion.',
				otherWay('$34,694', 'April 2046', '$24,620'),
				CHART_NOTE,
				TODAYS
			]
		});
	});

	it('its amounts agree with the separate arithmetic', () => {
		expect(byHand(PAYING.at65)).toEqual({ payments: ['$3,530', '$3,310'], at65: '$19,194', fromOffset: '$24,177' });
	});
});
