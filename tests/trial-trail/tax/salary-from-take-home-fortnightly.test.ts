import { describe, it, expect } from 'vitest';
import { salaryFromTakeHome } from '$lib/trial-trail/tax/salary-from-take-home.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { expectCents } from '../lib/expect.js';

/**
 * Take-home pay of $2,454.92 a fortnight, no salary sacrifice in place.
 *
 * Fortnightly withholding is twice a whole-dollar weekly amount. Two pays give $2,454.92:
 *   $3,074.92: / 2 = 1,537.46, so $1,537.99. 0.32 x 1,537.99 - 181.7319 = 310.42, $310 a week,
 *              $620 a fortnight. 3,074.92 - 620 = 2,454.92.
 *   $3,076.92: $622 a fortnight (the $80,000 withholding test). 3,076.92 - 622 = 2,454.92.
 * A year of 26 pays: 3,074.92 x 26 = $79,947.92 and 3,076.92 x 26 = $79,999.92.
 */
describe('Salary worked back from $2,454.92 a fortnight', () => {
	const found = salaryFromTakeHome({ takeHome: 2454.92, frequency: 'fortnightly', existingSacrificePerYear: 0 }, RULES_2026_27);

	it('two salaries match: $79,947.92 and $79,999.92', () => {
		expect(found).not.toBeNull();
		expect(found!.matches).toHaveLength(2);
		expectCents(found!.lowest, 79_947.92, 'lowest');
		expectCents(found!.highest, 79_999.92, 'highest');
	});
});
