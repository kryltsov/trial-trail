import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import type { MortgageVsSuperInputs } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { withAge, type Over } from './inputs.js';

/**
 * Helpers for the tests of the Mortgage vs Super screen's plain TypeScript files. Every run here
 * starts from the page's worked example (October 2026, the four baselines) and states only what
 * it changes.
 */

export const SCREEN_DIR = join(process.cwd(), 'src', 'lib', 'trial-trail', 'mortgage-vs-super', 'screen');

export function screenSource(name: string): string {
	return readFileSync(join(SCREEN_DIR, name), 'utf8');
}

export function screenFiles(extension: string): string[] {
	return readdirSync(SCREEN_DIR).filter((name) => name.endsWith(extension));
}

export function example(over: Over = {}): MortgageVsSuperInputs {
	return withAge(WORKED_EXAMPLE, over);
}

/** The chart run, failing loudly if the inputs were refused. */
export function ran(inputs: MortgageVsSuperInputs) {
	const outcome = runChart(inputs);
	if (!outcome.ok) throw new Error(`The run was refused: ${JSON.stringify(outcome.problems)}`);
	return outcome;
}

/** The lab's goal-month run: the offset equals the loan in December 2029, month 39 of 120. */
export const GOAL_RUN = example({ age: 50, loanBalance: 60_000, loanYearsLeft: 12, extraPerYear: 20_500 });

/** The loan is paid off in September 2027, month 12 of 180, before the offset has caught it. */
export const PAID_OFF_RUN = example({ loanBalance: 100_000, loanYearsLeft: 1 });

/** Five years left and a small extra amount: the offset equals the loan two months before the schedule ends. */
export const OFFSET_FIRST_RUN = example({ loanBalance: 100_000, loanYearsLeft: 5, extraPerYear: 1_000 });

/** $20,500 a year on the worked example: the cap is reached from 2027-28 and each loan rate has its own goal month. */
export const CAPPED_RUN = example({ extraPerYear: 20_500 });

/** Aged 55 (it also had $20,000 of super, for the clearing; the super balance went in step 4). */
export const SHORT_RUN = example({ age: 55 });

/** A take-home pay of $1,500 a month: the offset keeps $980 of each $1,000 and three grid cells are below zero. */
export const LOW_PAY_RUN = example({ pay: { takeHome: 1500, frequency: 'monthly' }, extraPerYear: 2_000, loanBalance: 200_000 });

/** Nothing tested. */
export const NOTHING_RUN = example({ extraPerYear: 0 });

/** The cap has no room in any year, and the loan is paid off inside the run. */
export const NO_ROOM_RUN = example({ salaryBeforeTax: 250_000, existingSacrificePerYear: 2_500, loanBalance: 100_000, loanYearsLeft: 1, wageGrowth: 0 });

/** Every string inside a value, however deep. Functions are not called. */
export function stringsIn(value: unknown): string[] {
	if (typeof value === 'string') return [value];
	if (Array.isArray(value)) return value.flatMap(stringsIn);
	if (value && typeof value === 'object') return Object.values(value).flatMap(stringsIn);
	return [];
}
