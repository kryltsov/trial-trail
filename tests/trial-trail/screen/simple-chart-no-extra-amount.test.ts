import { describe, it, expect } from 'vitest';
import { simpleChartWords } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { drawn } from '../lib/simple-chart.js';

/**
 * The simple chart with no extra amount (step 3): the first example at $0 a year. Nothing goes into
 * super or the offset from the extra amount, so there are no solid lines and no B (the design's
 * edge cases). The run still returns a goal month, C's, as the engine finds it; the chart draws
 * none. What is left is the super trail's loan, ending at C, September 2051, index 300.
 */
describe('The simple chart with no extra amount', () => {
	const { run, model } = drawn({ ...WORKED_EXAMPLE, extraPerYear: 0 });

	it('the run has a goal month, the loan paid off by its own repayments', () => {
		expect(run.goal).toEqual({ date: { year: 2051, month: 9 }, row: 299, offsetCoversLoan: false });
	});

	it("one line: the super trail's loan, in dashes, the whole run", () => {
		expect(model.series.map((series) => [series.id, series.pattern, series.values.length])).toEqual([['superLoan', 'dashes', 301]]);
	});

	it('one mark: C, at index 300', () => {
		expect(model.markers.map((marker) => [marker.letter, marker.index])).toEqual([['C', 300]]);
	});

	it("the key has only the super trail's loan line, in dashes and the super trail's colour (step 3c)", () => {
		expect(simpleChartWords(model, null).key).toEqual([{ id: 'superLoan', trail: 'super', pattern: 'dashes', label: TEXT.charts.simple.key.superLoan }]);
	});
});
