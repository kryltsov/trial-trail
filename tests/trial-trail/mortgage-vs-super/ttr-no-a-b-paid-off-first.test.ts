import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';

/**
 * Step 17 (F97 item 3): the first example at $10 a year. The super from the extra amount never
 * reaches what the super trail owes (no A), and the offset trail's loan is paid off by its own
 * repayments first (B "paid off", at C, September 2051). Searching the step's cases found B paid off
 * first only with no A, so the two edges are one scenario. No payment from super is worked out.
 */
describe('Super pays the super trail loan: no A, and B paid off first', () => {
	const chart = charted({ ...WORKED_EXAMPLE, extraPerYear: 10 });

	it('no A; B is paid off by its own repayments, at C', () => {
		expect(chart.superCoversLoan).toBeNull();
		expect(chart.goal).toEqual({ ...chart.loanEnds!, offsetCoversLoan: false });
	});

	it('no payment from super is worked out', () => {
		expect(chart.superPaysLoan).toEqual({ kind: 'noA' });
	});
});
