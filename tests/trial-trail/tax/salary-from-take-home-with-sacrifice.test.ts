import { describe, it, expect } from 'vitest';
import { salaryFromTakeHome } from '$lib/trial-trail/tax/salary-from-take-home.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { expectCents } from '../lib/expect.js';

/**
 * Take-home pay of $5,094.33 a month, with $4,000 a year of salary sacrifice already in place.
 *
 * Salary sacrifice lowers the pay the ATO's formula is applied to. One pay gives $5,094.33:
 *   $6,333.33, with $1,239 withheld (the $80,000 withholding test's last case).
 * A year: 6,333.33 x 12 = $75,999.96 of pay, plus the $4,000 sacrificed = $79,999.96 of salary.
 */
describe('Salary worked back from $5,094.33 a month with $4,000 a year already sacrificed', () => {
	const found = salaryFromTakeHome({ takeHome: 5094.33, frequency: 'monthly', existingSacrificePerYear: 4_000 }, RULES_2026_27);

	it('one salary matches: $79,999.96', () => {
		expect(found).not.toBeNull();
		expect(found!.matches).toHaveLength(1);
		expectCents(found!.lowest, 79_999.96, 'lowest');
		expectCents(found!.highest, 79_999.96, 'highest');
	});
});
