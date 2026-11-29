import { describe, it, expect } from 'vitest';
import { minimumRepayment } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { run, tr09 } from '../lib/inputs.js';
import { expectCents, expectDollars } from '../lib/expect.js';

/**
 * TR-09's worked loan: $300,000 at 6.2% a year with 15 years left, from 3 March 2028 (age 58).
 *
 * Monthly rate 0.062 / 12 = 0.0051667. Repayment over 180 months:
 *   300,000 x 0.0051667 / (1 - 1.0051667^-180) = $2,564.10
 * Owing after 24 months (age 60):
 *   300,000 x 1.0051667^24 - 2,564.10 x (1.0051667^24 - 1) / 0.0051667
 *   = 339,496 - 65,337 = $274,159
 * TR-09 publishes both: "$2,564.10" and "$274,159 at 60".
 */
describe('TR-09: the worked loan', () => {
	it('the repayment is $2,564.10 a month', () => {
		expectCents(minimumRepayment(300_000, 15, 0.062), 2_564.1);
	});

	const { chart } = run(tr09());

	it('a run reports the same repayment', () => {
		expectCents(chart.repayment, 2_564.1);
	});

	it('$274,159 is owing at 60, after 24 months, in the trail with no offset', () => {
		// Month 24 is February 2030; the borrower is 60 from March 2030, the next month.
		expect(chart.months[23].date).toEqual({ year: 2030, month: 2 });
		expectDollars(chart.months[23].superTrail.loan.ofTheDay, 274_159);
	});
});
