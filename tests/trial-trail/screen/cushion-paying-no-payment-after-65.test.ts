import { describe, it, expect } from 'vitest';
import { dAfterB, HEADING, paying, PAYING, TODAYS } from '../lib/cushion-paying.js';

/**
 * A $10,000 loan at 0% and super losing half its value a year: at the start, after 65, the offset holds what
 * is owed to the cent, so the engine returns no payment. The part says that, and does not fail.
 */
describe('No payment from super, at 65 or over', () => {
	it('every word, in order', () => {
		expect(paying(PAYING.noPaymentAfter65)).toEqual({
			heading: HEADING,
			point: dAfterB('September 2045'),
			opening:
				'In October 2045, the month after the two together reach what the cushion trail still owes, the money in the offset covers what the cushion trail still owes, so no payment from super is worked out. The loan could be paid off that month, at 69 and 7 months, with $236 from the cushion.',
			payments: [],
			after: [TODAYS]
		});
	});
});
