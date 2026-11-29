import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { expectDollars } from '../lib/expect.js';

/**
 * The chart run, the second example ($20,500 a year, $60,000 owing with 12 years left), with no
 * retirement age entered (today's dollars switch at 67). From `chart-dots.ts`:
 *   A May 2029, 52 and 8 months: the super trail owes $45,202
 *   B December 2029, 53 and 3 months: the offset trail owes $38,505
 *   C September 2038, 62 and 0 months: the loan ends on its own repayments
 * Rows from October 2026: May 2029 is row 31, December 2029 row 38, September 2038 row 143. The
 * visitor is 60 in October 2036 (row 120), before C, so the run ends at C: 144 months.
 */
describe('The chart run, the second example', () => {
	const chart = charted(FOUR_EXAMPLES[1]);

	it('runs to C, September 2038: 144 months', () => {
		expect(chart.months).toHaveLength(144);
		expect(chart.months[143].date).toEqual({ year: 2038, month: 9 });
	});

	it('A is May 2029, row 31, where the super trail owes $45,202', () => {
		expect(chart.superCoversLoan).toEqual({ date: { year: 2029, month: 5 }, row: 31 });
		expectDollars(chart.months[31].superTrail.loan.today, 45_202);
	});

	it('B is December 2029, row 38, the offset reaching the loan, where the offset trail owes $38,505', () => {
		expect(chart.goal).toEqual({ date: { year: 2029, month: 12 }, row: 38, offsetCoversLoan: true });
		expectDollars(chart.months[38].offsetTrail.loan.today, 38_505);
	});

	it('C is September 2038, row 143', () => {
		expect(chart.loanEnds).toEqual({ date: { year: 2038, month: 9 }, row: 143 });
	});
});
