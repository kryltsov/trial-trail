import { describe, it, expect } from 'vitest';
import { DOT_RADIUS, layoutSimpleChart } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { PAPER_WIDTH } from '$lib/trial-trail/mortgage-vs-super/screen/paper.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { drawn } from '../lib/simple-chart.js';

/**
 * Marks that do not overlap are drawn as before (step 3c): the first example's A (index 179), B
 * (204) and C (300) are far apart at every width, so all three are filled dots, with no ring. At
 * 358 wide A and B are about 37 pixels apart and B and C about 94.
 */
describe('The marks do not overlap: the first example', () => {
	const { model } = drawn(WORKED_EXAMPLE);

	it.each([358, 390, PAPER_WIDTH, 1200])('at %i wide: three filled dots, no ring', (width) => {
		const marks = layoutSimpleChart(model, width).letters;
		expect(marks.map((mark) => [mark.letter, mark.ring, mark.r])).toEqual([
			['A', 0, DOT_RADIUS],
			['B', 0, DOT_RADIUS],
			['C', 0, DOT_RADIUS]
		]);
	});
});
