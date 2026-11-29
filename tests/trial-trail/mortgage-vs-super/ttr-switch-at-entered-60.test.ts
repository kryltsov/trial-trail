import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';
import { expectCents } from '../lib/expect.js';
import { expectPayments, paidFrom } from '../lib/super-pays.js';

/**
 * Step 17 (F97 item 3): the first example with a retirement age of 60 entered. Nothing moves in
 * dollars of the day; today's dollars switch at 60 (October 2041, row 180): r, 3.7%, for the 180
 * months to it and s, 2.5%, for the months after. The first payment, on 1 October 2041, is at the
 * switch: $28,803.08 / 1.037^15 = $16,701.58, as with 67. The July 2042 payment, 189 months on, is
 * $28,494.04 / (1.037^15 x 1.025^(9/12)) = $16,219.21 (at 67, $16,078.25).
 */
describe('Super pays the super trail loan: a retirement age of 60', () => {
	const at60 = paidFrom(charted({ ...WORKED_EXAMPLE, retirementAge: 60 }));
	const at67 = paidFrom(charted(WORKED_EXAMPLE));

	it('the same payments in dollars of the day, and the same month paid off', () => {
		expect(at60.payments.map((p) => p.amount.ofTheDay)).toEqual(at67.payments.map((p) => p.amount.ofTheDay));
		expect(at60.paidOff).toEqual(at67.paidOff);
	});

	it("today's dollars at s after 60", () => {
		expectPayments(at60.payments, [
			[2041, 10, 180, 28_803.08, 16_701.58],
			[2042, 7, 189, 28_494.04, 16_219.21],
			[2043, 7, 201, 29_139.68, 16_182.17],
			[2044, 7, 213, 28_611.22, 15_501.17],
			[2045, 7, 225, 27_681.36, 14_631.59]
		]);
		expectCents(at60.payments[1].amount.today, 28_494.04 / (Math.pow(1.037, 15) * Math.pow(1.025, 9 / 12)));
	});
});
