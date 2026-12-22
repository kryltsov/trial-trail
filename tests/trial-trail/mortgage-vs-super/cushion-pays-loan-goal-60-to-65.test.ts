import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { cushionOf, cushionPaidFrom, EXAMPLE_SALARY, expectWorkedPayments, workOut, workOutPayments } from '../lib/cushion.js';
import { expectCents } from '../lib/expect.js';

/**
 * Paying off the third trail's loan from super, the goal month between 60 and 65.
 *
 * The first example with $50,000: the goal month is August 2042, ten months after 60, so payments start
 * the month after, September 2042 (row 191), with $166,371.03 in super and $213,149.27 owed. New money
 * still lands in super until B, September 2043 (row 203). Four payments, each 10% of the super that day:
 * $16,637.10, $17,205.33, $17,064.74 and $16,510.14. In August 2045 the $50,000 covers the $49,508.50 left.
 *
 * The fourth example with $20,000: the goal month is July 2045, and 65 is October 2046. Two payments,
 * then one of any amount at 65: $78,714.36, only what the $20,000 does not cover.
 */
describe('Super pays the third trail loan: the goal month between 60 and 65', () => {
	const first = { ...FOUR_EXAMPLES[0], cushion: 50_000 };
	const fourth = { ...FOUR_EXAMPLES[3], cushion: 20_000 };

	it('the first example: the month after the goal month, four payments, and the offset covers the rest', () => {
		const chart = charted(first);
		const paid = cushionPaidFrom(cushionOf(chart));
		expect(paid.start).toEqual({ date: { year: 2042, month: 9 }, row: 191, why: 'afterGoal', unrestricted: false });
		expect(chart.goal!.row).toBeGreaterThan(paid.start.row);
		expectCents(paid.atStart.super.ofTheDay, 166_371.03);
		expectCents(paid.atStart.owed.ofTheDay, 213_149.27);
		expect(paid.payments.map((p) => [p.row, p.amount.ofTheDay])).toEqual([[191, 16_637.1], [201, 17_205.33], [213, 17_064.74], [225, 16_510.14]]);
		expect(paid.atUnrestricted).toBeNull();
		expect(paid.paidOff).toMatchObject({ date: { year: 2045, month: 8 }, row: 226, by: 'repayments' });
		expectCents(paid.paidOff.fromOffset.ofTheDay, 49_508.5);
	});

	it('the fourth example: two payments, and one at 65 that leaves exactly the cushion', () => {
		const paid = cushionPaidFrom(cushionOf(charted(fourth)));
		expect(paid.payments.map((p) => [p.row, p.amount.ofTheDay])).toEqual([[226, 14_410.42], [237, 14_659.18]]);
		expect(paid.atUnrestricted).toMatchObject({ date: { year: 2046, month: 10 }, row: 240 });
		expectCents(paid.atUnrestricted!.amount.ofTheDay, 78_714.36);
		expect(paid.paidOff).toMatchObject({ date: { year: 2046, month: 10 }, row: 240, by: 'payment' });
		expect(paid.paidOff.fromOffset.ofTheDay).toBe(20_000);
	});

	it.each([['first', first], ['fourth', fourth]] as const)('the %s example agrees with the separate arithmetic', (_name, given) => {
		const worked = workOut(given, EXAMPLE_SALARY, given.cushion);
		expectWorkedPayments(cushionPaidFrom(cushionOf(charted(given))), worked, workOutPayments(worked, given));
	});
});
