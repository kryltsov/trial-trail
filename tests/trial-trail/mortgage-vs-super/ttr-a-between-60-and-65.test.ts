import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { expectCents, expectDollars } from '../lib/expect.js';
import { expectPayments, paidFrom } from '../lib/super-pays.js';

/**
 * Step 17 (F97 item 3): the fourth example ($5,000 a year). A is November 2044 (row 217), at 63 and
 * 2 months, after 60, so the pension starts the month after A, December 2044 (row 218). At the end
 * of November 2044: $208,338.74 of super from the extra amount, $208,116.93 owed ($107,562.28 today,
 * the A line's figure). TTR payments in December 2044, July 2045 and July 2046; then, from the month
 * of 65 (October 2046, row 240), one payment of what is still owed, $94,590.94 by hand
 * ($45,737.71 today), which pays the loan off that month.
 */
describe('Super pays the super trail loan: A between 60 and 65', () => {
	const paid = paidFrom(charted(FOUR_EXAMPLES[3]));

	it('starts the month after A, December 2044', () => {
		expect(paid.start).toEqual({ date: { year: 2044, month: 12 }, row: 218, why: 'afterA', unrestricted: false });
		expectCents(paid.atStart.super.ofTheDay, 208_338.74);
		expectCents(paid.atStart.owed.ofTheDay, 208_116.93);
		expectDollars(paid.atStart.owed.today, 107_562);
	});

	it('three TTR payments', () => {
		expectPayments(paid.payments, [
			[2044, 12, 218, 20_833.87, 10_767.69],
			[2045, 7, 225, 20_043.96, 10_142.19],
			[2046, 7, 237, 20_268.87, 9_890.06]
		]);
	});

	it('at 65 one payment of the rest pays it off, October 2046', () => {
		expect(paid.atUnrestricted!.date).toEqual({ year: 2046, month: 10 });
		expect(paid.atUnrestricted!.row).toBe(240);
		expectDollars(paid.atUnrestricted!.amount.ofTheDay, 94_590.94);
		expectDollars(paid.atUnrestricted!.amount.today, 45_737.71);
		expect(paid.paidOff).toEqual({ date: { year: 2046, month: 10 }, row: 240, by: 'payment' });
	});
});
