import { describe, it, expect } from 'vitest';
import { byHand, CHART_NOTE, dDrawnIn, HEADING, paying, PAYING, TODAYS } from '../lib/cushion-paying.js';

/**
 * The first example at $2,000 a year with $5,000: point D is after 65, so there is one payment and no list.
 */
describe('Paying off the cushion trail from a start after 65', () => {
	it('one payment, in place of the TTR payments', () => {
		expect(paying(PAYING.startAfter65)).toEqual({
			heading: HEADING,
			point: dDrawnIn('June 2048'),
			opening:
				'From 65, super can be taken in any amount, whether you work or not. The calculator assumes one payment in July 2048, the month after point \u25CF D, of $42,600 from the super from the extra amount: what the cushion trail still owes then beyond the money in the offset. The loan could then be paid off that month, at 66 and 10 months, with $2,269 from the cushion.',
			payments: [],
			after: [CHART_NOTE, TODAYS]
		});
	});

	it('its amounts agree with the separate arithmetic', () => {
		expect(byHand(PAYING.startAfter65)).toEqual({ payments: [], at65: '$42,600', fromOffset: '$2,269' });
	});
});
