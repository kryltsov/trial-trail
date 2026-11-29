import { describe, it, expect } from 'vitest';
import { payCost, sacrificeFromPay } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { expectCents } from '../lib/expect.js';

/**
 * The ends of working back from the amount spared each pay.
 *
 * - $0 spared is $0 sacrificed.
 * - Below $0 is nothing.
 * - More than any sacrifice smaller than the pay could take out is nothing: on $40,000 a year,
 *   monthly, the whole pay after tax is well under $3,000, so $3,000 cannot be spared.
 * - A salary sacrifice already in place comes off the pay first. $95,000 with $5,000 already
 *   sacrificed is the same pay as $90,000 with none, so the same amounts fit, and a further
 *   sacrifice costs the same.
 */
describe('Working back from the amount spared: the ends', () => {
	const rules = RULES_2026_27;

	it('$0 spared is $0 a year', () => {
		const found = sacrificeFromPay({ sparedPerPay: 0, salary: 80_000, existingSacrificePerYear: 0, frequency: 'monthly' }, rules);
		expect(found!.matches).toEqual([0]);
		expect(payCost({ salary: 80_000, existingSacrificePerYear: 0, sacrificePerYear: 0, frequency: 'monthly' }, rules)).toBe(0);
	});

	it('below $0 is nothing', () => {
		expect(sacrificeFromPay({ sparedPerPay: -1, salary: 80_000, existingSacrificePerYear: 0, frequency: 'monthly' }, rules)).toBeNull();
	});

	it('more than the pay could give is nothing', () => {
		expect(sacrificeFromPay({ sparedPerPay: 3_000, salary: 40_000, existingSacrificePerYear: 0, frequency: 'monthly' }, rules)).toBeNull();
	});

	it('a sacrifice already in place comes off the pay first', () => {
		const withExisting = sacrificeFromPay({ sparedPerPay: 400, salary: 95_000, existingSacrificePerYear: 5_000, frequency: 'fortnightly' }, rules);
		const without = sacrificeFromPay({ sparedPerPay: 400, salary: 90_000, existingSacrificePerYear: 0, frequency: 'fortnightly' }, rules);
		expect(withExisting).not.toBeNull();
		expect(withExisting!.matches).toEqual(without!.matches);
		expectCents(
			payCost({ salary: 95_000, existingSacrificePerYear: 5_000, sacrificePerYear: 6_000, frequency: 'fortnightly' }, rules),
			payCost({ salary: 90_000, existingSacrificePerYear: 0, sacrificePerYear: 6_000, frequency: 'fortnightly' }, rules),
			'the same pay'
		);
	});
});
