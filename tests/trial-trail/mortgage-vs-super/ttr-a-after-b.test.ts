import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { expectCents } from '../lib/expect.js';
import { expectPayments, paidFrom } from '../lib/super-pays.js';

/**
 * Step 17 (F97 item 3): the third example ($18,000 a year, super 3%, loan 8%), where A (April 2041,
 * row 174) comes after B (February 2040), so the chart draws no A. A is still before 60, so the
 * pension starts at 60, October 2041 (row 180). No new money lands after B. At the end of September
 * 2041: $331,392.44 of super from the extra amount, $318,071.18 owed. Six TTR payments; the sixth,
 * July 2046, is only what is still owed, $14,695.72 by hand from the rounded rows (the engine, at
 * full precision, $14,695.64), and pays the loan off that month (row 237).
 */
describe('Super pays the super trail loan: A after B, before 60', () => {
	const chart = charted(FOUR_EXAMPLES[2]);
	const paid = paidFrom(chart);

	it('A comes after B, before 60; the pension starts at 60', () => {
		expect(chart.superCoversLoan!.row).toBeGreaterThan(chart.goal!.row);
		expect(paid.start).toEqual({ date: { year: 2041, month: 10 }, row: 180, why: 'sixty', unrestricted: false });
		expectCents(paid.atStart.super.ofTheDay, 331_392.44);
		expectCents(paid.atStart.owed.ofTheDay, 318_071.18);
	});

	it('six TTR payments, the last what is still owed', () => {
		expectPayments(paid.payments, [
			[2041, 10, 180, 33_139.24, 19_215.92],
			[2042, 7, 189, 30_493.9, 17_206.7],
			[2043, 7, 201, 28_267.85, 15_381.5],
			[2044, 7, 213, 26_204.3, 13_749.9],
			[2045, 7, 225, 24_291.38, 12_291.38],
			[2046, 7, 237, 14_695.72, 7_170.68]
		]);
		// Less than 10% of the super then ($225,181 by hand): what was still owed.
		expect(paid.payments[5].amount.ofTheDay).toBeLessThan(0.1 * 225_181);
	});

	it('the sixth payment pays the loan off, July 2046', () => {
		expect(paid.paidOff).toEqual({ date: { year: 2046, month: 7 }, row: 237, by: 'payment' });
		expect(paid.atUnrestricted).toBeNull();
	});
});
