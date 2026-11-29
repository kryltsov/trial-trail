import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { drawn, lineOf } from '../lib/simple-chart.js';

/**
 * The simple version's chart draws the chart run's own figures (step 3): the first example
 * ($10,000 a year), no target age entered. Index 0 is the start; index n is the end of the run's
 * nth month, row n - 1. The start is $0 for the two solid lines and the loan as entered, $500,000,
 * for both loans.
 *
 * B is row 203, index 204: the two solid lines and the offset trail's loan stop there, 205 points.
 * The super trail's loan runs the whole run, 300 months: 301 points.
 */
describe("The simple chart's figures are the chart run's own, the first example", () => {
	const { run, model } = drawn(WORKED_EXAMPLE);

	it('the chart is the run: 300 months, starting at 45', () => {
		expect(model.months).toBe(300);
		expect(model.startAgeMonths).toBe(45 * 12);
	});

	it('four lines, in the order super, super trail owes (dashes), offset, offset trail owes (dots)', () => {
		expect(model.series.map((series) => [series.id, series.trail, series.pattern])).toEqual([
			['superTested', 'super', 'solid'],
			['superLoan', 'super', 'dashes'],
			['offset', 'offset', 'solid'],
			['offsetLoan', 'offset', 'dots']
		]);
	});

	it('the starts: $0, $500,000, $0, $500,000', () => {
		expect(model.series.map((series) => series.values[0])).toEqual([0, 500_000, 0, 500_000]);
	});

	it('the two solid lines and the offset trail\'s loan stop at B (205 points); the super trail\'s loan runs to the end (301)', () => {
		expect(model.series.map((series) => series.values.length)).toEqual([205, 301, 205, 205]);
	});

	it("every point after the start is the run's own figure for that month, in today's dollars", () => {
		const superTested = lineOf(model, 'superTested');
		const superLoan = lineOf(model, 'superLoan');
		const offset = lineOf(model, 'offset');
		const offsetLoan = lineOf(model, 'offsetLoan');
		run.months.forEach((month, row) => {
			const index = row + 1;
			expect(superLoan[index]).toBe(month.superTrail.loan.today);
			if (index < superTested.length) {
				expect(superTested[index]).toBe(month.superTrail.tested.today);
				expect(offset[index]).toBe(month.offsetTrail.offset.today);
				expect(offsetLoan[index]).toBe(month.offsetTrail.loan.today);
			}
		});
	});
});
