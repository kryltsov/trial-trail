import { describe, it } from 'vitest';
import { lowIncomeSuperOffset } from '$lib/trial-trail/tax/low-income-super-offset.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { expectCents } from '../lib/expect.js';

/**
 * The low income super tax offset for one year, on an income and that year's before-tax
 * contributions. Superannuation (Government Co-contribution for Low Income Earners) Act 2003,
 * ss 12C and 12E; from 2027-28 as amended by the Treasury Laws Amendment (Building a Stronger and
 * Fairer Super System) Act 2026, Schedule 4.
 *
 * 15% of the contributions, no less than $10, no more than $500 ($810 from 2027-28), for an income
 * that "does not exceed" $37,000 ($45,000 from 2027-28). Nothing for no contributions.
 */
const TABLE: [what: string, income: number, contributions: number, year: number, offset: number][] = [
	['15% of $2,400', 20_000, 2_400, 2027, 360],
	['15% of $3,400 is $510, held to $500', 20_000, 3_400, 2027, 500],
	['an income of exactly $37,000 is inside', 37_000, 4_440, 2027, 500],
	['a cent over $37,000 is outside', 37_000.01, 4_440, 2027, 0],
	['from 2027-28, 15% of $5,400 is exactly $810', 45_000, 5_400, 2028, 810],
	['a cent over $45,000 is outside', 45_000.01, 5_400, 2028, 0],
	['$40,000 is outside in 2026-27', 40_000, 4_800, 2027, 0],
	['$40,000 is inside from 2027-28: 15% of $4,800', 40_000, 4_800, 2028, 720],
	['a later year keeps the 2027-28 figures', 40_000, 4_800, 2031, 720],
	['15% of $60 is $9, raised to the $10 floor', 500, 60, 2027, 10],
	['no contributions, no offset', 20_000, 0, 2027, 0]
];

describe('The low income super tax offset for one year', () => {
	it.each(TABLE)('%s', (_what, income, contributions, year, offset) => {
		expectCents(lowIncomeSuperOffset(income, contributions, year, RULES_2026_27), offset);
	});
});
