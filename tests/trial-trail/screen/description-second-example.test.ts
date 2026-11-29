import { describe, it, expect } from 'vitest';
import { exampleCharts } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';

/**
 * The words under the second example's chart (step 4, NEW): $20,500 a year on $60,000 with 12 years
 * left, aged 50. From the design's table: A May 2029 at 52 and 8 months, the super trail owing
 * $45,202; B December 2029 at 53 and 3 months, the offset trail owing $38,505; C September 2038 at
 * 62 (`chart-second-example.test.ts` holds the rows). A is before 60.
 */
describe('The second example: its words', () => {
	const { description } = exampleCharts()[1];

	it('the scenario, and what it shows', () => {
		expect(description.scenario).toBe(
			'You are 50 in October 2026, and your take-home pay is $6,452.33 a month. You owe $60,000 on your home loan, with 12 years left. You look at putting an extra $20,500 a year before tax toward owning your home, through one trail or the other. The figures assume a loan rate of 5.4%, a super return of 7.5% a year after fees and tax, and wages growing 3.7% a year.'
		);
		expect(description.shows).toBe('With a small loan and a large extra amount, points ● A and ● B come seven months apart, both well before 60. The loan alone ends at 62.');
	});

	it('A, B, At B and C', () => {
		expect(description.lines).toEqual([
			{
				id: 'A',
				text: 'Point ● A, May 2029, at 52 and 8 months: the super from the extra amount, $45,352, reaches what the super trail still owes, $45,202. Before 60, super generally cannot be used on the loan.'
			},
			{
				id: 'B',
				text: 'Point ● B, December 2029, at 53 and 3 months: the money in the offset, $39,794, reaches what the offset trail still owes, $38,505. Money in the offset can be used on the loan at any time.'
			},
			{ id: 'atB', text: 'At point ● B: the offset trail has $39,794 in the offset and owes $38,505. The super trail has $55,885 in super from the extra amount and owes $42,092.' },
			{ id: 'C', text: 'Point ● C, September 2038, at 62: the loan is paid off by its normal repayments alone.' }
		]);
	});
});
