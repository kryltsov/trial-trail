import { describe, it, expect } from 'vitest';
import { HEADING, paying, PAYING } from '../lib/cushion-paying.js';

/**
 * A loan with one year left: it is paid off before the offset and the super together reach it.
 */
describe('The cushion trail has no goal month', () => {
	it('one sentence', () => {
		expect(paying(PAYING.noGoal)).toEqual({
			heading: HEADING,
			point: null,
			opening:
				"The cushion trail's loan is paid off by its normal repayments before the money in the offset and the super from the extra amount together reach what it still owes, so no payment from super is worked out.",
			payments: [],
			after: []
		});
	});
});
