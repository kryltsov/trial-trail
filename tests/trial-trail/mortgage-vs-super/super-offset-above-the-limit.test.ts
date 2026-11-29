import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { SUPER_OFFSET_CODE, SUPER_OFFSET_RUNS } from '../lib/super-offset-runs.js';

/**
 * Above the income limit in every year of the run.
 *
 * Salary $50,000, $2,000 tested, July 2026 to June 2028, no wage growth:
 *   2026-27: $50,000 is above $37,000. 2027-28: above $45,000. Nothing is paid either year.
 */
describe('Low income super tax offset: above the limit', () => {
	it('is not flagged', () => {
		const { flags } = run(SUPER_OFFSET_RUNS.aboveTheLimit);
		expect(flags.map((f) => f.code)).not.toContain(SUPER_OFFSET_CODE);
	});
});
