import { describe, it, expect } from 'vitest';
import type { YearMonth } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { goalMonthYearsEarly, run, type Over } from '../lib/inputs.js';

/**
 * Both trails cost the visitor the same in every month up to and including B. This is a rule that
 * must hold in every run, not a figure, so it is checked across runs that stress it: the offset
 * trail's loan ending early (in the month it ends, the repayment it no longer needs is set aside), a
 * salary crossing a tax threshold, the cap cutting the amount, and the extra amount stopping at B.
 * The page's "Up to B both have taken the same money from pay" rests on it.
 *
 * Restored on the chart run in step 4 (the owner, 2026-11-21) from the old `equal-cost-every-month`,
 * which ran to the target age. What leaves pay in a month is the loan repayment (or the same dollars
 * set aside, once the offset trail's loan is gone) plus the take-home pay the extra amount costs,
 * which is the offset trail's deposit.
 *
 * Three runs' B months are worked by hand in their own files: October 2026 (`offset-reaches-loan`,
 * $430.33 + $1,161.67 = $1,592.00 leaves pay), January 2029 and August 2029
 * (`goal-month-years-before-target`, $585.51 + $1,161.67 = $1,747.18). The loan that ends years
 * early, by hand:
 *
 *   $80,000 growing 3.7% each July, $12,000 tested and growing with it. All of it is taxed at 30%
 *   plus the 2% levy in every year, so the deposit is 68% of it:
 *     2026-27  12,000.00 x 0.68 / 12 = $680.00 a month
 *     2027-28  12,444.00 x 0.68 / 12 = $705.16
 *     2028-29  12,904.43 x 0.68 / 12 = $731.25
 *   Loan $60,000 with 4 years left at 5.4% (0.45% a month): repayment $1,392.66.
 *
 *     month           interest  loan after  offset after
 *      30  Dec 2028     16.73   22,619.30    21,009.43
 *      31  Jan 2029      7.24   21,233.89    21,740.68     B
 *
 *   What leaves pay: 1,392.66 + 731.25 = $2,123.91 in January 2029.
 *
 * The other runs' B is the engine's (the run goes on to C, where B always comes by): the rule is
 * checked whatever month it is.
 */
const RUNS: [name: string, over: Over, b: YearMonth | null][] = [
	['the base run', {}, null],
	['the offset reaches the loan and the loan ends', { age: 59, salaryBeforeTax: 100_000, extraPerYear: 20_500, loanBalance: 5_000, loanYearsLeft: 1, loanRate: 0.06 }, { year: 2026, month: 10 }],
	['a salary crosses a tax threshold', { age: 57, salaryBeforeTax: 133_000, extraPerYear: 4_000, wageGrowth: 0.037 }, null],
	['the cap cuts the tested amount', { age: 55, salaryBeforeTax: 150_000, extraPerYear: 14_500, wageGrowth: 0.037 }, null],
	['the loan ends years early', { age: 50, loanBalance: 60_000, loanYearsLeft: 4, extraPerYear: 12_000, wageGrowth: 0.037 }, { year: 2029, month: 1 }],
	['B falls years before 60', goalMonthYearsEarly(), { year: 2029, month: 8 }],
	['the offset trail\'s loan is paid off first: its last repayment is short, and the rest set aside', { loanBalance: 100_000, loanYearsLeft: 1 }, null]
];

/** Each rounded figure can be half a cent out, and a sum of them a little more. */
const A_CENT_OR_TWO = 0.021;

describe('Both trails cost the same in every month up to B', () => {
	describe.each(RUNS)('%s', (_name, over, b) => {
		const { chart } = run(over);
		const goal = chart.goal!;
		/** The repayment the loan with no offset made in a month: what it owed, plus interest, less what it owes now. */
		const repaid = (row: number) => {
			const before = row === 0 ? (over.loanBalance ?? 500_000) : chart.months[row - 1].superTrail.loan.ofTheDay;
			return before + chart.months[row].superTrail.interest - chart.months[row].superTrail.loan.ofTheDay;
		};
		const depositIn = (row: number) => {
			const date = chart.months[row].date;
			const financialYear = date.month >= 7 ? date.year + 1 : date.year;
			return chart.years.find((year) => year.financialYear === financialYear)!.offsetDeposit / 12;
		};

		it(b ? `B is ${b.year}-${b.month}` : 'B is reached', () => {
			expect(goal).not.toBeNull();
			if (b) expect(goal.date).toEqual(b);
		});

		it('both trails take the same dollars out of pay in every month up to and including B', () => {
			for (const month of chart.months.slice(0, goal.row + 1)) {
				expect(month.offsetTrail.outOfPay, `${month.date.year}-${month.date.month}: offset trail ${month.offsetTrail.outOfPay}, super trail ${month.superTrail.outOfPay}`).toBe(month.superTrail.outOfPay);
			}
		});

		it('which is the repayment plus what the extra amount takes out of pay', () => {
			for (let row = 0; row <= goal.row; row++) {
				const month = chart.months[row];
				expect(depositIn(row)).toBeGreaterThan(0);
				expect(Math.abs(month.superTrail.outOfPay - (repaid(row) + depositIn(row))), `${month.date.year}-${month.date.month}: ${month.superTrail.outOfPay}`).toBeLessThan(A_CENT_OR_TWO);
			}
		});

		it('the offset trail never owes more than the trail with no offset', () => {
			for (const month of chart.months) expect(month.offsetTrail.loan.ofTheDay).toBeLessThanOrEqual(month.superTrail.loan.ofTheDay);
		});
	});

	it('the hand-worked months: $1,592.00, $2,123.91 and $1,747.18 leave pay at B, in both trails', () => {
		for (const [n, expected] of [[1, 1_592], [4, 2_123.91], [5, 1_747.18]] as const) {
			const { chart } = run(RUNS[n][1]);
			const atB = chart.months[chart.goal!.row];
			expect(Math.abs(atB.superTrail.outOfPay - expected)).toBeLessThan(0.0051);
			expect(Math.abs(atB.offsetTrail.outOfPay - expected)).toBeLessThan(0.0051);
		}
		const { chart } = run(RUNS[4][1]);
		expect(Math.abs(chart.months[30].offsetTrail.offset.ofTheDay - 21_740.68)).toBeLessThan(0.0051);
		expect(Math.abs(chart.months[30].offsetTrail.loan.ofTheDay - 21_233.89)).toBeLessThan(0.0051);
		expect(Math.abs(chart.months[29].offsetTrail.offset.ofTheDay - 21_009.43)).toBeLessThan(0.0051);
		expect(Math.abs(chart.months[29].offsetTrail.loan.ofTheDay - 22_619.3)).toBeLessThan(0.0051);
	});

	it("the paid-off run: B is the offset trail's loan paid off by its own repayments, and the set-aside keeps the two trails level", () => {
		const { chart } = run(RUNS[6][1]);
		expect(chart.goal?.offsetCoversLoan).toBe(false);
		const atB = chart.months[chart.goal!.row];
		expect(atB.offsetTrail.loan.ofTheDay).toBe(0);
		expect(atB.offsetTrail.outOfPay).toBe(atB.superTrail.outOfPay);
	});
});
