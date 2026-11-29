import { describe, it, expect } from 'vitest';
import { exampleCharts } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';

/**
 * The words under the first example's chart (step 4 of the simple version, the owner's drafts of
 * 2026-11-19, NEW). The figures are the design's table (the design log, from
 * `chart-dots.ts`): A August 2041 at 59 and 11 months, the super trail owing $164,728; B September
 * 2043 at 62, the offset trail owing $80,763; C September 2051 at 70. The super from the extra amount
 * at A ($165,809) and the money in the offset at B ($81,156) are the chart run's own rows 178 and 203
 * (the hover line at A in `simple-chart-words-are-in-the-text-file`). A comes before 60, so its line
 * ends with the first sentence of "When super can be used".
 */
describe('The first example: its words', () => {
	const { description } = exampleCharts()[0];

	it('the scenario, and what it shows', () => {
		expect(description.scenario).toBe(
			'You are 45 in October 2026, and your take-home pay is $6,452.33 a month. You owe $500,000 on your home loan, with 25 years left. You look at putting an extra $10,000 a year before tax toward owning your home, through one trail or the other. The figures assume a loan rate of 5.4%, a super return of 7.5% a year after fees and tax, and wages growing 3.7% a year.'
		);
		expect(description.shows).toBe('Point ● A comes just before 60, before super can be used on the loan. Point ● B comes after 60. The loan alone runs on to 70.');
	});

	it('A, B, At B and C, in that order', () => {
		expect(description.lines).toEqual([
			{
				id: 'A',
				text: 'Point ● A, August 2041, at 59 and 11 months: the super from the extra amount, $165,809, reaches what the super trail still owes, $164,728. Before 60, super generally cannot be used on the loan.'
			},
			{
				id: 'B',
				text: 'Point ● B, September 2043, at 62: the money in the offset, $81,156, reaches what the offset trail still owes, $80,763. Money in the offset can be used on the loan at any time.'
			},
			{ id: 'atB', text: 'At point ● B: the offset trail has $81,156 in the offset and owes $80,763. The super trail has $196,896 in super from the extra amount and owes $127,580.' },
			{ id: 'C', text: 'Point ● C, September 2051, at 70: the loan is paid off by its normal repayments alone.' }
		]);
	});

	it("today's dollars switch at 67", () => {
		expect(description.todaysDollars).toBe(
			"Amounts are in today's dollars (present values): each is brought back to today at 3.7% a year up to 67, and at 2.5% a year after 67. 67 is the age ASIC's rules use when no retirement age is given."
		);
	});
});
