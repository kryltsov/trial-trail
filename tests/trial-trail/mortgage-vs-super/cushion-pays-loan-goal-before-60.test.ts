import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { cushionOf, cushionPaidFrom, EXAMPLE_SALARY, expectWorkedPayments, workOut, workOutPayments } from '../lib/cushion.js';
import { expectCents } from '../lib/expect.js';

/**
 * Paying off the third trail's loan from super, the goal month before 60: the third example with
 * $100,000. The goal month is November 2039, so payments start at 60, October 2041 (row 180). At the end
 * of September 2041: $157,033.71 in super, $100,000.00 in the offset and $170,534.08 owed.
 *
 *   October 2041: 10% of 157,033.71 = $15,703.37 on the loan.
 *   July 2042: $14,449.85, 10% of the super there is by then.
 *   September 2042: the repayments bring what is owed to $96,595.58, which the $100,000 covers. It could be
 *   paid off that month, with no third payment.
 */
describe('Super pays the third trail loan: the goal month before 60', () => {
	const given = { ...FOUR_EXAMPLES[2], cushion: 100_000 };
	const paid = cushionPaidFrom(cushionOf(charted(given)));

	it('starts at 60, October 2041', () => {
		expect(paid.start).toEqual({ date: { year: 2041, month: 10 }, row: 180, why: 'sixty', unrestricted: false });
		expectCents(paid.atStart.super.ofTheDay, 157_033.71);
		expectCents(paid.atStart.offset.ofTheDay, 100_000);
		expectCents(paid.atStart.owed.ofTheDay, 170_534.08);
	});

	it('two payments', () => {
		expect(paid.payments.map((p) => [p.row, p.amount.ofTheDay])).toEqual([[180, 15_703.37], [189, 14_449.85]]);
		expect(paid.atUnrestricted).toBeNull();
	});

	it('then the offset covers what is left, September 2042', () => {
		expect(paid.paidOff).toMatchObject({ date: { year: 2042, month: 9 }, row: 191, by: 'repayments' });
		expectCents(paid.paidOff.fromOffset.ofTheDay, 96_595.58);
	});

	it('agrees with the separate arithmetic', () => {
		const worked = workOut(given, EXAMPLE_SALARY, 100_000);
		expectWorkedPayments(paid, worked, workOutPayments(worked, given));
	});
});
