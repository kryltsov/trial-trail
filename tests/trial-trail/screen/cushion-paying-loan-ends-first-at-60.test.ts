import { describe, it, expect } from 'vitest';
import { dDrawnIn, paying, PAYING, sentencesOf } from '../lib/cushion-paying.js';

/**
 * A loan with two years left whose repayments end in the month of the 60th birthday.
 */
describe('The cushion trail loan ends on its repayments at 60', () => {
	it('says it is without any super, and nothing about super not being available', () => {
		const part = paying(PAYING.loanEndsAt60);
		expect(part.point).toBe(dDrawnIn('October 2027'));
		expect(part.opening).toBe("The cushion trail's loan is paid off by its normal repayments in September 2028, at 60, without any super, so no payment from super is worked out.");
		for (const text of sentencesOf(part)) expect(text).not.toMatch(/before super/);
	});
});
