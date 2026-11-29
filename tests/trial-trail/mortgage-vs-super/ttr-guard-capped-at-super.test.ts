import { describe, it, expect } from 'vitest';
import { superPaysLoan } from '$lib/trial-trail/mortgage-vs-super/super-pays-loan.js';
import { expectCents } from '../lib/expect.js';

/**
 * Step 17 (F97 item 3): no payment is ever more than the super there is. No example reaches it (from
 * A on, the super covers the loan and the gap only widens with a return of 0% or more), so the
 * function is called with figures made up for it: $1,000 of super, $50,000 owed, a return of 0%, a
 * loan rate of 0%, a $1,000 repayment, and 65 two months after the start.
 *
 *   Month 0 (a July): 10% of $1,000 = $100. Super $900, owed $49,900, less $1,000 repaid: $48,900.
 *   Month 1: no payment. Owed $47,900.
 *   Month 2, at 65: what is owed is $47,900, but only $900 of super is there, so $900 is paid.
 *   Owed $47,000, less $1,000: $46,000. Then the repayments: 46 more months, so it is paid off in
 *   month 48.
 */
describe('Super pays the super trail loan: never more than the super there is', () => {
	const run = superPaysLoan({
		start: { year: 2040, month: 7 },
		superAtStart: 1_000,
		owedAtStart: 50_000,
		contributions: new Array(60).fill(0),
		repayment: 1_000,
		loanRate: 0,
		superReturn: 0,
		share: 0.1,
		monthsToUnrestricted: 2
	});

	it('the TTR payment is 10%; the payment at 65 is the super there is', () => {
		expect(run.payments.map((p) => p.amount)).toEqual([100]);
		expectCents(run.atUnrestricted!.amount, 900);
		expect(run.atUnrestricted!.monthsAfterStart).toBe(2);
	});

	it('the repayments pay off the rest', () => {
		expect(run.paidOff).toEqual({ date: { year: 2044, month: 7 }, monthsAfterStart: 48, by: 'repayments' });
	});
});
