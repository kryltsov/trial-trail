import { describe, it, expect } from 'vitest';
import { onScreen, SUPER_ALONE } from '../lib/cushion-screen.js';

/**
 * A small loan and a small cushion: the super from the extra amount alone reaches what is owed. The
 * line says so, names the money in the offset, and does not say the cushion would be used.
 */
describe('Point D when the super alone covers the loan', () => {
	it('says the super reaches it without the money in the offset', () => {
		expect(onScreen(SUPER_ALONE).line('D')).toBe(
			'Point \u25CF D, July 2031, at 49 and 10 months: the super from the extra amount, $3,710, reaches what the cushion trail still owes, $3,063, without the money in the offset, $419. The loan is not paid off yet. Before 60, super generally cannot be used on the loan.'
		);
	});
});
