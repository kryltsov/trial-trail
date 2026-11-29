import { describe, it, expect } from 'vitest';
import { checkInputs } from '$lib/trial-trail/mortgage-vs-super/check-inputs.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { planRun } from '$lib/trial-trail/mortgage-vs-super/trails.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';

/**
 * `planRun` takes the number of months as a parameter (the simple version's chart run). Since step
 * 4 there is no target age to take a length from: the chart run gives its own, to C. A longer run
 * lays out the same first months: the first example over 180 months (October 2026 to September
 * 2041) and over 300 (to September 2051) agree month for month for the first 180.
 */
describe('planRun takes the number of months', () => {
	const checked = checkInputs(WORKED_EXAMPLE, RULES_2026_27);
	if (!checked.ok) throw new Error('The example was refused');
	const inputs = checked.inputs;

	it('given 180, it lays out 180 months', () => {
		const plan = planRun(inputs, RULES_2026_27, 180);
		expect(plan.months).toBe(180);
		expect(plan.monthly).toHaveLength(180);
		expect(plan.monthly[179].date).toEqual({ year: 2041, month: 9 });
	});

	it('given 300, it lays out 300 months, the first 180 as before', () => {
		const plan = planRun(inputs, RULES_2026_27, 300);
		expect(plan.months).toBe(300);
		expect(plan.monthly).toHaveLength(300);
		expect(plan.monthly[299].date).toEqual({ year: 2051, month: 9 });
		expect(plan.monthly.slice(0, 180)).toEqual(planRun(inputs, RULES_2026_27, 180).monthly);
	});
});
