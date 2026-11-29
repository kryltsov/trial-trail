import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';

/**
 * The lowest tax rate is 15% in 2026-27 and 14% from 1 July 2027 (Income Tax Rates Act 1986,
 * Schedule 7). The thresholds stay where they are.
 *
 * Salary $40,000, $2,000 tested, wage growth nil so the salary stays in the lowest band.
 *
 * 2026-27, the year-end tax on the $2,000 (pay falls from 40,000 to 38,000):
 *   tax 0.15 x 2,000 = 300; the low income tax offset grows by 0.05 x 2,000 = 100;
 *   levy 0.02 x 2,000 = 40. 300 + 100 + 40 = $440. Deposit 2,000 - 440 = $1,560.
 * 2027-28: tax 0.14 x 2,000 = 280. 280 + 100 + 40 = $420. Deposit $1,580.
 * Super gets 2,000 less 15% = $1,700 in both years: the contributions tax does not change.
 */
describe('The lowest tax rate falls to 14% on 1 July 2027', () => {
	const { chart, flags } = run({ age: 58, salaryBeforeTax: 40_000, extraPerYear: 2_000, wageGrowth: 0 });

	it('2026-27: the offset deposit is $1,560', () => {
		expect(chart.years[0].financialYear).toBe(2027);
		expectCents(chart.years[0].offsetDeposit, 1_560);
	});

	it('2027-28: the offset deposit is $1,580', () => {
		expect(chart.years[1].financialYear).toBe(2028);
		expectCents(chart.years[1].offsetDeposit, 1_580);
	});

	it('super gets $1,700 in both years', () => {
		expectCents(chart.years[0].superContribution, 1_700);
		expectCents(chart.years[1].superContribution, 1_700);
	});

	it('pay of $38,000 is over $35,013, so the levy flag is not raised', () => {
		expect(flags.map((f) => f.code)).not.toContain('LOW_INCOME_LEVY_NOT_MODELLED');
	});
});
