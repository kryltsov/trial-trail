import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { cushionOf, EXAMPLE_SALARY, expectWorked, workOut } from '../lib/cushion.js';
import { expectCents } from '../lib/expect.js';

/**
 * The fourth example, $5,000 a year, with a cushion of $100,000. At B, October 2046, the offset holds
 * $91,995.65 and covers the $91,167.89 owed, and the extra amount stops. So the cushion never fills,
 * nothing ever goes to super, and the third trail is the offset trail. `cushionFull` is null, which
 * is how a screen tells.
 */
describe('A cushion too large to fill by B', () => {
	const given = { ...FOUR_EXAMPLES[3], cushion: 100_000 };
	const chart = charted(given);
	const trail = cushionOf(chart);

	it('never fills', () => {
		expect(trail.cushionFull).toBeNull();
		expectCents(trail.months[240].offset.ofTheDay, 91_995.65);
		expectCents(trail.months[240].loan.ofTheDay, 91_167.89);
	});

	it('is the offset trail in every month, with nothing in super', () => {
		trail.months.forEach((month, row) => {
			const { tested, date, ...rest } = month;
			expect(rest).toEqual(chart.months[row].offsetTrail);
			expect(date).toEqual(chart.months[row].date);
			expect(tested).toEqual({ ofTheDay: 0, today: 0 });
		});
	});

	it('reaches its goal at B, where the offset alone could pay the loan off', () => {
		const b = { date: { year: 2046, month: 10 }, row: 240 };
		expect(chart.goal).toEqual({ ...b, offsetCoversLoan: true });
		expect(trail.goal).toEqual(b);
		expect(trail.superPaysLoan).toEqual({ kind: 'offsetFirst', at: b });
	});

	it('every month agrees with the separate arithmetic', () => {
		expectWorked(trail, workOut(given, EXAMPLE_SALARY, 100_000));
	});
});
