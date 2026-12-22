import { describe, it, expect } from 'vitest';
import { dDrawnIn, HEADING, paying, PAYING } from '../lib/cushion-paying.js';

/**
 * The loan ends on its normal repayments before super goes toward it or the offset covers it. It gives no
 * amount, so it does not speak of today's dollars.
 */
describe('The cushion trail loan ends on its repayments', () => {
	it('point D, then the month the repayments pay it off', () => {
		expect(paying(PAYING.loanEnds)).toEqual({
			heading: HEADING,
			point: dDrawnIn('July 2031'),
			opening: "The cushion trail's loan is paid off by its normal repayments in September 2031, at 50, without any super, so no payment from super is worked out.",
			payments: [],
			after: []
		});
	});
});
