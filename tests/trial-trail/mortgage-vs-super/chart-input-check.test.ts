import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import type { AsEntered, MortgageVsSuperInputs, Problem } from '$lib/trial-trail/mortgage-vs-super/types.js';

/**
 * The chart run's input check. Since step 4 of the simple version there is no target age: the one
 * field that may be left blank, besides the visitor's own salary, is the retirement age, and then
 * today's dollars switch at 67 (`retirement-age-out-of-range.test.ts` has the age's own limits).
 *
 * A visitor 60 or over in the start month is refused, as before, so the instrument's paragraph
 * (b)(ii)(B), for a person already 67 or over, never arises.
 */
function chartProblems(given: AsEntered<MortgageVsSuperInputs>): Problem[] {
	const outcome = runChart(given);
	if (outcome.ok) throw new Error('The run was expected to be refused');
	return outcome.problems;
}

describe("The chart run's input check", () => {
	it('a blank retirement age is allowed, left out or null', () => {
		expect(runChart(WORKED_EXAMPLE).ok).toBe(true);
		expect(runChart({ ...WORKED_EXAMPLE, retirementAge: null }).ok).toBe(true);
	});

	it('a visitor 60 in the start month is refused, so no visitor is 67 or over', () => {
		// The first example starts in October 2026: born October 1966 is 60 that month.
		expect(chartProblems({ ...WORKED_EXAMPLE, birthMonth: { year: 1966, month: 10 } })).toEqual([
			{ code: 'INPUT_OUT_OF_RANGE', field: 'birthMonth' }
		]);
	});

	it('any other blank field still stops the run, with the same code', () => {
		expect(chartProblems({ ...WORKED_EXAMPLE, superReturn: null })).toEqual([{ code: 'INPUT_MISSING', field: 'superReturn' }]);
		expect(chartProblems({ ...WORKED_EXAMPLE, priceGrowth: null })).toEqual([{ code: 'INPUT_MISSING', field: 'priceGrowth' }]);
	});
});
