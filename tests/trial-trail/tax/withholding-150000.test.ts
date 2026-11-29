import { describe, it, expect } from 'vitest';
import { withheld } from '$lib/trial-trail/tax/withholding.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';

/**
 * $150,000 a year, 2026-27. The register's withholding table, "Take-home pay and withholding".
 *
 * Monthly: $12,500 x 3 / 13 = $2,884.62, cents dropped and 99 cents added: $2,884.99.
 *   0.39 x 2,884.99 - 363.4627 = 761.68, so $762 a week.
 *   762 x 13 / 3 = $3,302 a month. 3,302 x 12 = $39,624 a year.
 * Fortnightly: $5,769.23 / 2 = $2,884.62, so $2,884.99 and $762 a week again.
 *   762 x 2 = $1,524 a fortnight. 1,524 x 26 = $39,624 a year.
 */
describe('Withholding at $150,000 a year', () => {
	const salary = 150_000;

	it('monthly pay has $3,302 withheld, $39,624 over the year', () => {
		const each = withheld(salary / 12, 'monthly', RULES_2026_27);
		expect(each).toBe(3302);
		expect(each * 12).toBe(39624);
	});

	it('fortnightly pay has $1,524 withheld, $39,624 over the year', () => {
		const each = withheld(salary / 26, 'fortnightly', RULES_2026_27);
		expect(each).toBe(1524);
		expect(each * 26).toBe(39624);
	});
});
