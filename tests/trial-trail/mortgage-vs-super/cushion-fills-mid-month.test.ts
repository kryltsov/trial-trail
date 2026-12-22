import { describe, it, expect } from 'vitest';
import { inputs, run, type Over } from '../lib/inputs.js';
import { cushionOf, expectWorked, workOut } from '../lib/cushion.js';
import { expectCents } from '../lib/expect.js';

/**
 * The cushion fills part way through a month's extra amount, so that month is split. The run of
 * `offset-reaches-loan`, by hand, with a cushion of $3,000: a $5,000 loan with 1 year left at 6%,
 * repayment $430.33; $20,500 a year tested, a deposit of $1,161.67 a month, or $1,452.08 a month
 * into super. Super grows 0.60449% a month.
 *
 *   month  interest  loan after  offset after  super after
 *     1     25.00     4,594.67     1,161.67         0.00
 *     2     17.17     4,181.50     2,323.33         0.00
 *     3      9.29     3,760.46     3,000.00       606.25    the cushion is full
 *     4      3.80     3,333.93     3,000.00     2,062.00    the goal month
 *
 * Month 3: the offset is short of $3,000 by 3,000 - 2,323.33 = $676.67, and the deposit would be
 * $1,161.67. The other $485.00 is not put into super as it is: it is what is left of the pay after
 * tax. It is 485.00 / 1,161.67 = 41.75% of the month's extra amount, and 41.75% of $1,452.08 is $606.25.
 * Month 4: (3,760.46 - 3,000.00) x 0.005 = 3.80; 606.25 x 1.0060449 + 1,452.08 = 2,062.00. Together
 * 5,062.00, at least the 3,333.93 owed; in month 3, 3,606.25 was not at least 3,760.46.
 */
const OVER: Over = { age: 59, salaryBeforeTax: 100_000, extraPerYear: 20_500, loanBalance: 5_000, loanYearsLeft: 1, loanRate: 0.06, cushion: 3_000 };

describe('The month the cushion fills is split', () => {
	const trail = cushionOf(run(OVER).chart);

	it.each([
		[1, 25.0, 4_594.67, 1_161.67, 0],
		[2, 17.17, 4_181.5, 2_323.33, 0],
		[3, 9.29, 3_760.46, 3_000, 606.25],
		[4, 3.8, 3_333.93, 3_000, 2_062]
	])('month %i: interest $%d, loan $%d, offset $%d, super $%d', (n, interest, loan, offset, tested) => {
		const month = trail.months[n - 1];
		expectCents(month.interest, interest, 'interest');
		expectCents(month.loan.ofTheDay, loan, 'loan');
		expectCents(month.offset.ofTheDay, offset, 'offset');
		expectCents(month.tested.ofTheDay, tested, 'super');
	});

	it('it fills in September 2026, and holds exactly $3,000 from then on', () => {
		expect(trail.cushionFull).toEqual({ date: { year: 2026, month: 9 }, row: 2 });
		for (const month of trail.months.slice(2)) expect(month.offset.ofTheDay).toBe(3_000);
	});

	it('the goal month is October 2026', () => {
		expect(trail.goal).toEqual({ date: { year: 2026, month: 10 }, row: 3 });
	});

	it('every month agrees with the separate arithmetic', () => {
		expectWorked(trail, workOut(inputs(OVER), 100_000, 3_000));
	});
});
