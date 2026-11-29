import { describe, it } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';
import { expectCents } from '../lib/expect.js';

/**
 * Each month of the chart run carries the loan interest charged in both trails (step 4: step 5 of
 * "How this calculator works" quotes it). Worked out by hand for the worked example, 5.4% a year,
 * 0.45% a month, repayment $3,040.65:
 *   October 2026: 500,000 x 0.0045 = $2,250 in both trails; $499,209.35 owed after the repayment.
 *   November 2026, the super trail: 499,209.35 x 0.0045 = $2,246.44.
 *   The offset trail: on $566.67 less, (499,209.35 - 566.67) x 0.0045 = $2,243.89.
 */
describe('The chart run carries each month\'s interest', () => {
	const chart = charted(WORKED_EXAMPLE);

	it('October 2026: $2,250 in both trails, $499,209.35 owed', () => {
		expectCents(chart.months[0].superTrail.interest, 2_250);
		expectCents(chart.months[0].offsetTrail.interest, 2_250);
		expectCents(chart.months[0].superTrail.loan.ofTheDay, 499_209.35);
	});

	it('November 2026: $2,246.44 in the super trail, $2,243.89 in the offset trail', () => {
		expectCents(chart.months[1].superTrail.interest, 2_246.44);
		expectCents(chart.months[1].offsetTrail.interest, 2_243.89);
	});
});
