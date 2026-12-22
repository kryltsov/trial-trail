import type { MortgageVsSuperInputs } from '../types.js';
import { WORKED_EXAMPLE } from './worked-example.js';

/**
 * The first four examples in the introduction, the ones with no offset cushion, each drawn on the
 * chart from its own engine run (step 3 of the simple version; moved here from the retired "Four
 * ways" pictures in step 4). Each states only what it changes from the worked example:
 *
 * 1. The worked example: $10,000 a year on a $500,000 loan with 25 years left.
 * 2. The worked example aged 50 (born October 1976), with $60,000 still owing with 12 years left and
 *    $20,500 a year (the plan's step 5f, the owner's rule 10).
 * 3. The worked example at $18,000 a year, a super return of 3% and a loan rate of 8% (the owner,
 *    2026-11-14, step 5q).
 * 4. The worked example at $5,000 a year (the plan, F74).
 *
 * None has a retirement age, so today's dollars switch at 67. The "What it shows" sentence for each
 * is in `text.ts`, and `description-what-it-shows-is-true.test.ts` checks it against the run.
 */
export const FOUR_EXAMPLES: readonly MortgageVsSuperInputs[] = [
	WORKED_EXAMPLE,
	{ ...WORKED_EXAMPLE, birthMonth: { year: 1976, month: 10 }, loanBalance: 60_000, loanYearsLeft: 12, extraPerYear: 20_500 },
	{ ...WORKED_EXAMPLE, extraPerYear: 18_000, superReturn: 0.03, loanRate: 0.08 },
	{ ...WORKED_EXAMPLE, extraPerYear: 5_000 }
];

/** The fifth: the worked example with an offset cushion of $50,000 and nothing else changed, so its chart has the third trail. */
export const CUSHION_EXAMPLE: MortgageVsSuperInputs = { ...WORKED_EXAMPLE, cushion: 50_000 };

/** Every example, in the order the introduction and the walk show them. */
export const EXAMPLES: readonly MortgageVsSuperInputs[] = [...FOUR_EXAMPLES, CUSHION_EXAMPLE];
