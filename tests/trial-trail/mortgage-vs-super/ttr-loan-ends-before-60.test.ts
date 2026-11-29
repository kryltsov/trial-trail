import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';

/**
 * Step 17 (F97 item 3): the first example with $150,000 over 8 years. The loan is paid off by its
 * normal repayments alone in September 2034 (C, at 53), before 60, so no payment from super is
 * worked out.
 */
describe('Super pays the super trail loan: the loan ends before 60', () => {
	const chart = charted({ ...WORKED_EXAMPLE, loanBalance: 150_000, loanYearsLeft: 8 });

	it('C is before 60, and the loan is paid off first', () => {
		expect(chart.loanEnds!.date).toEqual({ year: 2034, month: 9 });
		expect(chart.superCoversLoan).not.toBeNull();
		expect(chart.superPaysLoan).toEqual({ kind: 'paidOffFirst' });
	});
});
