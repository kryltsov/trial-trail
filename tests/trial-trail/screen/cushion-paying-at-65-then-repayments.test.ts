import { describe, it, expect } from 'vitest';
import { CHART_NOTE, paying, PAYING, TODAYS } from '../lib/cushion-paying.js';

/**
 * The payment at 65 is all the super there is, and the repayments bring the loan down to the cushion.
 */
describe('One payment at 65, then the repayments', () => {
	it('how it ends', () => {
		const part = paying(PAYING.at65ThenRepayments);
		expect(part.payments).toEqual(['October 2030: $93', 'July 2031: $60', 'July 2032: $34', 'July 2033: $20', 'July 2034: $11', 'July 2035: $6']);
		expect(part.after).toEqual([
			"From 65, super can be taken in any amount, whether you work or not: one payment of $52 in October 2035 goes on the loan, and the loan's normal repayments bring what is owed down to what the offset holds in March 2037, at 66 and 6 months. The loan could then be paid off with $350 from the cushion.",
			CHART_NOTE,
			TODAYS
		]);
	});
});
