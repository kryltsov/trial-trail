import { describe, it, expect } from 'vitest';
import { OFFSET_ALONE, onScreen } from '../lib/cushion-screen.js';

/**
 * A small loan near its end, with super losing 10% a year: the money in the offset alone reaches what
 * is owed. The line names both amounts, so it cannot read as if super got it there, and what paying
 * the loan off would leave is counted from the offset alone: $1,799 less $1,473 is $326.
 */
describe('Point D when the offset alone covers the loan', () => {
	it('says the offset reaches it without the super', () => {
		expect(onScreen(OFFSET_ALONE).line('D')).toBe(
			'Point \u25CF D, August 2029, at 47 and 11 months: the money in the offset, $1,799, reaches what the cushion trail still owes, $1,473, without the super from the extra amount, $82. The loan is not paid off yet: paying it off then would use up all but $326 of the cushion. Money in the offset can be used on the loan at any time.'
		);
	});
});
