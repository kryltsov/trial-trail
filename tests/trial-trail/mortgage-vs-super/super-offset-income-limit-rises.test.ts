import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';
import { SUPER_OFFSET_CODE, SUPER_OFFSET_RUNS } from '../lib/super-offset-runs.js';

/**
 * From 2027-28 the income limit is $45,000 and the yearly limit $810 (Treasury Laws Amendment
 * (Building a Stronger and Fairer Super System) Act 2026, Schedule 4). A salary between $37,000
 * and $45,000 comes inside the limit that year.
 *
 * Salary $40,000, $2,000 tested, July 2026 to June 2028, no wage growth:
 *   2026-27: $40,000 is above $37,000. Nothing.
 *   2027-28: not above $45,000. Without the extra: 15% of 4,800 is 720.
 *            With it: 15% of 6,800 is 1,020, held to $810. Not counted: 810 - 720 = $90.00.
 */
describe('Low income super tax offset: the income limit rises in 2027-28', () => {
	const { flags } = run(SUPER_OFFSET_RUNS.incomeLimitRises);
	const flag = flags.find((f) => f.code === SUPER_OFFSET_CODE);

	it('is flagged from 2027-28 with $90.00', () => {
		expect(flag?.financialYear).toBe(2028);
		expectCents(flag!.amount!, 90);
	});
});
