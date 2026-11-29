import { describe, it } from 'vitest';
import { incomeTax, lowIncomeTaxOffset, medicareLevy, yearEndTax } from '$lib/trial-trail/tax/income-tax.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { expectCents } from '../lib/expect.js';

/**
 * Tax worked out at year end, 2026-27: tax on taxable income, less the low income tax offset, plus
 * the 2% Medicare levy. The register's table, "The size of the difference, 2026-27".
 *
 * $50,000:  0.15 x 26,800 + 0.30 x 5,000 = $5,520. Offset 325 - 0.015 x 5,000 = $250. Levy $1,000.
 *           5,520 - 250 + 1,000 = $6,270.
 * $80,000:  4,020 + 0.30 x 35,000 = $14,520. Offset nil (over $66,667). Levy $1,600. $16,120.
 * $150,000: 31,020 + 0.37 x 15,000 = $36,570. Offset nil. Levy $3,000. $39,570.
 */
const TABLE: [salary: number, tax: number, offset: number, levy: number, yearEnd: number][] = [
	[50_000, 5_520, 250, 1_000, 6_270],
	[80_000, 14_520, 0, 1_600, 16_120],
	[150_000, 36_570, 0, 3_000, 39_570]
];

describe('Year-end tax, 2026-27', () => {
	it.each(TABLE)('at $%i: tax $%i, offset $%i, levy $%i, year end $%i', (salary, tax, offset, levy, yearEnd) => {
		expectCents(incomeTax(salary, 2027, RULES_2026_27), tax, 'tax on income');
		expectCents(lowIncomeTaxOffset(salary, RULES_2026_27), offset, 'low income tax offset');
		expectCents(medicareLevy(salary, RULES_2026_27), levy, 'Medicare levy');
		expectCents(yearEndTax(salary, 2027, RULES_2026_27), yearEnd, 'year-end tax');
	});

	it('the low income tax offset is $700 up to $37,500, $325 at $45,000 and nil from $66,667', () => {
		expectCents(lowIncomeTaxOffset(30_000, RULES_2026_27), 700);
		expectCents(lowIncomeTaxOffset(37_500, RULES_2026_27), 700);
		// 700 - 0.05 x 2,500 = 575
		expectCents(lowIncomeTaxOffset(40_000, RULES_2026_27), 575);
		expectCents(lowIncomeTaxOffset(45_000, RULES_2026_27), 325);
		// 325 - 0.015 x 15,000 = 100
		expectCents(lowIncomeTaxOffset(60_000, RULES_2026_27), 100);
		expectCents(lowIncomeTaxOffset(66_667, RULES_2026_27), 0);
	});
});
