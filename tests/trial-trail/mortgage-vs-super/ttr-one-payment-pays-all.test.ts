import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { expectCents } from '../lib/expect.js';
import { paidFrom } from '../lib/super-pays.js';

/**
 * Step 17 (F97 item 3): the second example with 11 years left. At the end of September 2036 the super
 * from the extra amount is $99,971.02 and the super trail owes $7,038.33, less than 10% of it
 * ($9,997.10). So the one TTR payment, on 1 October 2036, is what is owed, $7,038.33 ($4,894.20
 * today), and pays the loan off that month.
 */
describe('Super pays the super trail loan: one payment pays it all', () => {
	const paid = paidFrom(charted({ ...FOUR_EXAMPLES[1], loanYearsLeft: 11 }));

	it('one TTR payment, of what is owed, pays it off in October 2036', () => {
		expect(paid.start).toEqual({ date: { year: 2036, month: 10 }, row: 120, why: 'sixty', unrestricted: false });
		expect(paid.payments).toHaveLength(1);
		expectCents(paid.payments[0].amount.ofTheDay, 7_038.33);
		expectCents(paid.payments[0].amount.ofTheDay, paid.atStart.owed.ofTheDay);
		expect(Math.abs(paid.payments[0].amount.today - 4_894.2)).toBeLessThan(0.02);
		expect(paid.paidOff).toEqual({ date: { year: 2036, month: 10 }, row: 120, by: 'payment' });
		expect(paid.atUnrestricted).toBeNull();
	});
});
