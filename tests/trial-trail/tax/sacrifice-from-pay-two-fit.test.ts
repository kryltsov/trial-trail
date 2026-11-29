import { describe, it, expect } from 'vitest';
import { sacrificeFromPay } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';

/**
 * Two before-tax amounts that take the same amount out of each pay, on a salary of $99,939.96
 * with no salary sacrifice in place. Tax is withheld in whole dollars of weekly pay, so one
 * figure spared each pay can stand for more than one sacrifice. The calculator uses the lowest.
 *
 * Monthly, $500 spared. Without a sacrifice $1,876 is withheld (see the worked example's test).
 *   k = 229: 12 x 729 = $8,748. Pay 7,599.33; x 3 / 13 = 1,753.69, so $1,753.99 a week;
 *            0.32 x 1,753.99 - 181.7319 = 379.54, $380 a week; 380 x 13 / 3 = 1,646.67, so $1,647.
 *            1,876 - 1,647 = 229. Kept.
 *   k = 234: 12 x 734 = $8,808. Pay 7,594.33; x 3 / 13 = 1,752.54, so $1,752.99 a week;
 *            0.32 x 1,752.99 - 181.7319 = 379.22, $379 a week; 379 x 13 / 3 = 1,642.33, so $1,642.
 *            1,876 - 1,642 = 234. Kept.
 *   k = 230 to 233 give pays of 7,598.33 to 7,595.33, all still $1,647 withheld: not kept.
 *
 * Fortnightly, $200 spared. Without a sacrifice the pay is $3,843.84: half is 1,921.92, so
 * $1,921.99 a week, $433 a week, $866 a fortnight.
 *   k = 92: 26 x 292 = $7,592. Pay 3,551.84; half 1,775.92, so $1,775.99 a week;
 *           0.32 x 1,775.99 - 181.7319 = 386.58, $387; $774 a fortnight. 866 - 774 = 92. Kept.
 *   k = 94: 26 x 294 = $7,644. Pay 3,549.84; half 1,774.92, so $1,774.99 a week;
 *           0.32 x 1,774.99 - 181.7319 = 386.27, $386; $772 a fortnight. 866 - 772 = 94. Kept.
 */
describe('More than one before-tax amount fits', () => {
	const salary = 99_939.96;

	it('$500 a month: $8,748 or $8,808 a year', () => {
		const found = sacrificeFromPay({ sparedPerPay: 500, salary, existingSacrificePerYear: 0, frequency: 'monthly' }, RULES_2026_27);
		expect(found!.matches).toEqual([8_748, 8_808]);
		expect(found!.lowest).toBe(8_748);
		expect(found!.highest).toBe(8_808);
	});

	it('$200 a fortnight: $7,592 or $7,644 a year', () => {
		const found = sacrificeFromPay({ sparedPerPay: 200, salary, existingSacrificePerYear: 0, frequency: 'fortnightly' }, RULES_2026_27);
		expect(found!.matches).toEqual([7_592, 7_644]);
	});
});
