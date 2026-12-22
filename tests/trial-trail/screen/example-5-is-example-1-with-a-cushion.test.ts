import { describe, it, expect } from 'vitest';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { CUSHION_EXAMPLE, EXAMPLES, FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';

/** The fifth example is the first with an offset cushion of $50,000, and nothing else changed. */
describe('Example 5 is Example 1 with a cushion', () => {
	it('every other figure is the first example\'s', () => {
		const { cushion, ...rest } = CUSHION_EXAMPLE;
		expect(cushion).toBe(50_000);
		expect(rest).toEqual(FOUR_EXAMPLES[0]);
	});

	it('it comes after the four, which are as they were', () => {
		expect(EXAMPLES).toHaveLength(5);
		expect(EXAMPLES.slice(0, 4)).toEqual(FOUR_EXAMPLES);
		expect(EXAMPLES[4]).toBe(CUSHION_EXAMPLE);
		for (const inputs of FOUR_EXAMPLES) expect(inputs).not.toHaveProperty('cushion');
	});

	it('the page and the walk run all five', () => {
		expect(exampleRuns().map((run) => run.inputs)).toEqual(EXAMPLES);
	});
});
