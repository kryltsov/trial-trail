import { describe, it, expect } from 'vitest';
import { ageTicks, linear, pathThrough, roundTicks } from '$lib/trial-trail/mortgage-vs-super/screen/chart-scale.js';
import { dollars } from '$lib/trial-trail/mortgage-vs-super/screen/format.js';

/**
 * The charts are plain SVG with no chart package (the plan, F36), so the scale, the ticks and the
 * path are written by hand. A tick is always a whole round amount, so its label is exact: no
 * axis shows a rounded figure.
 */
describe('The hand-written scale, ticks and path', () => {
	it('a scale maps its two ends exactly, and the middle to the middle', () => {
		const y = linear([0, 200_000], [240, 20]);
		expect(y(0)).toBe(240);
		expect(y(200_000)).toBe(20);
		expect(y(100_000)).toBe(130);
	});

	it('a scale whose two ends are the same value does not divide by zero', () => {
		const y = linear([0, 0], [240, 20]);
		expect(Number.isFinite(y(0))).toBe(true);
		expect(y(0)).toBe(240);
	});

	it.each([
		[167_015.73, 5, [0, 50_000, 100_000, 150_000, 200_000]],
		[500_000, 5, [0, 100_000, 200_000, 300_000, 400_000, 500_000]],
		[71_251.83, 5, [0, 20_000, 40_000, 60_000, 80_000]],
		[14_153.11, 5, [0, 5_000, 10_000, 15_000]],
		[6_390, 5, [0, 2_000, 4_000, 6_000, 8_000]],
		[1_500_000, 5, [0, 500_000, 1_000_000, 1_500_000]],
		[3.2, 5, [0, 1, 2, 3, 4]]
	])('ticks up to %d are round, in order, and reach the top', (highest, most, expected) => {
		const ticks = roundTicks(highest, most);
		expect(ticks).toEqual(expected);
		expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(highest);
	});

	it('every tick is a whole dollar amount, so its label is the figure itself', () => {
		for (const highest of [0.4, 7, 83, 950, 4_079.2, 46_005.99, 129_187, 356_340, 2_750_000]) {
			for (const tick of roundTicks(highest, 5)) {
				expect(Number.isInteger(tick), `${tick} up to ${highest}`).toBe(true);
				expect(dollars(tick)).not.toContain('.');
			}
		}
	});

	it('nothing to show still gives an axis', () => {
		expect(roundTicks(0, 5)).toEqual([0, 1]);
	});

	// Since step 5k the start age is in months, from the month of birth: 45 is 540.
	it('age ticks fall on whole ages, six at most', () => {
		expect(ageTicks(180, 45 * 12)).toEqual([
			{ index: 0, age: 45 },
			{ index: 60, age: 50 },
			{ index: 120, age: 55 },
			{ index: 180, age: 60 }
		]);
		expect(ageTicks(120, 50 * 12).map((tick) => tick.age)).toEqual([50, 52, 54, 56, 58, 60]);
		expect(ageTicks(60, 55 * 12).map((tick) => tick.age)).toEqual([55, 56, 57, 58, 59, 60]);
		// A start part-way through a year: the first tick is the next birthday.
		expect(ageTicks(18, 58 * 12 + 6)).toEqual([
			{ index: 6, age: 59 },
			{ index: 18, age: 60 }
		]);
		// Born March 1981, from October 2026: 45 and 7 months, 173 months to 60.
		expect(ageTicks(173, 45 * 12 + 7)).toEqual([
			{ index: 53, age: 50 },
			{ index: 113, age: 55 },
			{ index: 173, age: 60 }
		]);
	});

	it('a path runs through its points in order', () => {
		expect(pathThrough([[0, 10], [5, 7.5], [10, 0]])).toBe('M0,10L5,7.5L10,0');
		expect(pathThrough([])).toBe('');
	});
});
