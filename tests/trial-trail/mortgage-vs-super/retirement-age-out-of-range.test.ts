import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';

/**
 * The retirement age (step 4 of the simple version, the owner, 2026-11-19): optional, and used only
 * to switch today's dollars. One that is entered is the visitor's own, from 60 (the preservation
 * age: the instrument lifts a lower one to it, and the field refuses one instead, so the age shown
 * is the age used) to 100, the same limit the target age had.
 */
const ran = (retirementAge: number | null) => runChart({ ...WORKED_EXAMPLE, retirementAge });

describe('The retirement age: blank, or 60 to 100', () => {
	it('blank runs, and switches at 67', () => {
		const outcome = ran(null);
		expect(outcome.ok && outcome.chart.assumedRetirementAge.age).toBe(67);
	});

	it('60 and 100 run, at that age', () => {
		const sixty = ran(60);
		const hundred = ran(100);
		expect(sixty.ok && sixty.chart.assumedRetirementAge.age).toBe(60);
		expect(hundred.ok && hundred.chart.assumedRetirementAge.age).toBe(100);
	});

	it('59 and 101 are refused, naming the field', () => {
		for (const age of [59, 101]) {
			const outcome = ran(age);
			expect(outcome.ok).toBe(false);
			if (!outcome.ok) expect(outcome.problems).toEqual([{ code: 'INPUT_OUT_OF_RANGE', field: 'retirementAge' }]);
		}
	});
});
