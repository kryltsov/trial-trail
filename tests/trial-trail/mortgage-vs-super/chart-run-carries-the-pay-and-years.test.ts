import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';
import { expectCents } from '../lib/expect.js';

/**
 * Since step 4 of the simple version the chart run is the engine's only run, so it hands back what
 * the parts that stay read: the salary, the repayment, what the extra amount takes out of pay, and
 * each financial year (the pay part, the $1,000 chart, "About this run", the drawers and "How this
 * calculator works"). The figures are the worked example's, as the old run gave them and "How this
 * calculator works" pins them (`worked-example-equals-engine`):
 *   salaries from $99,939.96 to $99,999.96, the lowest used; repayment $3,040.65;
 *   $569.33 a pay, $6,832 a year by withholding, $6,800 at year end;
 *   2026-27: cap $32,500, employer $11,992.80, room $20,507.20, $10,000 used, $8,500 into super,
 *   $6,800 into the offset; 2027-28: $10,370 asked ($10,000 x 1.037).
 */
describe('The chart run carries the pay and the years', () => {
	const chart = charted(WORKED_EXAMPLE);

	it('the salary band and the one used', () => {
		expect(chart.salary).toEqual({ lowest: 99_939.96, highest: 99_999.96, used: 99_939.96 });
	});

	it('the repayment and what the extra amount takes out of pay', () => {
		expectCents(chart.repayment, 3_040.65);
		expect(chart.takeHomeChange).toEqual({ perPay: 569.33, perYearByWithholding: 6_832, perYearAtYearEnd: 6_800 });
	});

	it('the first two years', () => {
		const [first, second] = chart.years;
		expect(first).toMatchObject({ financialYear: 2027, months: 9, cap: 32_500, employerContribution: 11_992.8, room: 20_507.2, extraUsed: 10_000, superContribution: 8_500, offsetDeposit: 6_800 });
		expect(second).toMatchObject({ financialYear: 2028, extraAsked: 10_370 });
	});

	it('the years run on to C: 2026-27 to 2051-52, with no extra amount after B in 2043-44', () => {
		expect(chart.years[0].financialYear).toBe(2027);
		expect(chart.years.at(-1)!.financialYear).toBe(2052);
		const yearOfB = chart.years.find((year) => year.financialYear === 2044)!;
		expect(yearOfB.extraMonths).toBe(3);
		expect(chart.years.filter((year) => year.financialYear > 2044).every((year) => year.extraMonths === 0)).toBe(true);
	});
});
