import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { SUPER_OFFSET_CODE, SUPER_OFFSET_RUNS } from '../lib/super-offset-runs.js';

/**
 * With nothing tested the two trails' contributions are the same, so their offsets are the same.
 *
 * Salary $20,000, $0 tested, all of 2026-27: 15% of 2,400 is 360 in both trails. Not counted: nil.
 */
describe('Low income super tax offset: nothing tested', () => {
	it('is not flagged', () => {
		const { flags } = run(SUPER_OFFSET_RUNS.nothingTested);
		expect(flags.map((f) => f.code)).not.toContain(SUPER_OFFSET_CODE);
	});
});
