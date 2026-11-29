import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';

/**
 * The employer's 12% stops at the maximum contribution base, which moves with the cap (F11).
 *
 * Salary $280,000, wage growth 3.7%, $1,000 asked for.
 *
 *   year     salary       ceiling   employer's 12%               cap     room
 *   2026-27  280,000.00   270,830   0.12 x 270,830 = 32,499.60  32,500  0.40
 *   2027-28  290,360.00   270,830   32,499.60                   32,500  0.40
 *   2028-29  301,103.32   270,830   32,499.60                   32,500  0.40
 *   2029-30  312,244.14   291,660   0.12 x 291,660 = 34,999.20  35,000  0.80
 *
 * Without the ceiling the first year's 12% would be $33,600, over the cap by itself.
 * Only the room is tested: 40 cents, then 80.
 * Salary plus the employer's contribution is over $250,000 from the first year: Division 293
 * territory, which is flagged and not calculated.
 */
const TABLE: [year: number, salary: number, ceiling: number, employer: number, room: number][] = [
	[2027, 280_000.0, 270_830, 32_499.6, 0.4],
	[2028, 290_360.0, 270_830, 32_499.6, 0.4],
	[2029, 301_103.32, 270_830, 32_499.6, 0.4],
	[2030, 312_244.14, 291_660, 34_999.2, 0.8]
];

describe("The employer's 12% reaches its ceiling", () => {
	const { chart, flags } = run({ age: 56, salaryBeforeTax: 280_000, extraPerYear: 1_000, wageGrowth: 0.037 });

	it.each(TABLE)('year ending June %i', (financialYear, salary, ceiling, employer, room) => {
		const row = chart.years.find((y) => y.financialYear === financialYear)!;
		expectCents(row.salary, salary, 'salary');
		expect(row.employerCeiling).toBe(ceiling);
		expectCents(row.employerContribution, employer, "employer's 12%");
		expectCents(row.room, room, 'room');
		expectCents(row.extraUsed, room, 'tested');
	});

	it('the ceiling and Division 293 are flagged from the first year', () => {
		expect(flags.find((f) => f.code === 'EMPLOYER_CEILING')?.financialYear).toBe(2027);
		expect(flags.find((f) => f.code === 'DIVISION_293')?.financialYear).toBe(2027);
	});

	it('the cap is flagged too: $1,000 was asked for and 40 cents fits', () => {
		expect(flags.find((f) => f.code === 'CAP_REACHED')?.financialYear).toBe(2027);
	});
});
