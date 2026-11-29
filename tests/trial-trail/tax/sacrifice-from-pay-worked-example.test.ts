import { describe, it, expect } from 'vitest';
import { payCost, sacrificeFromPay, runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { toCents } from '$lib/trial-trail/shared/money.js';
import { expectCents } from '../lib/expect.js';

/**
 * The worked example's salary, $99,939.96 a year, paid monthly, no salary sacrifice in place
 * (the plan, F61 item 14; step 5b's plan, section 2).
 *
 * Without a sacrifice the pay is $8,328.33. x 3 / 13 = 1,921.92, so $1,921.99 a week.
 * 0.32 x 1,921.99 - 181.7319 = 433.30, $433 a week; 433 x 13 / 3 = 1,876.33, so $1,876 withheld.
 * Take-home: $6,452.33.
 *
 * $10,000 a year sacrificed: the pay is $7,495.00. x 3 / 13 = 1,729.61, so $1,729.99 a week.
 * 0.32 x 1,729.99 - 181.7319 = 371.86, $372 a week; 372 x 13 / 3 = $1,612 withheld.
 * Take-home: $5,883.00. The sacrifice takes 6,452.33 - 5,883.00 = $569.33 out of each pay
 * (in full: 833.333... - 264 = 569.333...).
 *
 * Working back from $569.33: the withholding falls by a whole number of dollars, k, so the
 * sacrifice is 12 x (569.33 + k). At k = 264 it is 12 x 833.33 = $9,999.96, whose pay is also
 * $7,495.00 and whose withholding falls by 1,876 - 1,612 = 264. No other k fits.
 */
describe('The worked example: $569.33 spared from each monthly pay', () => {
	const salary = 99_939.96;
	const rules = RULES_2026_27;

	it('$10,000 a year takes $569.33 out of each pay', () => {
		expectCents(payCost({ salary, existingSacrificePerYear: 0, sacrificePerYear: 10_000, frequency: 'monthly' }, rules), 569.33, 'out of each pay');
	});

	it('$569.33 each pay stands for $9,999.96 a year, and for nothing else', () => {
		const found = sacrificeFromPay({ sparedPerPay: 569.33, salary, existingSacrificePerYear: 0, frequency: 'monthly' }, rules);
		expect(found).not.toBeNull();
		expect(found!.matches).toEqual([9_999.96]);
		expect(found!.lowest).toBe(9_999.96);
		expect(found!.highest).toBe(9_999.96);
	});

	it("the run's own figure is the same sum: the worked example's per-pay change is $569.33", () => {
		const outcome = runChart(WORKED_EXAMPLE);
		if (!outcome.ok) throw new Error('refused');
		expect(outcome.chart.salary.used).toBe(salary);
		expect(outcome.chart.takeHomeChange.perPay).toBe(569.33);
		expect(outcome.chart.takeHomeChange.perPay).toBe(toCents(payCost({ salary, existingSacrificePerYear: 0, sacrificePerYear: 10_000, frequency: 'monthly' }, rules)));
	});
});
