import { describe, it, expect } from 'vitest';
import { withheld } from '$lib/trial-trail/tax/withholding.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';

/**
 * $50,000 a year, 2026-27. The register's withholding table, "Take-home pay and withholding".
 *
 * Monthly: $4,166.67 x 3 / 13 = $961.54, cents dropped and 99 cents added: $961.99.
 *   0.3227 x 961.99 - 185.1935 = 125.24, so $125 a week.
 *   125 x 13 / 3 = 541.67, so $542 a month. 542 x 12 = $6,504 a year.
 * Fortnightly: $1,923.08 / 2 = $961.54, so $961.99 and $125 a week again.
 *   125 x 2 = $250 a fortnight. 250 x 26 = $6,500 a year.
 */
describe('Withholding at $50,000 a year', () => {
	const salary = 50_000;

	it('monthly pay has $542 withheld, $6,504 over the year', () => {
		const each = withheld(salary / 12, 'monthly', RULES_2026_27);
		expect(each).toBe(542);
		expect(each * 12).toBe(6504);
	});

	it('fortnightly pay has $250 withheld, $6,500 over the year', () => {
		const each = withheld(salary / 26, 'fortnightly', RULES_2026_27);
		expect(each).toBe(250);
		expect(each * 26).toBe(6500);
	});
});
