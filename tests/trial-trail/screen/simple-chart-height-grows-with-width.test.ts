import { describe, it, expect } from 'vitest';
import { layoutSimpleChart, SIMPLE_CHART_TALLEST, simpleChart, simpleChartHeight } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { PAPER_WIDTH } from '$lib/trial-trail/mortgage-vs-super/screen/paper.js';
import { example, ran } from '../lib/screen.js';

/**
 * The chart grows taller as it widens (step 8b of the simple version, the owner, 2026-11-22). Up to
 * 46rem (736 px) it keeps the old time charts' heights, 240 below 480 px and 280 from there, so the
 * four examples, the walk (both capped at 46rem) and paper (640 px) are as they were. Wider, as the
 * results chart is on a wide screen, it grows with its width (0.38 of it) up to 420 px, short
 * enough that the chart and its point lines fit a window 900 px tall
 * (`wide-results-in-the-offline-file.test.ts` measures that).
 */
const inputs = example();
const model = simpleChart(ran(inputs).chart, inputs);

describe('The chart grows taller as it widens', () => {
	it.each([
		[358, 240],
		[479, 240],
		[480, 280],
		[PAPER_WIDTH, 280],
		[736, 280]
	])('at %i pixels it is %i tall, as before', (width, height) => {
		expect(simpleChartHeight(width)).toBe(height);
		expect(layoutSimpleChart(model, width).height).toBe(height);
	});

	it('wider than 736 it grows with its width', () => {
		expect(simpleChartHeight(800)).toBe(304);
		expect(simpleChartHeight(1000)).toBe(380);
		expect(simpleChartHeight(1000)).toBeGreaterThan(simpleChartHeight(800));
	});

	it('it is never taller than 420, at 1,100 pixels or wider', () => {
		expect(SIMPLE_CHART_TALLEST).toBe(420);
		expect(simpleChartHeight(1100)).toBe(418);
		for (const width of [1105, 1200, 2400]) expect(layoutSimpleChart(model, width).height).toBe(SIMPLE_CHART_TALLEST);
	});
});
