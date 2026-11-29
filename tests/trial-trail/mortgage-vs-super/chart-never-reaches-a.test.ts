import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { charted } from '../lib/chart.js';

/**
 * A chart run with an extra amount that never reaches A: the first example at $20 a year, no
 * target age entered.
 *
 * The super from $20 a year stays below what the super trail owes in every month something is
 * still owed, so there is no A. The offset never reaches the offset trail's loan either: that loan
 * is paid off by its own repayments in September 2051, C's month (row 299).
 */
describe('The chart run never reaches A', () => {
	const chart = charted({ ...WORKED_EXAMPLE, extraPerYear: 20 });

	it('there is no A, though super from the extra amount grows', () => {
		expect(chart.superCoversLoan).toBeNull();
		expect(chart.months[298].superTrail.tested.ofTheDay).toBeGreaterThan(0);
	});

	it('B is September 2051, the loan paid off first; C is the same month', () => {
		expect(chart.goal).toEqual({ date: { year: 2051, month: 9 }, row: 299, offsetCoversLoan: false });
		expect(chart.loanEnds).toEqual({ date: { year: 2051, month: 9 }, row: 299 });
	});
});
