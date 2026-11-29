import { describe, it } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';

/**
 * A salary grows past the $135,000 threshold during the run. The thresholds stay at the same
 * dollar amounts in every year (F11), so the tested dollars move from the 30% band to the 37%
 * band. With the 2% levy that is 32 cents in the dollar, then 39.
 *
 * Salary $133,000, $4,000 tested, wage growth 3.7%. Both grow each 1 July.
 *
 * 2026-27: salary 133,000, tested 4,000. All of it under 135,000.
 *          Tax 0.32 x 4,000 = 1,280. Deposit $2,720.00.
 * 2027-28: salary 137,921, tested 4,148. The top 2,921 is over 135,000; the other 1,227 is under.
 *          Tax 0.39 x 2,921 + 0.32 x 1,227 = 1,139.19 + 392.64 = 1,531.83. Deposit $2,616.17.
 * 2028-29: salary 143,024.08, tested 4,301.48. All of it over 135,000.
 *          Tax 0.39 x 4,301.48 = 1,677.58. Deposit $2,623.90.
 */
describe('A salary crosses the $135,000 threshold', () => {
	const { chart } = run({ age: 57, salaryBeforeTax: 133_000, extraPerYear: 4_000, wageGrowth: 0.037 });

	it.each([
		[0, 133_000, 4_000, 2_720.0],
		[1, 137_921, 4_148, 2_616.17],
		[2, 143_024.08, 4_301.48, 2_623.9]
	])('year %i: salary $%d, tested $%d, deposit $%d', (n, salary, tested, deposit) => {
		expectCents(chart.years[n].salary, salary, 'salary');
		expectCents(chart.years[n].extraUsed, tested, 'amount tested');
		expectCents(chart.years[n].offsetDeposit, deposit, 'deposit');
	});
});
