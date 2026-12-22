import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { cushionOf, EXAMPLE_SALARY, expectWorked, workOut } from '../lib/cushion.js';

/**
 * No goal month: the first example with a super return of -50% a year and a cushion of $500.
 *
 * A very poor return is not enough by itself. The cushion stays in the offset while the loan falls
 * to nil, so a cushion larger than about one repayment ($3,040.65 here) comes to cover what little is
 * owed near the end, whatever super does (`cushion-goal-late-poor-return`). Only a cushion smaller
 * than that can be stepped over, by a last repayment that takes the loan from more than the cushion
 * to nil: here $1,621.34 is owed after August 2051, against $500.00 and $91.25 of super, and
 * September's repayment pays all of it.
 */
describe('No goal month', () => {
	const given = { ...FOUR_EXAMPLES[0], superReturn: -0.5, cushion: 500 };
	const trail = cushionOf(charted(given));

	it('the cushion fills in the first month, and the goal month never comes', () => {
		expect(trail.cushionFull).toEqual({ date: { year: 2026, month: 10 }, row: 0 });
		expect(trail.goal).toBeNull();
		expect(trail.superPaysLoan).toEqual({ kind: 'noGoal' });
	});

	it('the last repayment steps over the cushion', () => {
		expect(trail.months[298].loan.ofTheDay).toBeCloseTo(1_621.34, 2);
		expect(trail.months[298].tested.ofTheDay).toBeCloseTo(91.25, 2);
		expect(trail.months[299].loan.ofTheDay).toBe(0);
	});

	it('every month agrees with the separate arithmetic', () => {
		expectWorked(trail, workOut(given, EXAMPLE_SALARY, 500));
	});
});
