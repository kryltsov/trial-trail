import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';
import { SUPER_OFFSET_CODE, SUPER_OFFSET_RUNS } from '../lib/super-offset-runs.js';

/**
 * The low income super tax offset is flagged, not counted (the owner, 2026-10-13). An income inside
 * the limit, with room under the $500 for the whole 15% of the extra amount.
 *
 * Salary $20,000, $600 tested, July 2026 to June 2027 (all of 2026-27):
 *   $20,000 is not above $37,000.
 *   Without the extra: employer 0.12 x 20,000 = 2,400; 15% is 360.
 *   With it: 2,400 + 600 = 3,000; 15% is 450, under $500.
 *   Not counted: 450 - 360 = $90.00, which is 15% of the $600.
 */
describe('Low income super tax offset: inside the limit, with room left', () => {
	const { flags } = run(SUPER_OFFSET_RUNS.roomLeft);
	const flag = flags.find((f) => f.code === SUPER_OFFSET_CODE);

	it('is flagged from 2026-27', () => {
		expect(flag?.financialYear).toBe(2027);
	});

	it('carries the $90.00 that year that the calculator does not count', () => {
		expectCents(flag!.amount!, 90);
	});
});
