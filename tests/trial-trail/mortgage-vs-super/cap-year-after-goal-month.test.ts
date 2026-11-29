import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';

/**
 * The cap would cut the extra amount in a later year, but the goal month comes first. An amount
 * that is no longer added cannot be cut, so the cap is not flagged.
 *
 * Salary $150,000, $14,500 tested, wage growth 3.7%: the run in `cap-reached.test.ts`, where the
 * room in 2027-28 ($13,834.00) is less than the amount asked ($15,036.50). Here the loan is $5,000
 * with 2 years left at 6% (repayment $221.60), from July 2026 to C, June 2028: 24 months. (Before
 * step 4 the loan had 1 year left and the run went on to the target age; the run now ends at C, so
 * the loan is given a second year to keep 2027-28 inside it.)
 *   Pay with the amount is $135,500, so all of it is taxed at 37% plus the 2% levy.
 *   Deposit: 14,500 x 0.61 = $8,845 a year, $737.08 a month.
 *
 *   month           interest  loan after  offset after
 *     1  Jul 2026     25.00    4,803.40       737.08
 *     2  Aug 2026     20.33    4,602.13     1,474.17
 *     3  Sep 2026     15.64    4,396.16     2,211.25
 *     4  Oct 2026     10.92    4,185.48     2,948.33
 *     5  Nov 2026      6.19    3,970.07     3,685.42
 *     6  Dec 2026      1.42    3,749.89     4,422.50     The goal month
 *     7  Jan 2027      0.00    3,528.28     4,422.50
 *
 * The extra amount is added in 6 months of 2026-27 and in none of 2027-28. The year's own figures
 * still show the room and the amount asked, as they would be.
 */
describe('The cap would cut the amount in a year after the goal month', () => {
	const { chart, flags } = run({
		age: 58,
		salaryBeforeTax: 150_000,
		extraPerYear: 14_500,
		wageGrowth: 0.037,
		loanBalance: 5_000,
		loanYearsLeft: 2,
		loanRate: 0.06
	});

	it.each([
		[1, 25.0, 4_803.4, 737.08],
		[2, 20.33, 4_602.13, 1_474.17],
		[3, 15.64, 4_396.16, 2_211.25],
		[4, 10.92, 4_185.48, 2_948.33],
		[5, 6.19, 3_970.07, 3_685.42],
		[6, 1.42, 3_749.89, 4_422.5],
		[7, 0, 3_528.28, 4_422.5]
	])('month %i: interest $%d, loan $%d, offset $%d', (n, interest, loan, offset) => {
		const month = chart.months[n - 1].offsetTrail;
		expectCents(month.interest, interest, 'interest');
		expectCents(month.loan.ofTheDay, loan, 'loan');
		expectCents(month.offset.ofTheDay, offset, 'offset');
	});

	it('December 2026 is the goal month, and the run ends at C, June 2028', () => {
		expect(chart.goal?.date).toEqual({ year: 2026, month: 12 });
		expect(chart.loanEnds?.date).toEqual({ year: 2028, month: 6 });
	});

	it('the extra amount is added in 6 months of 2026-27 and none of 2027-28', () => {
		expect(chart.years.map((year) => year.financialYear)).toEqual([2027, 2028]);
		expect(chart.years.map((year) => year.extraMonths)).toEqual([6, 0]);
	});

	it('2027-28 still shows its room of $13,834.00 against $15,036.50 asked', () => {
		expectCents(chart.years[1].room, 13_834.0, 'room');
		expectCents(chart.years[1].extraAsked, 15_036.5, 'asked');
	});

	it('the cap is not flagged: no amount was added in the year it would have cut', () => {
		expect(flags.map((f) => f.code)).not.toContain('CAP_REACHED');
	});
});
