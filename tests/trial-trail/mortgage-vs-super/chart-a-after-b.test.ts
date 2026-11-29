import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { expectDollars } from '../lib/expect.js';

/**
 * The chart run, Picture 3 (the first example at $18,000 a year, a super return of 3% and a loan
 * rate of 8%), with no target age entered. A comes after B. The run still returns A: whether it is
 * drawn is the chart's to decide (the design: "None drawn: April 2041 is after B"). From
 * `chart-dots.ts`:
 *   A April 2041, 59 and 7 months: the super trail owes $192,265 (after B: not drawn)
 *   B February 2040, 58 and 5 months: the offset trail owes $123,437
 *   C September 2051, 70 and 0 months
 * Rows from October 2026: February 2040 is row 160, April 2041 row 174, September 2051 row 299.
 */
describe('The chart run, Picture 3: A after B', () => {
	const chart = charted(FOUR_EXAMPLES[2]);

	it('B is February 2040, row 160, the offset reaching the loan, where the offset trail owes $123,437', () => {
		expect(chart.goal).toEqual({ date: { year: 2040, month: 2 }, row: 160, offsetCoversLoan: true });
		expectDollars(chart.months[160].offsetTrail.loan.today, 123_437);
	});

	it('A is April 2041, row 174, after B, where the super trail owes $192,265', () => {
		expect(chart.superCoversLoan).toEqual({ date: { year: 2041, month: 4 }, row: 174 });
		expect(chart.superCoversLoan!.row).toBeGreaterThan(chart.goal!.row);
		expectDollars(chart.months[174].superTrail.loan.today, 192_265);
	});

	it('C is September 2051, row 299, the last of 300 months', () => {
		expect(chart.loanEnds).toEqual({ date: { year: 2051, month: 9 }, row: 299 });
		expect(chart.months).toHaveLength(300);
	});
});
