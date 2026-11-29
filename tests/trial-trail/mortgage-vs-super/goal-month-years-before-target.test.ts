import { describe, it, expect } from 'vitest';
import { goalMonthYearsEarly, run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';

/**
 * The goal month falls years before 60 (the owner, 2026-10-11, F30).
 *
 * $100,000 a year, $20,500 tested, wage growth nil. Age 50, from July 2026.
 *   Deposit: 20,500 less 32% tax = $13,940 a year, $1,161.67 a month.
 *   Super from the tested amount: 20,500 x 0.85 = $17,425 a year, $1,452.08 a month.
 *   Super in both trails: the employer's 12,000 x 0.85 = $10,200 a year, $850 a month, on $100,000.
 * Loan $60,000 with 12 years left at 6% (0.5% a month). Repayment:
 *   60,000 x 0.005 / (1 - 1.005^-144) = $585.51
 * Super return 7.5%: 1.075^(1/12) - 1 = 0.60449% a month.
 *
 * Offset trail. Interest on the loan less the offset, then the repayment, then the deposit.
 *
 *   month            interest  loan after  offset after   cash   loan with no offset
 *     1  Jul 2026     300.00   59,714.49     1,161.67      0.00      59,714.49
 *     2  Aug 2026     292.76   59,421.74     2,323.33      0.00      59,427.55
 *    36  Jun 2029      23.98   44,893.70    41,820.00      0.00      48,769.14
 *    37  Jul 2029      15.37   44,323.56    42,981.67      0.00      48,427.48
 *    38  Aug 2029       6.71   43,744.76    44,143.33      0.00      48,084.11   The goal month
 *    39  Sep 2029       0.00   43,159.25    44,143.33      0.00      47,739.02
 *   112  Oct 2035       0.00      417.01    44,143.33      0.00      17,274.47
 *   113  Nov 2035       0.00        0.00    44,143.33    168.50      16,775.33   (last payment 417.01)
 *   114  Dec 2035       0.00        0.00    44,143.33    754.01      16,273.70
 *   120  Jun 2036       0.00        0.00    44,143.33  4,267.07      13,210.79
 *
 * Month 38 is the first in which the offset, after its deposit, is at least what is owed. That
 * deposit lands in full: 38 x 1,161.67 = $44,143.33. From month 39 neither trail adds the extra
 * amount. The offset trail pays no more interest, so each repayment takes $585.51 off the loan:
 * 43,744.76 less 74 x 585.51 leaves $417.01, paid in month 113. (The cash column, the repayment
 * the other trail is still making set aside, is no longer returned: step 4.)
 *
 * In the goal month (B):
 *   the money in the offset: $44,143.33
 *   super trail's tested money: 1,452.08 x (1.0060449^38 - 1) / 0.0060449 = $61,822.21
 *
 * Since step 4 of the simple version (2026-11-19) the run is the chart run: it goes on to C, the
 * month the loan with no offset is paid off by its repayments alone, 144 months to June 2038. The
 * comparison, the figures at the target age, the cash set aside and what leaves pay went with the
 * parts that showed them; every figure here that stays is as it was. Month 120 is still in the run:
 *   the tested money has grown to 61,822.21 x 1.0060449^82 = $101,337.23 by then.
 *
 * The super milestone: the super built from the tested amount against the loan with no offset.
 *   month 31, Jan 2029: 49,345.16 against 50,452.14 owed
 *   month 32, Feb 2029: 51,095.54 against 50,118.89 owed     The milestone, before the goal month

 */
describe('The goal month falls years before 60', () => {
	const { chart } = run(goalMonthYearsEarly());
	const month = (n: number) => chart.months[n - 1];

	it('the repayment is $585.51, the deposit $1,161.67 a month and the super contribution $1,452.08', () => {
		expectCents(chart.repayment, 585.51);
		expectCents(chart.years[0].offsetDeposit / 12, 1_161.67);
		expectCents(chart.years[0].superContribution / 12, 1_452.08);
	});

	it.each([
		[1, 300.0, 59_714.49, 1_161.67, 0, 59_714.49],
		[2, 292.76, 59_421.74, 2_323.33, 0, 59_427.55],
		[36, 23.98, 44_893.7, 41_820.0, 0, 48_769.14],
		[37, 15.37, 44_323.56, 42_981.67, 0, 48_427.48],
		[38, 6.71, 43_744.76, 44_143.33, 0, 48_084.11],
		[39, 0, 43_159.25, 44_143.33, 0, 47_739.02],
		[112, 0, 417.01, 44_143.33, 0, 17_274.47],
		[113, 0, 0, 44_143.33, 168.5, 16_775.33],
		[114, 0, 0, 44_143.33, 754.01, 16_273.7],
		[120, 0, 0, 44_143.33, 4_267.07, 13_210.79]
	])('month %i: interest $%d, loan $%d, offset $%d, (cash $%d, no longer returned), loan with no offset $%d', (n, interest, loan, offset, _cash, plain) => {
		expectCents(month(n).offsetTrail.interest, interest, 'interest');
		expectCents(month(n).offsetTrail.loan.ofTheDay, loan, 'loan');
		expectCents(month(n).offsetTrail.offset.ofTheDay, offset, 'offset');
		expectCents(month(n).superTrail.loan.ofTheDay, plain, 'loan with no offset');
	});

	it('August 2029 is the goal month (B), and the last month the extra amount is added', () => {
		expect(month(38).date).toEqual({ year: 2029, month: 8 });
		expect(chart.goal).toEqual({ date: { year: 2029, month: 8 }, row: 37, offsetCoversLoan: true });
		expect(month(39).superTrail.tested.ofTheDay).toBeLessThan(month(38).superTrail.tested.ofTheDay * 1.0061);
	});

	it('in the goal month the offset holds $44,143.33 and the super trail $61,822.21 of tested money', () => {
		expectCents(month(38).offsetTrail.offset.ofTheDay, 44_143.33, 'offset');
		expectCents(month(38).superTrail.tested.ofTheDay, 61_822.21, 'super trail');
	});

	it('month 120 is still in the run: the tested money has grown to $101,337.23', () => {
		expectCents(chart.months[119].superTrail.tested.ofTheDay, 101_337.23);
	});

	it('the extra amount is added in every month of three years, in 2 months of 2029-30, and in none after, to June 2038', () => {
		expect(chart.years.map((year) => year.financialYear)).toEqual([2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036, 2037, 2038]);
		expect(chart.years.map((year) => year.months)).toEqual([12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12]);
		expect(chart.years.map((year) => year.extraMonths)).toEqual([12, 12, 12, 2, 0, 0, 0, 0, 0, 0, 0, 0]);
	});

	it('the super milestone is month 32, February 2029: before the goal month', () => {
		expectCents(month(31).superTrail.tested.ofTheDay, 49_345.16);
		expectCents(month(31).superTrail.loan.ofTheDay, 50_452.14);
		expectCents(month(32).superTrail.tested.ofTheDay, 51_095.54);
		expectCents(month(32).superTrail.loan.ofTheDay, 50_118.89);
		expect(chart.superCoversLoan).toEqual({ date: { year: 2029, month: 2 }, row: 31 });
	});

	/**
	 * The same run at a super return of -10% a year. The loans do not move with the super return,
	 * so the goal month and the money in the offset are the same. The super built from the tested
	 * amount shrinks once nothing is added to it, and the loan with no offset falls faster:
	 *   month 75, Sep 2032: 34,053.19 against 34,096.66 owed
	 *   month 76, Oct 2032: 33,755.51 against 33,681.64 owed     The milestone, after the goal month
	 */
	it('at a super return of -10% the milestone is October 2032, after the same goal month', () => {
		const low = run(goalMonthYearsEarly({ superReturn: -0.1 }));
		expect(low.chart.goal?.date).toEqual({ year: 2029, month: 8 });
		expectCents(low.chart.months[37].offsetTrail.offset.ofTheDay, 44_143.33);
		expectCents(low.chart.months[74].superTrail.tested.ofTheDay, 34_053.19);
		expectCents(low.chart.months[74].superTrail.loan.ofTheDay, 34_096.66);
		expectCents(low.chart.months[75].superTrail.tested.ofTheDay, 33_755.51);
		expectCents(low.chart.months[75].superTrail.loan.ofTheDay, 33_681.64);
		expect(low.chart.superCoversLoan).toEqual({ date: { year: 2032, month: 10 }, row: 75 });
	});
});
