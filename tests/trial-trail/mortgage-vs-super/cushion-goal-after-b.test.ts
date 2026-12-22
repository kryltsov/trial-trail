import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { cushionOf, EXAMPLE_SALARY, expectWorked, workOut } from '../lib/cushion.js';
import { expectCents } from '../lib/expect.js';

/**
 * The third example (super 3%, loan 8%) with a cushion of $20,000: the goal month is August 2040
 * (row 166), six months after B, February 2040 (row 160). No new money lands after B, so super only grows:
 * $283,460.96 in July 2040 x 1.03^(1/12) = $284,160.05 in August. With the $20,000 that is
 * $304,160.05 against $302,926.43 owed; in July, $303,460.96 against $304,886.27.
 */
describe('The goal month falls after B', () => {
	const given = { ...FOUR_EXAMPLES[2], cushion: 20_000 };
	const chart = charted(given);
	const trail = cushionOf(chart);

	it('August 2040, after B', () => {
		expect(chart.goal!.row).toBe(160);
		expect(trail.goal).toEqual({ date: { year: 2040, month: 8 }, row: 166 });
	});

	it('the figures either side of it', () => {
		expectCents(trail.months[165].tested.ofTheDay, 283_460.96);
		expectCents(trail.months[165].loan.ofTheDay, 304_886.27);
		expectCents(trail.months[166].tested.ofTheDay, 284_160.05);
		expectCents(trail.months[166].loan.ofTheDay, 302_926.43);
	});

	it('no new money after B: super only earns its return', () => {
		const g = 1.03 ** (1 / 12);
		for (let row = 161; row < trail.months.length; row++) {
			expect(Math.abs(trail.months[row].tested.ofTheDay - trail.months[row - 1].tested.ofTheDay * g)).toBeLessThan(0.0111);
		}
	});

	it('every month agrees with the separate arithmetic', () => {
		expectWorked(trail, workOut(given, EXAMPLE_SALARY, 20_000));
	});
});
