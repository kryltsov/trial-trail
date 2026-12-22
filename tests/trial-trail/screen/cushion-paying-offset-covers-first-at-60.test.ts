import { describe, it, expect } from 'vitest';
import { dDrawnIn, paying, PAYING, sentencesOf } from '../lib/cushion-paying.js';

/**
 * A $30,000 loan, $1,000 a year and a $500 cushion: the offset covers what is owed in the very month of the
 * 60th birthday, when super could go toward it too. The words hold there as well.
 */
describe('The offset alone covers the cushion trail loan at 60', () => {
	it('says it is without any super, and nothing about super not being available', () => {
		const part = paying(PAYING.offsetFirstAt60);
		expect(part.point).toBe(dDrawnIn('January 2038'));
		expect(part.opening).toBe(
			'The money in the offset, $246, reaches what the cushion trail still owes, $153, in March 2046, at 60, without any super. The loan could be paid off that month with $153 from the cushion, so no payment from super is worked out.'
		);
		for (const text of sentencesOf(part)) expect(text).not.toMatch(/before super/);
	});
});
