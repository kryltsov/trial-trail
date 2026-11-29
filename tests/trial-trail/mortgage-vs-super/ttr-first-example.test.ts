import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';
import { expectCents } from '../lib/expect.js';
import { expectPayments, paidFrom } from '../lib/super-pays.js';

/**
 * Step 17 of the simple version (F97 item 3, the owner's rulings of 2026-11-26): paying off the super
 * trail's loan from super, the first example ($10,000 a year), worked by hand in the step's plan.
 *
 * A is August 2041 (row 178), before 60, so the pension starts in October 2041 (row 180), the
 * 60th-birthday month. At the end of September 2041 (row 179) the super from the extra amount is
 * $288,030.78 and the super trail owes $281,459.69; in today's dollars (180 months at 3.7%,
 * 1.037^15 = 1.72456) $167,015.80 and $163,205.53.
 *
 * 1 October 2041: 10% of $288,030.78 = $28,803.08, less than what is owed, so all of it goes on the
 * loan: $252,656.61 is left; October's interest, $1,136.95, less the $3,040.65 repayment leaves
 * $250,752.91. $28,803.08 / 1.72456 = $16,701.58 today. Then each 1 July, 10% of all the super from
 * the extra amount that day (new money lands until B, September 2043, the owner's D5):
 *
 *   October 2041  $28,803.08  ($16,701.58 today)
 *   July 2042     $28,494.04  ($16,078.25)
 *   July 2043     $29,139.68  ($15,855.89)
 *   July 2044     $28,611.22  ($15,012.86)
 *   July 2045     $27,681.36  ($14,006.70)   $34,111.14 still owed
 *
 * Eleven repayments at 0.45% a month are worth $32,566, short of $34,111.14, so a twelfth is
 * needed: July 2045 to June 2046. The loan is paid off by its repayments in June 2046 (row 236),
 * before the July 2046 payment and before 65 (October 2046).
 */
describe('Super pays the super trail loan: the first example', () => {
	const chart = charted(WORKED_EXAMPLE);
	const paid = paidFrom(chart);

	it('the pension starts in October 2041, row 180, the 60th-birthday month', () => {
		expect(paid.start).toEqual({ date: { year: 2041, month: 10 }, row: 180, why: 'sixty', unrestricted: false });
	});

	it('it starts with $288,030.78 of super from the extra amount, $281,459.69 owed', () => {
		expectCents(paid.atStart.super.ofTheDay, 288_030.78);
		expectCents(paid.atStart.owed.ofTheDay, 281_459.69);
		expectCents(paid.atStart.super.today, 167_015.8);
		expect(Math.abs(paid.atStart.owed.today - 163_205.53)).toBeLessThan(0.02);
		// The same figures as the chart's own row for September 2041.
		expect(paid.atStart.super).toEqual(chart.months[179].superTrail.tested);
		expect(paid.atStart.owed).toEqual(chart.months[179].superTrail.loan);
	});

	it('five TTR payments, October 2041 and each July to 2045', () => {
		expectPayments(paid.payments, [
			[2041, 10, 180, 28_803.08, 16_701.58],
			[2042, 7, 189, 28_494.04, 16_078.25],
			[2043, 7, 201, 29_139.68, 15_855.89],
			[2044, 7, 213, 28_611.22, 15_012.86],
			[2045, 7, 225, 27_681.36, 14_006.7]
		]);
	});

	it('the first is 10% of the super, by hand', () => {
		expectCents(paid.payments[0].amount.ofTheDay, 0.1 * 288_030.78);
		expectCents(paid.payments[0].amount.today, 28_803.08 / Math.pow(1.037, 15));
	});

	it('the repayments pay off the rest in June 2046, row 236; nothing is paid at 65', () => {
		expect(paid.paidOff).toEqual({ date: { year: 2046, month: 6 }, row: 236, by: 'repayments' });
		expect(paid.atUnrestricted).toBeNull();
	});
});
