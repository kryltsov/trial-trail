import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';
import { expectCents, expectDollars } from '../lib/expect.js';
import { expectPayments, paidFrom } from '../lib/super-pays.js';

/**
 * Step 17 (F97 item 3): the first example at $8,000 a year, super 3%, loan 8%. A (September 2045,
 * row 227, at 64) comes after B, so the chart draws no A; A is after 60, so the pension starts the
 * month after it, October 2045 (row 228). By hand: $220,372.08 of super from the extra amount,
 * $220,100.85 owed; TTR payments in October 2045 ($22,037.21) and July 2046 ($20,278.09); at 65,
 * October 2046, one payment of the rest, $145,771.21, pays it off.
 */
describe('Super pays the super trail loan: A after B and after 60', () => {
	const chart = charted({ ...WORKED_EXAMPLE, extraPerYear: 8_000, superReturn: 0.03, loanRate: 0.08 });
	const paid = paidFrom(chart);

	it('A comes after B; the pension starts the month after A', () => {
		expect(chart.superCoversLoan!.row).toBe(227);
		expect(chart.superCoversLoan!.row).toBeGreaterThan(chart.goal!.row);
		expect(paid.start).toEqual({ date: { year: 2045, month: 10 }, row: 228, why: 'afterA', unrestricted: false });
		expectCents(paid.atStart.super.ofTheDay, 220_372.08);
		expectCents(paid.atStart.owed.ofTheDay, 220_100.85);
	});

	it('two TTR payments, then one at 65', () => {
		expectPayments(paid.payments, [
			[2045, 10, 228, 22_037.21, 11_049.95],
			[2046, 7, 237, 20_278.09, 9_894.56]
		]);
		expectDollars(paid.atUnrestricted!.amount.ofTheDay, 145_771.21);
		expect(paid.paidOff).toEqual({ date: { year: 2046, month: 10 }, row: 240, by: 'payment' });
	});
});
