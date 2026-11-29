import { describe, it, expect } from 'vitest';
import { salaryFromTakeHome } from '$lib/trial-trail/tax/salary-from-take-home.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';

/**
 * Take-home pay of $5,318.67 a month, no salary sacrifice in place.
 *
 * The amount withheld is whole dollars, so pay = take-home + a whole number of dollars. Two pays
 * give $5,318.67:
 *   $6,661.67: x 3 / 13 = 1,537.31, so $1,537.99. 0.32 x 1,537.99 - 181.7319 = 310.42, $310 a
 *              week. 310 x 13 / 3 = 1,343.33, so $1,343 a month. 6,661.67 - 1,343 = 5,318.67.
 *   $6,666.67: $1,348 a month (the $80,000 withholding test). 6,666.67 - 1,348 = 5,318.67.
 * A year: 6,661.67 x 12 = $79,940.04 and 6,666.67 x 12 = $80,000.04.
 */
describe('Salary worked back from $5,318.67 a month', () => {
	const found = salaryFromTakeHome({ takeHome: 5318.67, frequency: 'monthly', existingSacrificePerYear: 0 }, RULES_2026_27);

	it('two salaries match: $79,940.04 and $80,000.04', () => {
		expect(found).not.toBeNull();
		expect(found!.matches).toHaveLength(2);
		expectCents(found!.lowest, 79_940.04, 'lowest');
		expectCents(found!.highest, 80_000.04, 'highest');
	});

	it('a run uses the lowest and flags the band', () => {
		const { chart, flags } = run({ pay: { takeHome: 5318.67, frequency: 'monthly' }, salaryBeforeTax: undefined });
		expectCents(chart.salary.used, 79_940.04, 'salary used');
		expectCents(chart.salary.lowest!, 79_940.04, 'lowest');
		expectCents(chart.salary.highest!, 80_000.04, 'highest');
		expect(flags.map((f) => f.code)).toContain('SALARY_BAND');
	});

	it("the visitor's own salary replaces it", () => {
		const { chart } = run({ pay: { takeHome: 5318.67, frequency: 'monthly' }, salaryBeforeTax: 80_000 });
		expect(chart.salary.used).toBe(80_000);
	});
});
