import { describe, it, expect } from 'vitest';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { PAID_OFF_RUN, ran } from '../lib/screen.js';

/**
 * An edge version of the words (step 4, NEW): the loan is paid off by its normal repayments before
 * the money in the offset reaches it. $100,000 owing with 1 year left: both loans end in September
 * 2027, at 46, so B (the goal month, with no offset reaching the loan) and C are the same month.
 * A never comes (the super trail's loan is gone first), and nothing is still owed at B, so there is
 * neither an A line nor a "No A" line: the B and C lines say why.
 */
describe('The words when the loan is paid off before the offset reaches it', () => {
	const { chart } = ran(PAID_OFF_RUN);
	const { lines } = describeChart(chart, PAID_OFF_RUN, 'own');

	it('B is the paid-off line; At B shows nothing owed; C is the same month', () => {
		expect(lines).toEqual([
			{ id: 'bPaidOff', text: "Point ● B, September 2027, at 46: the offset trail's loan is paid off by its normal repayments before the money in the offset reaches it." },
			{ id: 'atB', text: 'At point ● B: the offset trail has $6,618 in the offset and owes $0. The super trail has $8,551 in super from the extra amount and owes $0.' },
			{ id: 'C', text: 'Point ● C, September 2027, at 46: the loan is paid off by its normal repayments alone.' }
		]);
	});

	it('the engine has no A, and B is not the offset reaching the loan', () => {
		expect(chart.superCoversLoan).toBeNull();
		expect(chart.goal).toMatchObject({ date: { year: 2027, month: 9 }, offsetCoversLoan: false });
	});
});
