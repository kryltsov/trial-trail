import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';
import { SUPER_OFFSET_CODE, SUPER_OFFSET_RUNS } from '../lib/super-offset-runs.js';

/**
 * The limits are not indexed, so a growing salary can pass them. The flag carries the first year
 * only, and is raised once.
 *
 * Salary $42,000 growing 3.7% a year, $2,000 tested (growing with it), July 2026 to June 2029:
 *   2026-27: $42,000 is above $37,000. Nothing.
 *   2027-28: salary 42,000 x 1.037 = 43,554.00, not above $45,000.
 *            Employer 0.12 x 43,554 = 5,226.48; 15% is 783.972.
 *            Extra 2,074; 15% of 7,300.48 is 1,095.072, held to $810.
 *            Not counted: 810 - 783.972 = 26.028, $26.03.
 *   2028-29: salary 43,554 x 1.037 = 45,165.50, above $45,000. Nothing.
 */
describe('Low income super tax offset: a salary that grows past the limit', () => {
	const { flags } = run(SUPER_OFFSET_RUNS.salaryGrowsPastLimit);
	const flagged = flags.filter((f) => f.code === SUPER_OFFSET_CODE);

	it('is flagged once, from 2027-28, with $26.03', () => {
		expect(flagged).toHaveLength(1);
		expect(flagged[0].financialYear).toBe(2028);
		expectCents(flagged[0].amount!, 26.03);
	});
});
