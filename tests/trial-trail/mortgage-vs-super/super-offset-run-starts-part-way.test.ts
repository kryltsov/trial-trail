import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';
import { SUPER_OFFSET_CODE, SUPER_OFFSET_RUNS } from '../lib/super-offset-runs.js';

/**
 * A run that starts part-way through a year, as every run on the page does. The offset is worked
 * out on the whole year's contributions: the employer's 12% is paid all year (one job, the whole
 * year), and the extra amount is added only in the months of the run, a twelfth a month.
 *
 * Salary $20,000, $600 tested, from October 2026 (9 months of 2026-27):
 *   Without the extra: 15% of 2,400 is 360.
 *   With it: 600 x 9 / 12 = 450 added; 15% of 2,850 is 427.50, under $500.
 *   Not counted: 427.50 - 360 = $67.50.
 */
describe('Low income super tax offset: a run that starts in October', () => {
	const { flags } = run(SUPER_OFFSET_RUNS.runStartsPartWay);
	const flag = flags.find((f) => f.code === SUPER_OFFSET_CODE);

	it('is flagged from 2026-27 with $67.50', () => {
		expect(flag?.financialYear).toBe(2027);
		expectCents(flag!.amount!, 67.5);
	});
});
