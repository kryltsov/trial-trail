import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { expectCents } from '../lib/expect.js';
import { expectPayments, paidFrom } from '../lib/super-pays.js';

/**
 * Step 17 (F97 item 3): the second example, born October 1976, $60,000 over 12 years at $20,500 a
 * year. A is May 2029, long before 60, so the pension starts in October 2036 (row 120). At the end
 * of September 2036 the super from the extra amount is $102,466.90 and the super trail owes
 * $12,872.66 ($8,951.19 today: the figure the old clearing gave, F88). 10% of $102,466.90 is
 * $10,246.69, less than what is owed, so one TTR payment of $10,246.69 ($7,125.18 today) leaves
 * $2,625.97, and the repayments of $567.05 pay it off in February 2037 (row 124), before the July
 * 2037 payment.
 */
describe('Super pays the super trail loan: the second example', () => {
	const paid = paidFrom(charted(FOUR_EXAMPLES[1]));

	it('starts in October 2036, at 60', () => {
		expect(paid.start).toEqual({ date: { year: 2036, month: 10 }, row: 120, why: 'sixty', unrestricted: false });
		expectCents(paid.atStart.super.ofTheDay, 102_466.9);
		expectCents(paid.atStart.owed.ofTheDay, 12_872.66);
		expectCents(paid.atStart.owed.today, 8_951.19);
	});

	it('one TTR payment, capped at 10% of the super', () => {
		expectPayments(paid.payments, [[2036, 10, 120, 10_246.69, 7_125.18]]);
	});

	it('the repayments pay off the rest in February 2037', () => {
		expect(paid.paidOff).toEqual({ date: { year: 2037, month: 2 }, row: 124, by: 'repayments' });
		expect(paid.atUnrestricted).toBeNull();
	});
});
