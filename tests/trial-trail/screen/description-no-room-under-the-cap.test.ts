import { describe, it, expect } from 'vitest';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { aboutThisRun } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { NO_ROOM_RUN, ran } from '../lib/screen.js';

/**
 * An edge version of the words (the owner, 2026-11-21, NEW): an extra amount is entered, $10,000 a
 * year, but the cap leaves no room for any of it. $250,000 a year: the employer's 12% is $30,000 and
 * $2,500 is already sacrificed, which is the whole $32,500 cap; wage growth is nil, so the same in
 * 2027-28. Nothing is followed, so in place of "With no extra amount" the words say there was no
 * room. The loan, $100,000 with 1 year left, is paid off in September 2027, at 46.
 */
describe('The words when there is no room under the cap', () => {
	const { chart, flags } = ran(NO_ROOM_RUN);
	const { lines } = describeChart(chart, NO_ROOM_RUN, 'own');

	it('the "no room" line in place of the "nothing" line, then C', () => {
		expect(lines).toEqual([
			{
				id: 'noRoom',
				text: 'With no room under the cap, none of the extra amount is followed: the chart shows only the loan, paid off by its normal repayments alone in September 2027, at 46.'
			},
			{ id: 'C', text: 'Point ● C, September 2027, at 46: the loan is paid off by its normal repayments alone.' }
		]);
	});

	it('an extra amount was entered, none was used, and "About this run" says why', () => {
		expect(NO_ROOM_RUN.extraPerYear).toBe(10_000);
		expect(chart.years.every((year) => year.extraUsed === 0)).toBe(true);
		expect(flags.find((flag) => flag.code === 'NO_CAP_ROOM')?.financialYear).toBe(2027);
		expect(aboutThisRun(flags, chart).some((sentence) => sentence.startsWith('There is no room under the cap in 2026-27'))).toBe(true);
	});
});
