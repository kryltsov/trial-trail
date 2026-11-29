import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';
import { SUPER_OFFSET_CODE, SUPER_OFFSET_RUNS } from '../lib/super-offset-runs.js';

/**
 * The salary sacrifice already in place is in both trails too. Here it and the employer's 12%
 * together use the whole offset, so the extra amount adds nothing to it.
 *
 * Salary $20,000, $1,000 already sacrificed, $600 tested, all of 2026-27:
 *   Without the extra: 2,400 + 1,000 = 3,400; 15% is 510, held to $500.
 *   With it: 15% of 4,000 = 600, held to $500.
 *   Not counted: nil.
 * Without the existing sacrifice the same run is flagged with $90 (`super-offset-room-left`).
 *
 * Since step 4 of the simple version the run goes on to C, and the flags look at every year up to B
 * (here every year). From 2027-28 the most the offset pays is $810:
 *   Without the extra: 15% of 3,400 = 510. With it: 15% of 4,000 = 600, under $810.
 *   Not counted: 600 - 510 = $90.00. So it is flagged from 2027-28; before step 4 the run ended in
 *   June 2027, at 60, and it was not flagged at all.
 */
describe('Low income super tax offset: used up with the salary sacrifice already in place', () => {
	it('is not flagged for 2026-27; it is flagged from 2027-28, with $90.00', () => {
		const { flags } = run(SUPER_OFFSET_RUNS.usedByExistingSacrifice);
		const flag = flags.find((f) => f.code === SUPER_OFFSET_CODE);
		expect(flag?.financialYear).toBe(2028);
		expectCents(flag!.amount!, 90);
	});
});
