import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';

/**
 * The salary rises by the wage-growth figure on each 1 July after the start.
 *
 * Start October 2026, age 57, salary $80,000, wage growth 3.7%. The run goes on to C, the loan's
 * own end, September 2051: 300 months (step 4; it ended at a target age of 60, September 2029,
 * before, so its fourth year had 3 months). The first four years:
 *
 *   October 2026 to June 2027   9 months   $80,000.00
 *   July 2027 to June 2028     12 months   80,000 x 1.037   = $82,960.00
 *   July 2028 to June 2029     12 months   80,000 x 1.037^2 = $86,029.52
 *   July 2029 to June 2030     12 months   80,000 x 1.037^3 = $89,212.61
 *
 * The extra amount keeps its share of pay: $4,000, then $4,148.00, $4,301.48, $4,460.63.
 */
describe('The salary rises each 1 July', () => {
	const { chart } = run({ today: { year: 2026, month: 10 }, age: 57, salaryBeforeTax: 80_000, wageGrowth: 0.037 });

	it.each([
		[0, 2027, 9, 80_000.0, 4_000.0],
		[1, 2028, 12, 82_960.0, 4_148.0],
		[2, 2029, 12, 86_029.52, 4_301.48],
		[3, 2030, 12, 89_212.61, 4_460.63]
	])('row %i: year ending June %i, %i months, salary $%d, asked $%d', (n, financialYear, months, salary, asked) => {
		const row = chart.years[n];
		expect(row.financialYear).toBe(financialYear);
		expect(row.months).toBe(months);
		expectCents(row.salary, salary, 'salary');
		expectCents(row.extraAsked, asked, 'extra amount');
	});

	it('the run is 300 months, October 2026 to C, September 2051', () => {
		expect(chart.months).toHaveLength(300);
		expect(chart.months[0].date).toEqual({ year: 2026, month: 10 });
		expect(chart.months[299].date).toEqual({ year: 2051, month: 9 });
		expect(chart.loanEnds?.date).toEqual({ year: 2051, month: 9 });
	});
});
