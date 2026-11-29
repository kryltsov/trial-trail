import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import type { AsEntered, MortgageVsSuperInputs } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { charted } from '../lib/chart.js';

/**
 * The chart run always ends at C, the month of the loan's last payment on its own repayments (the
 * owner, 2026-11-17: the old "never before 60" is gone). For every run below the run's last row is
 * C's row, and its last month is C's month, whether C comes before 60 or after it:
 *   the four examples, target age blank:           C at 70, 62, 70 and 70 (rows 299, 143, 299, 299)
 *   the first example with its target age entered: C at 70 (row 299); the target age moves no month
 *   the loan ends before 60 ($100,000, 5 years):   C at 50 (row 59)
 *   the loan paid off first ($100,000, 1 year):    C at 46 (row 11)
 *   no extra amount:                               C at 70 (row 299)
 *   $20 a year, never reaching A:                  C at 70 (row 299)
 */
const RUNS: [string, AsEntered<MortgageVsSuperInputs>, number][] = [
	['the first example', FOUR_EXAMPLES[0], 299],
	['the second example', FOUR_EXAMPLES[1], 143],
	['the third picture', FOUR_EXAMPLES[2], 299],
	['the fourth picture', FOUR_EXAMPLES[3], 299],
	['the first example, target age entered', WORKED_EXAMPLE, 299],
	['the loan ends before 60', { ...WORKED_EXAMPLE, loanBalance: 100_000, loanYearsLeft: 5, extraPerYear: 1_000 }, 59],
	['the loan paid off first', { ...WORKED_EXAMPLE, loanBalance: 100_000, loanYearsLeft: 1 }, 11],
	['no extra amount', { ...WORKED_EXAMPLE, extraPerYear: 0 }, 299],
	['never reaching A', { ...WORKED_EXAMPLE, extraPerYear: 20 }, 299]
];

describe('The chart run ends at C', () => {
	it.each(RUNS)("%s: the last row is C's row", (_name, entered, row) => {
		const chart = charted(entered);
		expect(chart.loanEnds?.row).toBe(row);
		expect(chart.months).toHaveLength(row + 1);
		expect(chart.months[row].date).toEqual(chart.loanEnds?.date);
	});
});
