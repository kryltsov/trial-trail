import { describe, it, expect } from 'vitest';
import { dDrawnIn, HEADING, paying, PAYING, TODAYS } from '../lib/cushion-paying.js';

/**
 * The second example with $20,000: before 60 the offset alone covers what is owed.
 */
describe('The offset alone covers the cushion trail loan', () => {
	it('point D, then the month the offset covers it, with no payment from super', () => {
		expect(paying(PAYING.offsetFirst)).toEqual({
			heading: HEADING,
			point: dDrawnIn('September 2029'),
			opening:
				'The money in the offset, $15,322, reaches what the cushion trail still owes, $14,948, in January 2034, at 57 and 4 months, without any super. The loan could be paid off that month with $14,948 from the cushion, so no payment from super is worked out.',
			payments: [],
			after: [TODAYS]
		});
	});
});
