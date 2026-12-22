import { describe, it, expect } from 'vitest';
import { EACH_ALONE, onScreen } from '../lib/cushion-screen.js';

/**
 * A month when the offset alone and the super alone would each cover the loan: the offset's sentence is
 * used, as money in the offset can be used at any time and super before 60 generally cannot.
 * $836 less $781 is $55.
 */
describe('Point D when each alone would cover the loan', () => {
	it("uses the offset's sentence", () => {
		expect(onScreen(EACH_ALONE).line('D')).toBe(
			'Point \u25CF D, August 2031, at 49 and 11 months: the money in the offset, $836, reaches what the cushion trail still owes, $781, without the super from the extra amount, $915. The loan is not paid off yet: paying it off then would use up all but $55 of the cushion. Money in the offset can be used on the loan at any time.'
		);
	});
});
