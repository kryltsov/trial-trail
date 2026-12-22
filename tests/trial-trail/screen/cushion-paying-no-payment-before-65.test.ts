import { describe, it, expect } from 'vitest';
import { dAfterB, HEADING, paying, PAYING, TODAYS } from '../lib/cushion-paying.js';

/**
 * As after 65, but the start is at 64: there is no TTR payment to list, so no list is spoken of.
 */
describe('No payment from super, before 65', () => {
	it('every word, in order', () => {
		expect(paying(PAYING.noPaymentBefore65)).toEqual({
			heading: HEADING,
			point: dAfterB('March 2055'),
			opening:
				'In April 2055, the month after the two together reach what the cushion trail still owes, the money in the offset covers what the cushion trail still owes, so no payment from super is worked out. The loan could be paid off that month, at 64 and 10 months, with $62 from the cushion.',
			payments: [],
			after: [TODAYS]
		});
	});
});
