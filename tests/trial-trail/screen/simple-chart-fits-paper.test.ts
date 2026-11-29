import { describe, it, expect } from 'vitest';
import { layoutSimpleChart, simpleChart } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { exampleCharts } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { PAPER_WIDTH } from '$lib/trial-trail/mortgage-vs-super/screen/paper.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';

/**
 * The simple chart fits a printed sheet and a phone (step 3). While the browser prints, a chart is
 * drawn `PAPER_WIDTH` (640) pixels wide, inside an A4 or US Letter sheet less half an inch each side
 * (`charts-fit-paper.test.ts`). On a phone of 390 pixels the chart's box is about 358 wide.
 *
 * Inside means: the plot box is inside the width and wider than 400 pixels on paper; every letter
 * (12px bold, about 8 pixels wide and 9 tall above its baseline) is inside the chart.
 */
const LETTER_HALF = 4;
const LETTER_TALL = 9;

const charts = [
	...exampleCharts().map((chart, n) => [`example ${n + 1}`, chart.model] as const),
	['your own figures, target age 60', simpleChart(charted(WORKED_EXAMPLE), WORKED_EXAMPLE)] as const
];

describe('The simple chart fits the paper and a phone', () => {
	describe.each(charts)('%s', (_name, model) => {
		it.each([PAPER_WIDTH, 358])('at %i pixels everything is inside the chart', (width) => {
			const layout = layoutSimpleChart(model, width);
			expect(layout.width).toBe(width);
			expect(layout.plot.left).toBeGreaterThan(0);
			expect(layout.plot.right).toBeLessThanOrEqual(width);
			if (width === PAPER_WIDTH) expect(layout.plot.right - layout.plot.left).toBeGreaterThan(400);
			expect(layout.letters).toHaveLength(model.markers.length);
			for (const letter of layout.letters) {
				expect(letter.x - LETTER_HALF).toBeGreaterThanOrEqual(0);
				expect(letter.x + LETTER_HALF).toBeLessThanOrEqual(width);
				expect(letter.y - LETTER_TALL).toBeGreaterThanOrEqual(0);
				expect(letter.y).toBeLessThan(layout.plot.bottom);
			}
		});
	});

	it('the band sits inside the plot: it is cut at the chart\'s end', () => {
		for (const [, model] of charts) {
			if (!model.band) continue;
			expect(model.band.from).toBeGreaterThanOrEqual(0);
			expect(model.band.to).toBeLessThanOrEqual(model.months);
			expect(model.band.to).toBeGreaterThan(model.band.from);
		}
	});
});
