import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';

/**
 * The Betashares example's 25-year super total: $3,400 a year at 7% for 25 years is $215,047.
 * Restored on the chart run in step 4 (the owner, 2026-11-21), the super half only. The offset half
 * compared "interest saved", which went with the comparison.
 *
 * Betashares adds the money once a year, at year end:
 *   3,400 x (1.07^25 - 1) / 0.07 = 3,400 x 63.2490 = $215,046.73
 * The engine adds it each month, at month end, and grows super by the twelfth root of 1.07 a month
 * (0.565415%):
 *   (3,400 / 12) x (1.07^25 - 1) / 0.00565415 = $221,861.87
 * The two differ by the factor 0.07 / (12 x 0.00565415) = 1.031691, and by nothing else:
 *   215,046.73 x 1.031691 = 221,861.87
 *
 * $4,000 a year from age 35 on $80,000, 7%, no wage growth, so today's dollars are the dollars of the
 * day. The loan, $1,000,000 with 30 years left at the same monthly rate, is large enough that the
 * offset does not reach it within the 25 years (B), so the extra amount is added in all 300 months.
 */
describe('Betashares example: 25 years at 7%, the super half', () => {
	const monthlyRateOfSeven = Math.pow(1.07, 1 / 12) - 1;
	const { chart } = run({
		age: 35,
		salaryBeforeTax: 80_000,
		extraPerYear: 4_000,
		superReturn: 0.07,
		wageGrowth: 0,
		loanBalance: 1_000_000,
		loanYearsLeft: 30,
		loanRate: 12 * monthlyRateOfSeven
	});

	it('the extra amount is added in all 300 months: B comes later', () => {
		expect(chart.goal!.row).toBeGreaterThan(299);
		expectCents(chart.years[0].superContribution, 3_400);
	});

	it('after 25 years the super from the extra amount is $221,861.87: Betashares $215,046.73 x 1.031691', () => {
		expectCents(chart.months[299].superTrail.tested.ofTheDay, 221_861.87);
		expectCents(chart.months[299].superTrail.tested.today, 221_861.87);
		expectCents(215_046.73 * (0.07 / (12 * monthlyRateOfSeven)), 221_861.87, 'the mapping');
	});
});
