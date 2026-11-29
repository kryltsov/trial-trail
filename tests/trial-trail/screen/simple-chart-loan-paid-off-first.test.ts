import { describe, it, expect } from 'vitest';
import { layoutSimpleChart } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { drawn } from '../lib/simple-chart.js';

/**
 * The simple chart where the loan is paid off by its own repayments before the offset reaches it
 * (step 3): the first example with $100,000 owing and 1 year left, no target age entered. The goal
 * month is September 2027 (row 11, index 12) with nothing owed (`offsetCoversLoan` false). B marks
 * that month (the design), at $0; the solid lines stop there. There is no A. C is the same month.
 * The run ends at C: 12 months.
 */
describe('The simple chart: the loan paid off by its own repayments first', () => {
	const { run, model } = drawn({ ...WORKED_EXAMPLE, loanBalance: 100_000, loanYearsLeft: 1 });

	it('the run: goal month row 11, the loan paid off first', () => {
		expect(run.goal).toEqual({ date: { year: 2027, month: 9 }, row: 11, offsetCoversLoan: false });
	});

	it('B is that month, index 12, at $0; C is the same month; no A', () => {
		expect(model.markers.map((marker) => [marker.letter, marker.index, marker.value])).toEqual([
			['B', 12, 0],
			['C', 12, 0]
		]);
	});

	it("the solid lines and the offset trail's loan stop at B; the super trail's loan at C, the chart's end", () => {
		expect(model.months).toBe(12);
		expect(model.series.map((series) => [series.id, series.values.length])).toEqual([
			['superTested', 13],
			['superLoan', 13],
			['offset', 13],
			['offsetLoan', 13]
		]);
	});

	it.each([358, 736])('at %i pixels, the letters B and C do not sit on each other', (width) => {
		const [b, c] = layoutSimpleChart(model, width).letters;
		expect(b.dotX).toBe(c.dotX);
		expect(Math.abs(b.x - c.x)).toBeGreaterThanOrEqual(12);
	});
});
