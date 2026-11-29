import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';

/**
 * The offset reaches the loan balance, the extra amount stops, and then the loan runs out.
 *
 * Loan $5,000 with 1 year left at 6% (0.5% a month). Repayment:
 *   5,000 x 0.005 / (1 - 1.005^-12) = $430.33
 * Salary $100,000, $20,500 tested (the whole room: cap 32,500 less the employer's 12,000).
 *   Year-end tax on the $20,500, all in the 30% band: 0.30 x 20,500 + 0.02 x 20,500 = $6,560.
 *   Deposit 20,500 - 6,560 = $13,940 a year, $1,161.67 a month.
 *   Super from the tested amount: 20,500 x 0.85 = $17,425 a year, $1,452.08 a month.
 *
 * Offset trail, month by month. Interest is on the loan less the offset, never below zero; then
 * the repayment; then the deposit lands.
 *
 *   month  interest  loan after  offset after
 *     1     25.00     4,594.67     1,161.67     (5,000 x 0.005 = 25; 5,025 - 430.33)
 *     2     17.17     4,181.50     2,323.33     ((4,594.67 - 1,161.67) x 0.005)
 *     3      9.29     3,760.46     3,485.00     ((4,181.50 - 2,323.33) x 0.005)
 *     4      1.38     3,331.50     4,646.67     ((3,760.46 - 3,485.00) x 0.005). The goal month
 *     5      0.00     2,901.17     4,646.67     (no interest, and no deposit, from here on)
 *    ...
 *    11      0.00       319.18     4,646.67
 *    12      0.00         0.00     4,646.67     (last payment 319.18)
 *
 * Month 4, October 2026, is the goal month: after its deposit the offset ($4,646.67) is at least
 * what is owed ($3,331.50). Its deposit lands in full. From month 5 the extra amount is added in
 * neither trail (the owner, 2026-10-11, F30), so the offset stays at four deposits.
 *
 * In the goal month (B) the loan with no offset owes 3,777.91 x 1.005 - 430.33 = $3,366.47.
 *
 * Super trail. Four contributions of $1,452.08, each landing after the month's return of
 * 1.075^(1/12) - 1 = 0.60449%:
 *   after month 4: 1,452.08 x (1.0060449^4 - 1) / 0.0060449 = $5,861.21
 * It grows on to 5,861.21 x 1.0060449^8 = $6,150.73 by month 12, C, when the loan with no offset is
 * paid off. Since step 4 of the simple version the run ends at C, which here is also the month the
 * run ended in before. The comparison, the cash set aside and what leaves pay went with the parts
 * that showed them.
 *
 * The super milestone. The loan with no offset owes $4,594.67, $4,187.31, $3,777.91 after months
 * 1 to 3. The super built from the tested amount is $1,452.08, $2,912.94, $4,382.64. It passes
 * what is owed in month 3, September 2026: a month before the goal month.

 */
describe('The offset reaches the loan balance', () => {
	const { chart } = run({
		age: 59,
		salaryBeforeTax: 100_000,
		extraPerYear: 20_500,
		loanBalance: 5_000,
		loanYearsLeft: 1,
		loanRate: 0.06
	});
	const month = (n: number) => chart.months[n - 1].offsetTrail;

	it('the repayment is $430.33 and the deposit $1,161.67 a month', () => {
		expectCents(chart.repayment, 430.33);
		expectCents(chart.years[0].extraUsed, 20_500);
		expectCents(chart.years[0].offsetDeposit / 12, 1_161.67);
	});

	it.each([
		[1, 25.0, 4_594.67, 1_161.67],
		[2, 17.17, 4_181.5, 2_323.33],
		[3, 9.29, 3_760.46, 3_485.0],
		[4, 1.38, 3_331.5, 4_646.67],
		[5, 0, 2_901.17, 4_646.67],
		[11, 0, 319.18, 4_646.67],
		[12, 0, 0, 4_646.67]
	])('month %i: interest $%d, loan $%d, offset $%d', (n, interest, loan, offset) => {
		expectCents(month(n).interest, interest, 'interest');
		expectCents(month(n).loan.ofTheDay, loan, 'loan');
		expectCents(month(n).offset.ofTheDay, offset, 'offset');
	});

	it('the offset passes the loan in month 4, October 2026: B, the goal month, the last month the extra amount is added', () => {
		expect(chart.goal).toEqual({ date: { year: 2026, month: 10 }, row: 3, offsetCoversLoan: true });
	});

	it('the extra amount is added in 4 of the 12 months of 2026-27', () => {
		expect(chart.years).toHaveLength(1);
		expect(chart.years[0].months).toBe(12);
		expect(chart.years[0].extraMonths).toBe(4);
	});

	it('in the goal month the loan with no offset owes $3,366.47 and the super from the extra amount is $5,861.21', () => {
		expectCents(chart.months[3].superTrail.loan.ofTheDay, 3_366.47, 'loan with no offset');
		expectCents(chart.months[3].superTrail.tested.ofTheDay, 5_861.21, 'super from the extra amount');
	});

	it('the super from the extra amount grows on to $6,150.73 by month 12, C', () => {
		expectCents(chart.months[11].superTrail.tested.ofTheDay, 6_150.73);
		expect(chart.loanEnds).toEqual({ date: { year: 2027, month: 6 }, row: 11 });
	});

	it('the super milestone is month 3, September 2026: a month before the goal month', () => {
		expectCents(chart.months[1].superTrail.tested.ofTheDay, 2_912.94);
		expectCents(chart.months[1].superTrail.loan.ofTheDay, 4_187.31);
		expectCents(chart.months[2].superTrail.tested.ofTheDay, 4_382.64);
		expectCents(chart.months[2].superTrail.loan.ofTheDay, 3_777.91);
		expect(chart.superCoversLoan).toEqual({ date: { year: 2026, month: 9 }, row: 2 });
	});
});
