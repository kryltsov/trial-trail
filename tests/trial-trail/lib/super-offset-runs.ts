import type { Over } from './inputs.js';

/**
 * The runs the low income super tax offset's tests use, each stated as what it changes from the
 * base run in `inputs.ts` (July 2026, wage growth nil, $500,000 loan with 25 years left). Kept in
 * one place because `super-offset-moves-no-figure.test.ts` runs every one of them again.
 *
 * The offset, from the rules file: 15% of a year's before-tax contributions, no less than $10, up
 * to $500 for an income of $37,000 or less in 2026-27, and up to $810 for $45,000 or less from
 * 2027-28. The sums for each run are in its own test file.
 */
export const SUPER_OFFSET_RUNS = {
	roomLeft: { age: 59, salaryBeforeTax: 20_000, extraPerYear: 600 },
	reachesItsLimit: { age: 59, salaryBeforeTax: 20_000, extraPerYear: 2_000 },
	usedByEmployer: { age: 59, salaryBeforeTax: 30_000, extraPerYear: 2_000 },
	usedByExistingSacrifice: { age: 59, salaryBeforeTax: 20_000, existingSacrificePerYear: 1_000, extraPerYear: 600 },
	aboveTheLimit: { age: 58, salaryBeforeTax: 50_000, extraPerYear: 2_000 },
	salaryGrowsPastLimit: { age: 57, salaryBeforeTax: 42_000, extraPerYear: 2_000, wageGrowth: 0.037 },
	nothingTested: { age: 59, salaryBeforeTax: 20_000, extraPerYear: 0 },
	incomeLimitRises: { age: 58, salaryBeforeTax: 40_000, extraPerYear: 2_000 },
	yearlyLimitRises: { age: 58, salaryBeforeTax: 30_000, extraPerYear: 2_000 },
	runStartsPartWay: { today: { year: 2026, month: 10 }, age: 59, salaryBeforeTax: 20_000, extraPerYear: 600 },
	stopsAtGoalMonth: { age: 59, salaryBeforeTax: 20_000, extraPerYear: 6_000, loanBalance: 400 }
} satisfies Record<string, Over>;

export const SUPER_OFFSET_CODE = 'LOW_INCOME_SUPER_OFFSET_NOT_COUNTED';
