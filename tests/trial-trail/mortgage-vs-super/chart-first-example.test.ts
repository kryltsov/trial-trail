import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';
import { expectDollars } from '../lib/expect.js';

/**
 * The simple version's chart run (`runChart`), the first example ($10,000 a year), with no target
 * age entered, so today's dollars switch at 67. The figures are the design's table, printed by
 * the design's own script:
 *   A August 2041, 59 and 11 months: the super trail owes $164,728
 *   B September 2043, 62 and 0 months: the offset trail owes $80,763
 *   C September 2051, 70 and 0 months: the loan ends on its own repayments
 * Rows count from October 2026, row 0: August 2041 is row 178, September 2043 row 203, September
 * 2051 row 299. C comes after 60 (October 2041), so the run ends at C: 300 months.
 */
describe('The chart run, the first example', () => {
	const chart = charted(WORKED_EXAMPLE);

	it('runs from October 2026 to C, September 2051: 300 months', () => {
		expect(chart.months).toHaveLength(300);
		expect(chart.months[0].date).toEqual({ year: 2026, month: 10 });
		expect(chart.months[299].date).toEqual({ year: 2051, month: 9 });
	});

	it('A is August 2041, row 178, where the super trail owes $164,728 in today\'s dollars', () => {
		expect(chart.superCoversLoan).toEqual({ date: { year: 2041, month: 8 }, row: 178 });
		expectDollars(chart.months[178].superTrail.loan.today, 164_728);
	});

	it('B is September 2043, row 203, the offset reaching the loan, where the offset trail owes $80,763', () => {
		expect(chart.goal).toEqual({ date: { year: 2043, month: 9 }, row: 203, offsetCoversLoan: true });
		expectDollars(chart.months[203].offsetTrail.loan.today, 80_763);
	});

	it('C is September 2051, row 299, the last row', () => {
		expect(chart.loanEnds).toEqual({ date: { year: 2051, month: 9 }, row: 299 });
	});
});
