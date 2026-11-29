import { describe, it, expect } from 'vitest';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { run } from '../lib/inputs.js';

/**
 * A year wholly after B, the goal month, adds nothing to either trail, so the flags about a year's
 * figures look only at the years up to B (the plan for step 5f, section 1, where B was the
 * comparison month; since step 4 of the simple version, B).
 *
 * $200,000 a year from July 2026, wage growth 3.7%, $10,000 a year, $15,000 owing with 10 years
 * left. The offset equals the loan in March 2029, in 2028-29. The salary plus the employer's 12%
 * first passes Division 293's $250,000 in 2030-31: $231,284 plus $27,754. In 2029-30 it is
 * $223,032 plus $26,764, $249,796. So the run passes the line two years after B, and Division 293
 * is not flagged. Before step 5f it was, from 2030-31.
 *
 * The cap flag, from 2026-27, is before B and stays.
 */
describe('The year flags stop at B', () => {
	const { chart, flags } = run({ age: 50, salaryBeforeTax: 200_000, wageGrowth: 0.037, loanBalance: 15_000, loanYearsLeft: 10, extraPerYear: 10_000 });

	it('B is March 2029', () => {
		expect(chart.goal?.date).toEqual({ year: 2029, month: 3 });
		expect(chart.goal?.offsetCoversLoan).toBe(true);
	});

	it('the run passes the Division 293 line only in 2030-31', () => {
		const passes = chart.years.find((year) => year.salary + year.employerContribution > RULES_2026_27.division293Threshold.value);
		expect(passes?.financialYear).toBe(2031);
	});

	it('Division 293 is not flagged; the cap still is', () => {
		const codes = flags.map((flag) => flag.code);
		expect(codes).not.toContain('DIVISION_293');
		expect(flags.find((flag) => flag.code === 'CAP_REACHED')?.financialYear).toBe(2027);
	});
});
