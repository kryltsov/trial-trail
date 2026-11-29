import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';

/**
 * The chart run where the offset trail's loan is paid off by its own repayments before the offset
 * reaches it: the first example with $100,000 owing and 1 year left (the screen tests' paid-off
 * run), no target age entered.
 *
 * The minimum repayment clears the loan in 12 payments, October 2026 to September 2027, so C is
 * September 2027 (row 11). The offset trail's loan is gone in the same month, while the offset holds
 * about $6,600 in today's dollars: the goal month is September 2027 with nothing owed, the loan paid off first
 * (`offsetCoversLoan` false; the design: "B marks that month"). The super from the extra amount
 * never reaches a loan that is still owed, so there is no A. The run ends at C, though the visitor
 * is not 60 until October 2041 (the owner, 2026-11-17): 12 months.
 */
describe('The chart run: the loan paid off by its own repayments first', () => {
	const chart = charted({ ...WORKED_EXAMPLE, loanBalance: 100_000, loanYearsLeft: 1 });

	it('B is September 2027, row 11, the loan paid off first, with nothing owed', () => {
		expect(chart.goal).toEqual({ date: { year: 2027, month: 9 }, row: 11, offsetCoversLoan: false });
		expect(chart.months[11].offsetTrail.loan).toEqual({ ofTheDay: 0, today: 0 });
		expect(chart.months[11].offsetTrail.offset.ofTheDay).toBeGreaterThan(0);
	});

	it('C is the same month', () => {
		expect(chart.loanEnds).toEqual({ date: { year: 2027, month: 9 }, row: 11 });
	});

	it('there is no A', () => {
		expect(chart.superCoversLoan).toBeNull();
	});

	it('the run ends at C: 12 months, the last September 2027', () => {
		expect(chart.months).toHaveLength(12);
		expect(chart.months[11].date).toEqual({ year: 2027, month: 9 });
	});
});
