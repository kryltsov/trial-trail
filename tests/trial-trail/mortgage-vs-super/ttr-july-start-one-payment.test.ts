import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';
import { expectPayments, paidFrom } from '../lib/super-pays.js';

/**
 * Step 17 (F97 item 3): a pension that starts on 1 July pays once that month, not twice. The first
 * example at $12,000 a year, super 2%, loan 8%: A is June 2044 (row 212), so the pension starts in
 * July 2044 (row 213). By hand: $255,118.20 of super from the extra amount, so $25,511.82 that
 * July; then July 2045 and July 2046; then, at 65 (October 2046), one payment of the rest,
 * $111,992.27.
 */
describe('Super pays the super trail loan: a July start pays once that month', () => {
	const paid = paidFrom(charted({ ...WORKED_EXAMPLE, extraPerYear: 12_000, superReturn: 0.02, loanRate: 0.08 }));

	it('one payment in July 2044, then each July', () => {
		expect(paid.start.date).toEqual({ year: 2044, month: 7 });
		expectPayments(paid.payments, [
			[2044, 7, 213, 25_511.82, 13_386.55],
			[2045, 7, 225, 23_419.85, 11_850.38],
			[2046, 7, 237, 21_499.42, 10_490.5]
		]);
		expect(paid.atUnrestricted!.row).toBe(240);
		expect(paid.paidOff).toEqual({ date: { year: 2046, month: 10 }, row: 240, by: 'payment' });
	});
});
