import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';
import { expectDollars } from '../lib/expect.js';

/**
 * The chart run where the loan ends before 60: the first example with $100,000 owing, 5 years left
 * and $1,000 a year (the screen tests' offset-first run), no target age entered.
 *
 * The loan ends on its own after 60 payments: C is September 2031 (row 59). The offset reaches the
 * loan in July 2031 (row 57), and the super from the extra amount covers the super trail's loan the
 * same month. Figures from the same sums as `chart-dots.ts`, switch at 67: at row 57 the super
 * trail owes $3,176 and the offset trail $2,771 in today's dollars.
 *
 * The run ends at C, though the visitor is not 60 until October 2041 (the owner, 2026-11-17): 60
 * months, the last September 2031. In C's month, the run's last, the super trail owes nothing.
 */
describe('The chart run: the loan ends before 60', () => {
	const chart = charted({ ...WORKED_EXAMPLE, loanBalance: 100_000, loanYearsLeft: 5, extraPerYear: 1_000 });

	it('A and B are both July 2031, row 57: $3,176 and $2,771 owed', () => {
		expect(chart.superCoversLoan).toEqual({ date: { year: 2031, month: 7 }, row: 57 });
		expect(chart.goal).toEqual({ date: { year: 2031, month: 7 }, row: 57, offsetCoversLoan: true });
		expectDollars(chart.months[57].superTrail.loan.today, 3_176);
		expectDollars(chart.months[57].offsetTrail.loan.today, 2_771);
	});

	it('C is September 2031, row 59', () => {
		expect(chart.loanEnds).toEqual({ date: { year: 2031, month: 9 }, row: 59 });
	});

	it('the run ends at C: 60 months, the last September 2031', () => {
		expect(chart.months).toHaveLength(60);
		expect(chart.months[59].date).toEqual({ year: 2031, month: 9 });
	});

	it('the super trail owes something the month before C and nothing at C, the last month', () => {
		expect(chart.months[58].superTrail.loan.ofTheDay).toBeGreaterThan(0);
		expect(chart.months[59].superTrail.loan).toEqual({ ofTheDay: 0, today: 0 });
	});
});
