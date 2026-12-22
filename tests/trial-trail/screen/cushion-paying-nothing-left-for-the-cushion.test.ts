import { describe, it, expect } from 'vitest';
import { paying, PAYING, sentencesOf } from '../lib/cushion-paying.js';

/**
 * The repayment that brings the loan under the cushion pays all of it, so nothing is left for the cushion.
 */
describe('Nothing left for the cushion to pay', () => {
	it('one TTR payment, then the repayments pay off the rest', () => {
		const part = paying(PAYING.nothingLeft);
		expect(part.payments).toEqual(['August 2034: $187']);
		expect(part.after[0]).toBe("After this 1 TTR payment, the loan's normal repayments pay off the rest in September 2034, at 64.");
		for (const text of sentencesOf(part)) expect(text).not.toContain('from the cushion');
	});
});
