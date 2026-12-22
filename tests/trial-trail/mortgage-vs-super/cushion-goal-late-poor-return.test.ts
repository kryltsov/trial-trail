import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { cushionOf, EXAMPLE_SALARY, expectWorked, workOut } from '../lib/cushion.js';
import { expectCents } from '../lib/expect.js';

/**
 * A very poor super return still has a goal month when the cushion is larger than a repayment: the
 * first example at -50% a year with $20,000. Super shrinks to a few hundred dollars, but the cushion
 * stays while the loan falls, and covers what little is owed near the end.
 *
 *   October 2049   $22,166.80 owed   20,000.00 + 325.17 = $20,325.17
 *   November 2049  $19,135.90 owed   20,000.00 + 306.92 = $20,306.92   the goal month
 *
 * The $20,000 covers November's figure without the super, so the loan could be paid off from the
 * offset that month and no payment from super is worked out.
 */
describe('A very poor super return: the cushion reaches the goal late', () => {
	const given = { ...FOUR_EXAMPLES[0], superReturn: -0.5, cushion: 20_000 };
	const trail = cushionOf(charted(given));
	const november = { date: { year: 2049, month: 11 }, row: 277 };

	it('November 2049', () => {
		expect(trail.goal).toEqual(november);
		expectCents(trail.months[276].loan.ofTheDay, 22_166.8);
		expectCents(trail.months[276].tested.ofTheDay, 325.17);
		expectCents(trail.months[277].loan.ofTheDay, 19_135.9);
		expectCents(trail.months[277].tested.ofTheDay, 306.92);
	});

	it('the offset covers it alone', () => {
		expect(trail.superPaysLoan).toEqual({ kind: 'offsetFirst', at: november });
	});

	it('every month agrees with the separate arithmetic', () => {
		expectWorked(trail, workOut(given, EXAMPLE_SALARY, 20_000));
	});
});
