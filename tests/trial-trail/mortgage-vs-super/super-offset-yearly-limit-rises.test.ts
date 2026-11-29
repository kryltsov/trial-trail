import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';
import { SUPER_OFFSET_CODE, SUPER_OFFSET_RUNS } from '../lib/super-offset-runs.js';

/**
 * Inside the income limit both years, but in 2026-27 the employer's 12% uses the whole $500. From
 * 2027-28 the yearly limit is $810, and there is room under it.
 *
 * Salary $30,000, $2,000 tested, July 2026 to June 2028, no wage growth:
 *   2026-27: 15% of 3,600 is 540 and 15% of 5,600 is 840, both held to $500. Nothing.
 *   2027-28: 540, then 840 held to $810. Not counted: 810 - 540 = $270.00.
 */
describe('Low income super tax offset: the yearly limit rises in 2027-28', () => {
	const { flags } = run(SUPER_OFFSET_RUNS.yearlyLimitRises);
	const flag = flags.find((f) => f.code === SUPER_OFFSET_CODE);

	it('is flagged from 2027-28 with $270.00', () => {
		expect(flag?.financialYear).toBe(2028);
		expectCents(flag!.amount!, 270);
	});
});
