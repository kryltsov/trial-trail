import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';
import { SUPER_OFFSET_CODE, SUPER_OFFSET_RUNS } from '../lib/super-offset-runs.js';

/**
 * Inside the income limit, but in 2026-27 the employer's 12% alone earns the whole offset, so the
 * extra amount adds nothing to it that year.
 *
 * Salary $30,000, $2,000 tested, all of 2026-27:
 *   $30,000 is not above $37,000.
 *   Without the extra: 15% of 0.12 x 30,000 = 15% of 3,600 = 540, held to $500.
 *   With it: 15% of 5,600 = 840, held to $500.
 *   Not counted: 500 - 500 = nil.
 * In 2026-27 that holds for every salary from $27,778 (500 / 0.15 / 0.12) to $37,000.
 *
 * Since step 4 of the simple version the run goes on to C, the loan's own end, and the flags look at
 * every year up to B (here the loan is paid off before the offset reaches it, so every year). From
 * 2027-28 the most the offset pays is $810, for an income of $45,000 or less:
 *   Without the extra: 15% of 3,600 = 540. With it: 15% of 5,600 = 840, held to $810.
 *   Not counted: 810 - 540 = $270.00. So it is flagged from 2027-28; before step 4 the run ended in
 *   June 2027, at 60, and it was not flagged at all.
 */
describe("Low income super tax offset: used up by the employer's contributions", () => {
	it('is not flagged for 2026-27; it is flagged from 2027-28, with $270.00', () => {
		const { flags } = run(SUPER_OFFSET_RUNS.usedByEmployer);
		const flag = flags.find((f) => f.code === SUPER_OFFSET_CODE);
		expect(flag?.financialYear).toBe(2028);
		expectCents(flag!.amount!, 270);
	});
});
