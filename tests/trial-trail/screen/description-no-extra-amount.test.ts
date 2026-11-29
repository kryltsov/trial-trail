import { describe, it, expect } from 'vitest';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { NOTHING_RUN, ran } from '../lib/screen.js';

/**
 * An edge version of the words (step 4, NEW): no extra amount. Nothing is followed, so the chart
 * shows only the loan (`simple-chart-no-extra-amount`), and the words are only the "nothing" line
 * and C: the worked example's loan, paid off in September 2051, at 70.
 */
describe('The words with no extra amount', () => {
	it('only the "nothing" line, and C', () => {
		const { chart } = ran(NOTHING_RUN);
		expect(describeChart(chart, NOTHING_RUN, 'own').lines).toEqual([
			{ id: 'nothing', text: 'With no extra amount there is nothing to follow: the chart shows only the loan, paid off by its normal repayments alone in September 2051, at 70.' },
			{ id: 'C', text: 'Point ● C, September 2051, at 70: the loan is paid off by its normal repayments alone.' }
		]);
	});
});
