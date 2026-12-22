import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { cushionOf, EXAMPLE_SALARY, expectWorked, workOut } from '../lib/cushion.js';

/**
 * The cushion covers the loan before super could be used: the second example (aged 50, $60,000 owing)
 * with $20,000. The goal month is September 2029 and 60 is October 2036, but the loan goes on falling, and
 * from January 2034 (row 87) the $20,000 covers all of it. Offset money can be used at any age, so
 * no payment from super is worked out.
 */
describe('The cushion covers the loan before super can be used', () => {
	const given = { ...FOUR_EXAMPLES[1], cushion: 20_000 };
	const trail = cushionOf(charted(given));

	it('the goal month is September 2029', () => {
		expect(trail.goal).toEqual({ date: { year: 2029, month: 9 }, row: 35 });
	});

	it('the offset covers the loan alone in January 2034', () => {
		expect(trail.superPaysLoan).toEqual({ kind: 'offsetFirst', at: { date: { year: 2034, month: 1 }, row: 87 } });
		expect(trail.months[86].loan.ofTheDay).toBeGreaterThan(20_000);
		expect(trail.months[87].loan.ofTheDay).toBeLessThanOrEqual(20_000);
	});

	it('agrees with the separate arithmetic', () => {
		const worked = workOut(given, EXAMPLE_SALARY, 20_000);
		expect(worked.offsetCovers).toBe(87);
		expectWorked(trail, worked);
	});
});
