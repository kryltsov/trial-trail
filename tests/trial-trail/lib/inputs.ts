import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import type { MortgageVsSuperInputs, YearMonth } from '$lib/trial-trail/mortgage-vs-super/types.js';

/**
 * What a scenario changes. Since step 5k the engine takes a month of birth, not an age; a test may
 * still say `age`, and it is turned into the month of birth that gives that age on the first of
 * the run's own start month (`bornAged`). That is how the engine read an age before step 5k, so a
 * test's figures stay as they were.
 */
export type Over = Partial<MortgageVsSuperInputs> & { age?: number };

/**
 * The month of birth that makes someone `age` (years, in whole months: 45.5 is 45 and 6 months)
 * on the first of `today`'s month. Fails loudly for an age that is not a whole number of months.
 */
export function bornAged(age: number, today: YearMonth): YearMonth {
	const months = Math.round(age * 12);
	if (Math.abs(months - age * 12) > 1e-6) throw new Error(`An age of ${age} is not a whole number of months`);
	const index = today.year * 12 + (today.month - 1) - months;
	return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/**
 * A whole set of inputs recorded before step 5k, with an `age` and no month of birth, as the engine
 * takes it now: the age turned into the month of birth against its own start month.
 */
export function fromAgeInputs(recorded: Omit<MortgageVsSuperInputs, 'birthMonth'> & { age: number }): MortgageVsSuperInputs {
	const { age, ...rest } = recorded;
	return { ...rest, birthMonth: bornAged(age, rest.today) };
}

/** `over` laid on `base`, with any `age` turned into a month of birth against the run's own start month. */
export function withAge<T extends MortgageVsSuperInputs>(base: T, over: Over): T {
	const { age, ...rest } = over;
	const merged = { ...base, ...rest } as T;
	return age === undefined ? merged : { ...merged, birthMonth: bornAged(age, merged.today) };
}

/**
 * A full set of inputs for a Mortgage vs Super run. A scenario states only what it changes.
 *
 * The base is the plan's test 15: $80,000 a year, $4,000 tested, 10 years from July 2026, wage
 * growth nil, a $500,000 loan with 25 years left at 5.4%, and a super return of 7.5%.
 *
 * `salaryBeforeTax` is set, so a scenario's sums start from a round salary and not from the lowest
 * salary that matches the take-home figure (that working-back has its own tests under `tax/`).
 */
export function inputs(over: Over = {}): MortgageVsSuperInputs {
	const base: MortgageVsSuperInputs = {
		today: { year: 2026, month: 7 },
		birthMonth: { year: 1976, month: 7 },
		pay: { takeHome: 5318.67, frequency: 'monthly' },
		salaryBeforeTax: 80_000,
		existingSacrificePerYear: 0,
		loanBalance: 500_000,
		loanYearsLeft: 25,
		extraPerYear: 4_000,
		loanRate: 0.054,
		superReturn: 0.075,
		wageGrowth: 0,
		priceGrowth: 0.025
	};
	return withAge(base, over);
}

/**
 * Run the chart run (`runChart`, the engine's only run since step 4 of the simple version) and hand
 * back its flags and chart, failing loudly if the inputs were refused.
 */
export function run(over: Over = {}) {
	const outcome = runChart(inputs(over));
	if (!outcome.ok) throw new Error(`The run was refused: ${JSON.stringify(outcome.problems)}`);
	return outcome;
}

/**
 * A run whose goal month falls years before the target age: $100,000 a year, $20,500 tested (a
 * deposit of $1,161.67 a month, and $1,452.08 a month into super), a $60,000 loan with 12 years
 * left at 6%, from July 2026 (age 50) to July 2036 (age 60). The offset reaches the loan in month
 * 38, August 2029. The sums are in `goal-month-years-before-target.test.ts`.
 */
export function goalMonthYearsEarly(over: Over = {}): Over {
	return {
		age: 50,
		salaryBeforeTax: 100_000,
		extraPerYear: 20_500,
		loanBalance: 60_000,
		loanYearsLeft: 12,
		loanRate: 0.06,
		...over
	};
}

/**
 * TR-09's worked loan: $300,000 at 6.2% with 15 years left, from March 2028 (age 58) to March
 * 2030 (age 60). The salary and super figures are not from the book; the loan does not depend on
 * them.
 */
export function tr09(over: Over = {}): Over {
	return {
		today: { year: 2028, month: 3 },
		age: 58,
		loanBalance: 300_000,
		loanYearsLeft: 15,
		loanRate: 0.062,
		superReturn: 0.06,
		wageGrowth: 0.037,
		priceGrowth: 0.025,
		...over
	};
}
