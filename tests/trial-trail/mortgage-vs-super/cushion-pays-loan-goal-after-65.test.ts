import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { cushionOf, cushionPaidFrom, EXAMPLE_SALARY, expectWorkedPayments, workOut, workOutPayments } from '../lib/cushion.js';
import { expectCents } from '../lib/expect.js';

/**
 * Paying off the third trail's loan from super, the goal month after 65: the fourth example, born in
 * October 1976, with $20,000. The goal month is July 2045, at 68, so there is no yearly limit: in August
 * 2045 (row 226) one payment of what the offset does not cover, 163,448.19 - 20,000.00 = $143,448.19, from
 * $144,104.24 of super.
 */
describe('Super pays the third trail loan: the goal month after 65', () => {
	const given = { ...FOUR_EXAMPLES[3], birthMonth: { year: 1976, month: 10 }, cushion: 20_000 };
	const paid = cushionPaidFrom(cushionOf(charted(given)));

	it('starts the month after the goal month, with no limit', () => {
		expect(paid.start).toEqual({ date: { year: 2045, month: 8 }, row: 226, why: 'afterGoal', unrestricted: true });
		expectCents(paid.atStart.super.ofTheDay, 144_104.24);
		expectCents(paid.atStart.owed.ofTheDay, 163_448.19);
	});

	it('one payment, which leaves exactly the cushion', () => {
		expect(paid.payments).toEqual([]);
		expectCents(paid.atUnrestricted!.amount.ofTheDay, 143_448.19);
		expect(paid.paidOff).toMatchObject({ date: { year: 2045, month: 8 }, row: 226, by: 'payment' });
		expect(paid.paidOff.fromOffset.ofTheDay).toBe(20_000);
	});

	it('agrees with the separate arithmetic', () => {
		const worked = workOut(given, EXAMPLE_SALARY, 20_000);
		expectWorkedPayments(paid, worked, workOutPayments(worked, given));
	});
});
