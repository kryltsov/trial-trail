import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';
import { expectCents } from '../lib/expect.js';
import { paidFrom } from '../lib/super-pays.js';

/**
 * Step 17 (F97 item 3): the first example at $2,000 a year. A is March 2048 (row 257), at 66 and 6
 * months, after 65, so there are no TTR payments: from 65 super can be taken in any amount. In the
 * month after A, April 2048 (row 258), one payment of what is still owed, $116,127.45 ($53,173.06
 * today), from $119,040.37 of super from the extra amount, pays the loan off.
 */
describe('Super pays the super trail loan: A after 65', () => {
	const paid = paidFrom(charted({ ...WORKED_EXAMPLE, extraPerYear: 2_000 }));

	it('starts the month after A, at 65 or over', () => {
		expect(paid.start).toEqual({ date: { year: 2048, month: 4 }, row: 258, why: 'afterA', unrestricted: true });
		expectCents(paid.atStart.super.ofTheDay, 119_040.37);
		expectCents(paid.atStart.owed.ofTheDay, 116_127.45);
	});

	it('no TTR payment; one payment of what is owed, that month', () => {
		expect(paid.payments).toEqual([]);
		expect(paid.atUnrestricted!.date).toEqual({ year: 2048, month: 4 });
		expectCents(paid.atUnrestricted!.amount.ofTheDay, 116_127.45);
		// By hand from the cent-rounded owed figure; the engine brings back the full-precision one.
		expect(Math.abs(paid.atUnrestricted!.amount.today - 53_173.06)).toBeLessThan(0.02);
		expect(paid.paidOff).toEqual({ date: { year: 2048, month: 4 }, row: 258, by: 'payment' });
	});
});
