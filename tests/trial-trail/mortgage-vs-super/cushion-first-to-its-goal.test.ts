import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { cushionOf, EXAMPLE_SALARY, expectWorked, workOut } from '../lib/cushion.js';
import { expectCents } from '../lib/expect.js';

/**
 * The third example ($18,000 a year, super 3%, loan 8%) with a cushion of $100,000: the third trail
 * reaches its goal before both of the others, so it does not always fall between them.
 *
 * The offset trail's B is February 2040 (row 160) and the super trail's A is April 2041 (row 174). The
 * cushion fills in December 2033 (row 86). In October 2039 the third trail holds 100,000.00 +
 * 140,255.69 = $240,255.69 against $242,574.16 owed; in November 2039 (row 157) 100,000.00 + 142,646.31 =
 * $242,646.31 against $239,665.57.
 */
describe('The third trail reaches its goal first', () => {
	const given = { ...FOUR_EXAMPLES[2], cushion: 100_000 };
	const chart = charted(given);
	const trail = cushionOf(chart);

	it('fills in December 2033 and reaches its goal in November 2039', () => {
		expect(trail.cushionFull).toEqual({ date: { year: 2033, month: 12 }, row: 86 });
		expect(trail.goal).toEqual({ date: { year: 2039, month: 11 }, row: 157 });
	});

	it('before B and before A', () => {
		expect(chart.goal!.row).toBe(160);
		expect(chart.superCoversLoan!.row).toBe(174);
	});

	it('the figures either side of the goal month', () => {
		expectCents(trail.months[156].tested.ofTheDay, 140_255.69);
		expectCents(trail.months[156].loan.ofTheDay, 242_574.16);
		expectCents(trail.months[157].tested.ofTheDay, 142_646.31);
		expectCents(trail.months[157].loan.ofTheDay, 239_665.57);
	});

	it('its extra amount goes on to B, as in the other two trails, not to its own goal month', () => {
		// 142,646.31 grows by 1.03^(1/12) and another 2,044.72 lands in each of the three months to B:
		// $149,853.63 from figures already rounded to the cent, so within two cents.
		const g = 1.03 ** (1 / 12);
		const byHand = 142_646.31 * g ** 3 + 2_044.72 * (g ** 2 + g + 1);
		expect(Math.abs(trail.months[160].tested.ofTheDay - byHand)).toBeLessThan(0.021);
	});

	it('every month agrees with the separate arithmetic', () => {
		expectWorked(trail, workOut(given, EXAMPLE_SALARY, 100_000));
	});
});
