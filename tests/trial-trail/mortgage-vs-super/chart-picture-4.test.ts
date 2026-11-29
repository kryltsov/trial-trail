import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { expectDollars } from '../lib/expect.js';

/**
 * The chart run, Picture 4 (the first example at $5,000 a year), with no target age entered. From
 * `chart-dots.ts`:
 *   A November 2044, 63 and 2 months: the super trail owes $107,562
 *   B October 2046, 65 and 1 month: the offset trail owes $43,949
 *   C September 2051, 70 and 0 months
 * Rows from October 2026: November 2044 is row 217, October 2046 row 240, September 2051 row 299.
 */
describe('The chart run, Picture 4', () => {
	const chart = charted(FOUR_EXAMPLES[3]);

	it('A is November 2044, row 217, where the super trail owes $107,562', () => {
		expect(chart.superCoversLoan).toEqual({ date: { year: 2044, month: 11 }, row: 217 });
		expectDollars(chart.months[217].superTrail.loan.today, 107_562);
	});

	it('B is October 2046, row 240, the offset reaching the loan, where the offset trail owes $43,949', () => {
		expect(chart.goal).toEqual({ date: { year: 2046, month: 10 }, row: 240, offsetCoversLoan: true });
		expectDollars(chart.months[240].offsetTrail.loan.today, 43_949);
	});

	it('C is September 2051, row 299, the last of 300 months', () => {
		expect(chart.loanEnds).toEqual({ date: { year: 2051, month: 9 }, row: 299 });
		expect(chart.months).toHaveLength(300);
	});
});
