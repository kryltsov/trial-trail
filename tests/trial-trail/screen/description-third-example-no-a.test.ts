import { describe, it, expect } from 'vitest';
import { exampleCharts } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';

/**
 * The words under the third example's chart (step 4, NEW): $18,000 a year, a super return of 3% and
 * a loan rate of 8%. A, April 2041, comes after B, February 2040 at 58 and 5 months, so the chart
 * has no A and the "No A" line takes its place: by B the super from the extra amount, $194,231, has
 * not reached the $214,353 the super trail still owes. The offset trail owes $123,437 at B (the
 * design's table). C is September 2051, at 70.
 */
describe('The third example: no A', () => {
	const { description } = exampleCharts()[2];

	it('the scenario names the rates as typed, and what it shows', () => {
		expect(description.scenario).toContain('You look at putting an extra $18,000 a year before tax toward owning your home, through one trail or the other. The figures assume a loan rate of 8.0%, a super return of 3.0% a year after fees and tax, and wages growing 3.7% a year.');
		expect(description.shows).toBe('With a low super return and a high loan rate, the super from the extra amount has not reached what the super trail owes by point ● B, so the chart has no point ● A.');
	});

	it('"No A", then B, At B and C', () => {
		expect(description.lines).toEqual([
			{ id: 'noA', text: 'No point ● A: by point ● B, the super from the extra amount, $194,231, has not reached what the super trail still owes, $214,353.' },
			{
				id: 'B',
				text: 'Point ● B, February 2040, at 58 and 5 months: the money in the offset, $126,120, reaches what the offset trail still owes, $123,437. Money in the offset can be used on the loan at any time.'
			},
			{ id: 'atB', text: 'At point ● B: the offset trail has $126,120 in the offset and owes $123,437. The super trail has $194,231 in super from the extra amount and owes $214,353.' },
			{ id: 'C', text: 'Point ● C, September 2051, at 70: the loan is paid off by its normal repayments alone.' }
		]);
	});
});
