import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';
import { SUPER_OFFSET_CODE, SUPER_OFFSET_RUNS } from '../lib/super-offset-runs.js';

/**
 * The extra amount takes the offset to its $500 limit, so only part of its 15% is not counted.
 *
 * Salary $20,000, $2,000 tested, all of 2026-27:
 *   Without the extra: 15% of 2,400 is 360.
 *   With it: 15% of 4,400 is 660, held to $500.
 *   Not counted: 500 - 360 = $140.00, not the $300 that is 15% of $2,000.
 */
describe('Low income super tax offset: the extra amount reaches the yearly limit', () => {
	const { flags } = run(SUPER_OFFSET_RUNS.reachesItsLimit);
	const flag = flags.find((f) => f.code === SUPER_OFFSET_CODE);

	it('is flagged from 2026-27 with $140.00', () => {
		expect(flag?.financialYear).toBe(2027);
		expectCents(flag!.amount!, 140);
	});
});
