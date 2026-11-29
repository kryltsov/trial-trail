import { describe, it, expect } from 'vitest';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { expectCents } from '../lib/expect.js';

/**
 * From 2027-28 the offset's two limits are not dollar amounts in the Act. The Treasury Laws
 * Amendment (Building a Stronger and Fairer Super System) Act 2026, Schedule 4:
 *   - the income limit is "the dollar amount mentioned in item 1 of the table for that income year
 *     in Part I of Schedule 7 to the Income Tax Rates Act 1986", the top of the lowest band;
 *   - the yearly limit is that amount x charge percentage / 100 x 15 / 100, where the charge
 *     percentage is the super guarantee's 12 (Superannuation Guarantee (Administration) Act 1992,
 *     s 17A(2)).
 * The rules file holds the figures, $45,000 and $810. This test ties them to the other rules, so a
 * 1 July update that moves the band or the 12% cannot leave the offset behind.
 */
describe("The offset's figures are the Act's own", () => {
	const entries = RULES_2026_27.lowIncomeSuperTaxOffset.value;

	it('2026-27: 15%, up to $500, no less than $10, for an income of $37,000 or less', () => {
		expect(entries[0]).toEqual({ fromFinancialYear: 2027, rate: 0.15, maximum: 500, minimum: 10, incomeLimit: 37_000 });
	});

	it('from 2027-28 the income limit is the top of the lowest band in that year\'s rates', () => {
		const later = entries.find((entry) => entry.fromFinancialYear === 2028)!;
		const scale = RULES_2026_27.residentTaxScales.value.find((s) => s.fromFinancialYear === 2028)!;
		// Item 1 "does not exceed $45,000"; item 2 is for the part that "exceeds $45,000".
		expect(later.incomeLimit).toBe(scale.brackets[1].over);
		expect(later.incomeLimit).toBe(45_000);
	});

	it('from 2027-28 the yearly limit is the income limit x 12 / 100 x 15 / 100', () => {
		const later = entries.find((entry) => entry.fromFinancialYear === 2028)!;
		expectCents(later.maximum, later.incomeLimit * RULES_2026_27.superGuaranteeRate.value * (15 / 100));
		expect(later.maximum).toBe(810);
		expect(later.rate).toBe(0.15);
		expect(later.minimum).toBe(10);
	});
});
