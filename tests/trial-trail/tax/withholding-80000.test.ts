import { describe, it, expect } from 'vitest';
import { withheld } from '$lib/trial-trail/tax/withholding.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';

/**
 * $80,000 a year, 2026-27. The register's withholding table, "Take-home pay and withholding".
 *
 * Monthly: $6,666.67 x 3 / 13 = $1,538.46, cents dropped and 99 cents added: $1,538.99.
 *   0.32 x 1,538.99 - 181.7319 = 310.74, so $311 a week.
 *   311 x 13 / 3 = 1,347.67, so $1,348 a month. 1,348 x 12 = $16,176 a year.
 * Fortnightly: $3,076.92 / 2 = $1,538.46, so $1,538.99 and $311 a week again.
 *   311 x 2 = $622 a fortnight. 622 x 26 = $16,172 a year.
 */
describe('Withholding at $80,000 a year', () => {
	const salary = 80_000;

	it('monthly pay has $1,348 withheld, $16,176 over the year', () => {
		const each = withheld(salary / 12, 'monthly', RULES_2026_27);
		expect(each).toBe(1348);
		expect(each * 12).toBe(16176);
	});

	it('fortnightly pay has $622 withheld, $16,172 over the year', () => {
		const each = withheld(salary / 26, 'fortnightly', RULES_2026_27);
		expect(each).toBe(622);
		expect(each * 26).toBe(16172);
	});

	it('monthly pay ending in 33 cents has one cent added first: $6,333.33 has $1,239 withheld', () => {
		// $76,000 a year. 6,333.34 x 3 / 13 = 1,461.54, so $1,461.99.
		// 0.32 x 1,461.99 - 181.7319 = 286.10, so $286 a week. 286 x 13 / 3 = 1,239.33, so $1,239.
		expect(withheld(76_000 / 12, 'monthly', RULES_2026_27)).toBe(1239);
	});
});
