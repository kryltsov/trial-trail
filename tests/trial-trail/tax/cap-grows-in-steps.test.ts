import { describe, it, expect } from 'vitest';
import { concessionalCap, maximumContributionBase } from '$lib/trial-trail/tax/contribution-limits.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';

/**
 * The concessional cap in later years: $32,500 grown by the wage-growth figure, rounded down to a
 * multiple of $2,500 (Income Tax Assessment Act 1997, s 960-285; the owner's F10 decision).
 *
 * At 3.7%:
 *   2026-27  32,500.00                     $32,500
 *   2027-28  32,500 x 1.037    = 33,702.50  $32,500
 *   2028-29  32,500 x 1.037^2  = 34,949.49  $32,500
 *   2029-30  32,500 x 1.037^3  = 36,242.62  $35,000
 *   2030-31  32,500 x 1.037^4  = 37,583.60  $37,500
 *   2036-37  32,500 x 1.037^10 = 46,738.09  $45,000
 *   2046-47  32,500 x 1.037^20 = 67,213.81  $65,000
 *
 * The employer's ceiling is the cap x 100 / 12, rounded down to $10:
 *   32,500 / 0.12 = 270,833.33  $270,830 (the ATO's published figure)
 *   35,000 / 0.12 = 291,666.67  $291,660
 *   37,500 / 0.12 = 312,500.00  $312,500
 */
describe('The concessional cap grows with wages in $2,500 steps', () => {
	const g = 0.037;

	it.each([
		[2027, 32_500],
		[2028, 32_500],
		[2029, 32_500],
		[2030, 35_000],
		[2031, 37_500],
		[2037, 45_000],
		[2047, 65_000]
	])('the cap for the year ending June %i is $%i', (financialYear, cap) => {
		expect(concessionalCap(financialYear, g, RULES_2026_27)).toBe(cap);
	});

	it.each([
		[2027, 270_830],
		[2029, 270_830],
		[2030, 291_660],
		[2031, 312_500]
	])("the employer's ceiling for the year ending June %i is $%i", (financialYear, ceiling) => {
		expect(maximumContributionBase(financialYear, g, RULES_2026_27)).toBe(ceiling);
	});

	it('with no wage growth the cap stays at $32,500', () => {
		expect(concessionalCap(2047, 0, RULES_2026_27)).toBe(32_500);
	});

	it('the cap does not fall when wages fall', () => {
		expect(concessionalCap(2030, -0.05, RULES_2026_27)).toBe(32_500);
	});
});
