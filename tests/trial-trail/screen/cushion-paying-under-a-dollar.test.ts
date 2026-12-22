import { describe, it, expect } from 'vitest';
import { paying, PAYING, sentencesOf } from '../lib/cushion-paying.js';

/**
 * Super losing half its value a year leaves payments of a few cents. An amount above nil that rounds to $0
 * reads "less than $1", so no line says a payment of $0 was made.
 */
describe('An amount under a dollar', () => {
	it('reads less than $1, and nowhere $0', () => {
		const part = paying(PAYING.underADollar);
		expect(part.payments).toEqual(['April 2038: less than $1', 'July 2038: less than $1', 'July 2039: less than $1', 'July 2040: less than $1', 'July 2041: less than $1']);
		expect(part.after[0]).toBe(
			"After these 5 TTR payments, the loan's normal repayments bring what is owed down to what the offset holds in October 2041, at 63 and 7 months. The loan could then be paid off with $23 from the cushion."
		);
		for (const text of sentencesOf(part)) expect(text).not.toMatch(/\$0\b/);
	});
});
