import { describe, it, expect } from 'vitest';
import { exampleCharts, exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { cushionPayingOffWords } from '$lib/trial-trail/mortgage-vs-super/screen/paying-off.js';
import { cushionOf, cushionPaidFrom, EXAMPLE_SALARY, expectWorked, expectWorkedPayments, workOut, workOutPayments } from '../lib/cushion.js';

/**
 * The fifth example's months and amounts, as the page draws them, against the engine and against the
 * arithmetic that never calls it (`lib/cushion.ts`), then in the words the page shows.
 */
describe('The figures of Example 5', () => {
	const { inputs, outcome } = exampleRuns()[4];
	const trail = cushionOf(outcome.chart);
	const worked = workOut(inputs, EXAMPLE_SALARY, 50_000);

	it('the months: A August 2041, the cushion full April 2033, D August 2042, B September 2043', () => {
		expect(outcome.chart.superCoversLoan?.date).toEqual({ year: 2041, month: 8 });
		expect(trail.cushionFull?.date).toEqual({ year: 2033, month: 4 });
		expect(trail.goal?.date).toEqual({ year: 2042, month: 8 });
		expect(outcome.chart.goal?.date).toEqual({ year: 2043, month: 9 });
		expect(outcome.chart.goal?.row).toBe(worked.b);
	});

	it('every month of the cushion trail, by the separate arithmetic', () => {
		expectWorked(trail, worked);
	});

	it('the payments from super, by the separate arithmetic and in words', () => {
		expectWorkedPayments(cushionPaidFrom(trail), worked, workOutPayments(worked, inputs));
		const part = cushionPayingOffWords(outcome.chart, inputs)!;
		for (const [n, [month, amount]] of [['September 2042', '$9,331'], ['July 2043', '$9,362'], ['July 2044', '$8,954'], ['July 2045', '$8,354']].entries()) {
			expect(part.payments[n]).toContain(month);
			expect(part.payments[n]).toContain(amount);
		}
		expect(part.payments).toHaveLength(4);
		expect(part.after.some((text) => text.includes('$24,900 from the cushion') && text.includes('August 2045'))).toBe(true);
	});

	it('the chart: the third trail, the diamond, and A, D, B and C in that order', () => {
		const { model, description } = exampleCharts()[4];
		expect(model.markers.map((marker) => marker.letter)).toEqual(['A', 'D', 'B', 'C']);
		expect(model.series.map((series) => series.trail)).toContain('cushion');
		expect(model.cushion).toBeTruthy();
		expect(description.lines.map((line) => line.id)).toEqual(['A', 'B', 'cushionFull', 'D', 'atB', 'C']);
	});

	it('the diamond sits lower than the cushion: its height is in today\'s dollars', () => {
		const full = trail.months[trail.cushionFull!.row].offset;
		expect(full.ofTheDay).toBeCloseTo(50_000, 2);
		expect(full.today).toBeLessThan(full.ofTheDay);
		expect(Math.round(full.today)).toBe(39_363);
	});
});
