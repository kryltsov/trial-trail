import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';
import { expectPayments, paidFrom } from '../lib/super-pays.js';

/**
 * Step 17 (F97 item 3): the first year's 10% is not reduced for a part year (the register, row 17),
 * so a pension started in June pays in June and again on 1 July. The first example at $10,000 a
 * year, super 2%, loan 8%: A is May 2045 (row 223), so the pension starts in June 2045 (row 224). By
 * hand: $231,063.13 of super from the extra amount, so $23,106.31 in June 2045, then 10% of what is
 * left, $20,830.03, a month later; July 2046; then at 65, October 2046, the rest.
 */
describe('Super pays the super trail loan: a June start pays in June and July', () => {
	const paid = paidFrom(charted({ ...WORKED_EXAMPLE, extraPerYear: 10_000, superReturn: 0.02, loanRate: 0.08 }));

	it('June 2045 and July 2045, a month apart', () => {
		expect(paid.start.date).toEqual({ year: 2045, month: 6 });
		expectPayments(paid.payments, [
			[2045, 6, 224, 23_106.31, 11_727.19],
			[2045, 7, 225, 20_830.03, 10_539.94],
			[2046, 7, 237, 19_121.96, 9_330.44]
		]);
		expect(paid.paidOff).toEqual({ date: { year: 2046, month: 10 }, row: 240, by: 'payment' });
	});
});
