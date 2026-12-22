import { describe, it, expect } from 'vitest';
import { goalMonthYearsEarly, run } from '../lib/inputs.js';
import { cushionOf } from '../lib/cushion.js';
import { expectCents } from '../lib/expect.js';

/**
 * A cushion that is a whole number of deposits. $20,500 a year tested at $100,000 leaves $13,940
 * after 32% tax, $1,161.67 a month, so 12 deposits are exactly $13,940. The month of the last one is the
 * month the cushion fills, all of it goes into the offset, and super starts the month after with a
 * whole $1,452.08. The deposits are thirds of a cent, so added up they can come to a hair under the
 * cushion: that is rounding, and must not put the month off by one.
 */
describe('A cushion that is a whole number of deposits', () => {
	it.each([3, 6, 12, 24, 36])('%i deposits', (deposits) => {
		const cushion = (13_940 / 12) * deposits;
		const trail = cushionOf(run(goalMonthYearsEarly({ cushion })).chart);
		expect(trail.cushionFull?.row).toBe(deposits - 1);
		expectCents(trail.months[deposits - 1].offset.ofTheDay, cushion);
		expect(trail.months[deposits - 1].tested.ofTheDay).toBe(0);
		expectCents(trail.months[deposits].tested.ofTheDay, 1_452.08);
		expectCents(trail.months[deposits].offset.ofTheDay, cushion);
	});
});
