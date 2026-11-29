import { describe, it } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';

/**
 * The Betashares example's split: $80,000 a year, $4,000 of it before tax, 2026-27.
 *
 * Into super: 4,000 less 15% contributions tax = $3,400.
 * Into the offset: the $4,000 less the year-end tax it would have borne.
 *   Year-end tax on $80,000: 14,520 + 1,600 levy = $16,120.
 *   Year-end tax on $76,000: 4,020 + 0.30 x 31,000 = 13,320, + 1,520 levy = $14,840.
 *   16,120 - 14,840 = $1,280. 4,000 - 1,280 = $2,720.
 * On the payslip (the ATO's withholding formulas, monthly pay):
 *   $6,666.67 has $1,348 withheld and $6,333.33 has $1,239: $109 less.
 *   Pay falls 333.33 and withholding falls 109, so take-home falls $224.33 a month.
 *   224.33 x 12 = $2,692 a year. The other $28 of the $2,720 comes back in the tax refund.
 */
describe('Betashares example: $4,000 before tax at $80,000', () => {
	const { chart } = run({ salaryBeforeTax: 80_000, extraPerYear: 4_000 });
	const first = chart.years[0];

	it('$3,400 goes into super', () => {
		expectCents(first.superContribution, 3_400);
	});

	it('$2,720 goes into the offset', () => {
		expectCents(first.offsetDeposit, 2_720);
		expectCents(chart.takeHomeChange.perYearAtYearEnd, 2_720);
	});

	it('the payslip falls by $224.33 a month, $2,692 a year', () => {
		expectCents(chart.takeHomeChange.perPay, 224.33);
		expectCents(chart.takeHomeChange.perYearByWithholding, 2_692);
	});
});
