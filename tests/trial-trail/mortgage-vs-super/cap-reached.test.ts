import { describe, it, expect } from 'vitest';
import { run } from '../lib/inputs.js';
import { expectCents } from '../lib/expect.js';

/**
 * The extra amount runs into the cap in a later year, and the cap then grows by a step.
 *
 * Salary $150,000, $14,500 tested (the whole room in the first year), wage growth 3.7%. Each year:
 * room = cap less the employer's 12%. The amount tested is the amount asked or the room, whichever
 * is smaller, and it is the same amount in both trails.
 *
 *   year     salary       employer    cap     room       asked      tested
 *   2026-27  150,000.00   18,000.00   32,500  14,500.00  14,500.00  14,500.00
 *   2027-28  155,550.00   18,666.00   32,500  13,834.00  15,036.50  13,834.00
 *   2028-29  161,305.35   19,356.64   32,500  13,143.36  15,592.85  13,143.36
 *   2029-30  167,273.65   20,072.84   35,000  14,927.16  16,169.79  14,927.16
 *   2030-31  173,462.77   20,815.53   37,500  16,684.47  16,768.07  16,684.47
 *
 * Super gets the amount tested less 15%. At these salaries the tested dollars are taxed at 39
 * cents (37% plus the levy), so the offset gets the amount tested x 0.61.
 */
const TABLE: [year: number, salary: number, employer: number, cap: number, room: number, asked: number, tested: number][] = [
	[2027, 150_000.0, 18_000.0, 32_500, 14_500.0, 14_500.0, 14_500.0],
	[2028, 155_550.0, 18_666.0, 32_500, 13_834.0, 15_036.5, 13_834.0],
	[2029, 161_305.35, 19_356.64, 32_500, 13_143.36, 15_592.85, 13_143.36],
	[2030, 167_273.65, 20_072.84, 35_000, 14_927.16, 16_169.79, 14_927.16],
	[2031, 173_462.77, 20_815.53, 37_500, 16_684.47, 16_768.07, 16_684.47]
];

describe('The extra amount reaches the cap', () => {
	const { chart, flags } = run({ age: 55, salaryBeforeTax: 150_000, extraPerYear: 14_500, wageGrowth: 0.037 });

	it.each(TABLE)('year ending June %i', (financialYear, salary, employer, cap, room, asked, tested) => {
		const row = chart.years.find((y) => y.financialYear === financialYear)!;
		expectCents(row.salary, salary, 'salary');
		expectCents(row.employerContribution, employer, "employer's 12%");
		expect(row.cap).toBe(cap);
		expectCents(row.room, room, 'room');
		expectCents(row.extraAsked, asked, 'asked');
		expectCents(row.extraUsed, tested, 'tested');
	});

	it('both trails use the same tested amount: super 85% of it, the offset 61%', () => {
		// Each figure in the result is rounded to the cent from the full-precision amount, so a share
		// of the rounded tested amount can sit a cent away from the rounded share.
		const withinACent = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThan(0.011);
		// The five years of the table. The run now goes on to C (step 4), into years where the salary
		// reaches the 45% rate, so the 61% holds for these five only.
		for (const row of chart.years.filter((year) => year.financialYear <= 2031)) {
			withinACent(row.superContribution, row.extraUsed * 0.85);
			withinACent(row.offsetDeposit, row.extraUsed * 0.61);
		}
	});

	it('the cap is flagged from 2027-28, and there is room in the first year', () => {
		expect(flags.find((f) => f.code === 'CAP_REACHED')?.financialYear).toBe(2028);
		expect(flags.map((f) => f.code)).not.toContain('NO_CAP_ROOM');
	});
});
