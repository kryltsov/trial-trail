import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';

/**
 * The chart run with no extra amount: the first example at $0 a year, no target age entered.
 *
 * Nothing goes into the offset or into super from the extra amount, so both are $0 every month and
 * there is no A. Both loans are the same loan with no offset, ending at C, September 2051 (row 299).
 * The engine's goal month is the first month the offset ($0) is at least what is owed: C's month,
 * when nothing is owed. The run returns it as the engine finds it, as the loan paid off by its own
 * repayments (`offsetCoversLoan` false). The design's "no B" with no extra amount is the chart's
 * to draw (step 3).
 */
describe('The chart run with no extra amount', () => {
	const chart = charted({ ...WORKED_EXAMPLE, extraPerYear: 0 });

	it('runs to C, September 2051: 300 months', () => {
		expect(chart.months).toHaveLength(300);
		expect(chart.loanEnds).toEqual({ date: { year: 2051, month: 9 }, row: 299 });
	});

	it('there is no A', () => {
		expect(chart.superCoversLoan).toBeNull();
	});

	it("the goal month is C's month, the loan paid off by its own repayments", () => {
		expect(chart.goal).toEqual({ date: { year: 2051, month: 9 }, row: 299, offsetCoversLoan: false });
	});

	it('super from the extra amount and the offset are $0 every month, and both trails owe the same', () => {
		for (const month of chart.months) {
			expect(month.superTrail.tested).toEqual({ ofTheDay: 0, today: 0 });
			expect(month.offsetTrail.offset).toEqual({ ofTheDay: 0, today: 0 });
			expect(month.offsetTrail.loan).toEqual(month.superTrail.loan);
		}
	});
});
