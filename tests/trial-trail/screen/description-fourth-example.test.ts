import { describe, it, expect } from 'vitest';
import { exampleCharts } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';

/**
 * The words under the fourth example's chart (step 4, NEW): $5,000 a year. From the design's table:
 * A November 2044 at 63 and 2 months, the super trail owing $107,562; B October 2046 at 65 and 1
 * month, the offset trail owing $43,949; C September 2051 at 70. A is after 60, so its line has no
 * sentence about 60.
 */
describe('The fourth example: its words', () => {
	const { description } = exampleCharts()[3];

	it('the scenario, and what it shows', () => {
		expect(description.scenario).toContain('You look at putting an extra $5,000 a year before tax toward owning your home');
		expect(description.shows).toBe('With a small extra amount, point ● A comes after 60, inside the shaded years, and point ● B just after 65.');
	});

	it('A has no sentence about 60; then B, At B and C', () => {
		expect(description.lines).toEqual([
			{ id: 'A', text: 'Point ● A, November 2044, at 63 and 2 months: the super from the extra amount, $107,677, reaches what the super trail still owes, $107,562.' },
			{
				id: 'B',
				text: 'Point ● B, October 2046, at 65 and 1 month: the money in the offset, $44,348, reaches what the offset trail still owes, $43,949. Money in the offset can be used on the loan at any time.'
			},
			{ id: 'atB', text: 'At point ● B: the offset trail has $44,348 in the offset and owes $43,949. The super trail has $123,697 in super from the extra amount and owes $75,805.' },
			{ id: 'C', text: 'Point ● C, September 2051, at 70: the loan is paid off by its normal repayments alone.' }
		]);
	});
});
