import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { charted } from '../lib/chart.js';
import { cushionOf, EXAMPLE_SALARY, expectWorked, workOut } from '../lib/cushion.js';
import { expectCents } from '../lib/expect.js';

/**
 * The cushion is the balance in the account, not today's dollars. The first example's $100,000 fills in
 * October 2038 (row 144), 145 months from the start: 100,000 / 1.037^(145/12) = $64,467.38 today. It then
 * stays $100,000 in the account and is worth less each month in today's dollars.
 */
describe("The cushion in dollars of the day and in today's dollars", () => {
	const given = { ...FOUR_EXAMPLES[0], cushion: 100_000 };
	const trail = cushionOf(charted(given));

	it('$100,000 in October 2038 is $64,467.38 today', () => {
		expect(trail.cushionFull).toEqual({ date: { year: 2038, month: 10 }, row: 144 });
		expect(trail.months[144].offset.ofTheDay).toBe(100_000);
		expectCents(trail.months[144].offset.today, 64_467.38);
		expectCents(trail.months[144].offset.today, 100_000 / 1.037 ** (145 / 12));
	});

	it('it stays $100,000 and falls in today\'s dollars', () => {
		for (let row = 145; row < trail.months.length; row++) {
			expect(trail.months[row].offset.ofTheDay).toBe(100_000);
			expect(trail.months[row].offset.today).toBeLessThan(trail.months[row - 1].offset.today);
		}
	});

	it('every figure of the third trail is in whole cents', () => {
		const stray: string[] = [];
		const walk = (value: unknown, path: string) => {
			if (typeof value === 'number') {
				if (Math.abs(value * 100 - Math.round(value * 100)) > 1e-6) stray.push(`${path} = ${value}`);
			} else if (value && typeof value === 'object') {
				for (const [key, inner] of Object.entries(value)) walk(inner, `${path}.${key}`);
			}
		};
		walk(trail, 'cushionTrail');
		expect(stray).toEqual([]);
	});

	it('every month agrees with the separate arithmetic', () => {
		expectWorked(trail, workOut(given, EXAMPLE_SALARY, 100_000));
	});
});
