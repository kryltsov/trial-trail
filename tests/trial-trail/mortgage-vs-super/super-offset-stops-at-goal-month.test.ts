import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';
import { SUPER_OFFSET_CODE, SUPER_OFFSET_RUNS } from '../lib/super-offset-runs.js';

/**
 * After the goal month the extra amount is added in neither trail, so only the months it was added
 * in count toward the offset.
 *
 * Salary $20,000, $6,000 tested, a $400 loan with 25 years left at 5.4%, from July 2026:
 *   The offset trail's deposit: year-end tax at $20,000 is nil less the offset, plus the levy of
 *   $400; at $14,000 it is $280. 6,000 - 120 = 5,880 a year, $490 a month. After July's interest
 *   and repayment the loan is about $399, so the offset covers it in July 2026, the first month.
 *   The extra amount is added in that month only: 6,000 / 12 = 500.
 *   Without it: 15% of 2,400 is 360. With it: 15% of 2,900 is 435, under $500.
 *   Not counted: 435 - 360 = $75.00. Counting the whole year's $6,000 would give 500 - 360 = $140.
 */
describe('Low income super tax offset: the extra amount stops at the goal month', () => {
	const { chart, flags } = run(SUPER_OFFSET_RUNS.stopsAtGoalMonth);
	const flag = flags.find((f) => f.code === SUPER_OFFSET_CODE);

	it('the goal month is July 2026, the first month', () => {
		expect(chart.goal?.date).toEqual({ year: 2026, month: 7 });
		expect(chart.years[0].extraMonths).toBe(1);
	});

	it('is flagged from 2026-27 with $75.00', () => {
		expect(flag?.financialYear).toBe(2027);
		expectCents(flag!.amount!, 75);
	});
});
