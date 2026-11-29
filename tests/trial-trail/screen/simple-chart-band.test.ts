import { describe, it, expect } from 'vitest';
import { ageAt } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';

const SECOND_EXAMPLE = FOUR_EXAMPLES[1];
import { drawn } from '../lib/simple-chart.js';

/**
 * The shaded band from 60 to 65 (the owner, 2026-11-17), cut at the chart's end (step 3). The ages
 * are the rules' (preservation age, the age super can be taken in any amount).
 *   First example: starts at 45, chart 300 months to 70. 60 is index 180, 65 index 240.
 *   Second example: starts at 50, chart 144 months to 62. 60 is index 120; 65 would be 180,
 *   past the end, so the band stops at 144, at 62.
 */
describe('The band from 60 to 65', () => {
	it('the first example: 180 to 240, 60 to 65', () => {
		const { model } = drawn(WORKED_EXAMPLE);
		expect(model.band).toEqual({ from: 180, to: 240 });
		expect(ageAt(model.startAgeMonths, 180)).toEqual({ years: 60, months: 0 });
		expect(ageAt(model.startAgeMonths, 240)).toEqual({ years: 65, months: 0 });
	});

	it("the second example: 120 to 144, 60 to 62, the chart's end", () => {
		const { model } = drawn(SECOND_EXAMPLE);
		expect(model.months).toBe(144);
		expect(model.band).toEqual({ from: 120, to: 144 });
		expect(ageAt(model.startAgeMonths, 120)).toEqual({ years: 60, months: 0 });
		expect(ageAt(model.startAgeMonths, 144)).toEqual({ years: 62, months: 0 });
	});
});
