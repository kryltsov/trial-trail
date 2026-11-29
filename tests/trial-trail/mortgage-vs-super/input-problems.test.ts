import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import type { AsEntered, MortgageVsSuperInputs, Problem } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { inputs } from '../lib/inputs.js';

/**
 * Inputs that do not fit are refused with codes, never wording, and no result is returned.
 * The engine applies no value the visitor has not set: a blank field stops the run.
 */
function problems(given: AsEntered<MortgageVsSuperInputs>): Problem[] {
	const outcome = runChart(given);
	if (outcome.ok) throw new Error('The run was expected to be refused');
	return outcome.problems;
}

describe('Inputs that do not fit are refused with codes', () => {
	// Step 5k: the month of birth, from the base run's start month, July 2026.
	it('60 this month: the tool is for people under the age super can be reached', () => {
		expect(problems(inputs({ birthMonth: { year: 1966, month: 7 } }))).toContainEqual({ code: 'INPUT_OUT_OF_RANGE', field: 'birthMonth' });
		expect(runChart(inputs({ birthMonth: { year: 1966, month: 8 } })).ok).toBe(true);
	});

	it('a month of birth after the start month is refused', () => {
		expect(problems(inputs({ birthMonth: { year: 2026, month: 8 } }))).toContainEqual({ code: 'INPUT_OUT_OF_RANGE', field: 'birthMonth' });
		expect(problems(inputs({ birthMonth: { year: 2030, month: 1 } }))).toContainEqual({ code: 'INPUT_OUT_OF_RANGE', field: 'birthMonth' });
	});

	it('under 18 this month is refused', () => {
		expect(problems(inputs({ birthMonth: { year: 2008, month: 8 } }))).toContainEqual({ code: 'INPUT_OUT_OF_RANGE', field: 'birthMonth' });
		expect(runChart(inputs({ birthMonth: { year: 2008, month: 7 } })).ok).toBe(true);
	});

	it('a month of birth with a half blank, or not a month, is missing or out of range', () => {
		expect(problems({ ...inputs(), birthMonth: { year: 1976, month: null } } as unknown as AsEntered<MortgageVsSuperInputs>)).toContainEqual({ code: 'INPUT_MISSING', field: 'birthMonth' });
		expect(problems({ ...inputs(), birthMonth: { year: null, month: 7 } } as unknown as AsEntered<MortgageVsSuperInputs>)).toContainEqual({ code: 'INPUT_MISSING', field: 'birthMonth' });
		expect(problems(inputs({ birthMonth: { year: 1976, month: 13 } }))).toContainEqual({ code: 'INPUT_OUT_OF_RANGE', field: 'birthMonth' });
		expect(problems(inputs({ birthMonth: { year: 1976.5, month: 7 } }))).toContainEqual({ code: 'INPUT_OUT_OF_RANGE', field: 'birthMonth' });
	});

	it.each(['birthMonth', 'loanBalance', 'loanYearsLeft', 'extraPerYear', 'existingSacrificePerYear', 'loanRate', 'superReturn', 'wageGrowth', 'priceGrowth', 'today', 'pay'] as const)(
		'a blank %s stops the run',
		(field) => {
			expect(problems({ ...inputs(), [field]: undefined })).toContainEqual({ code: 'INPUT_MISSING', field });
		}
	);

	it('nothing set at all: every required field is named, and no salary is guessed', () => {
		const found = problems({});
		expect(found.every((p) => p.code === 'INPUT_MISSING')).toBe(true);
		expect(found.map((p) => p.field)).toContain('wageGrowth');
		expect(found.map((p) => p.field)).not.toContain('salaryBeforeTax');
	});

	it('a start in June 2026 is before the rules file begins', () => {
		expect(problems(inputs({ today: { year: 2026, month: 6 } }))).toContainEqual({ code: 'START_BEFORE_RULES', field: 'today' });
	});

	it('an extra amount larger than the pay', () => {
		expect(problems(inputs({ salaryBeforeTax: 80_000, extraPerYear: 90_000 }))).toContainEqual({ code: 'INPUT_OUT_OF_RANGE', field: 'extraPerYear' });
	});

	it('a negative loan, and a loan with no years left', () => {
		expect(problems(inputs({ loanBalance: -1 }))).toContainEqual({ code: 'INPUT_OUT_OF_RANGE', field: 'loanBalance' });
		expect(problems(inputs({ loanYearsLeft: 0 }))).toContainEqual({ code: 'INPUT_OUT_OF_RANGE', field: 'loanYearsLeft' });
	});

	it('a take-home figure no salary gives', () => {
		expect(problems(inputs({ pay: { takeHome: -5, frequency: 'monthly' }, salaryBeforeTax: undefined }))).toContainEqual({
			code: 'INPUT_OUT_OF_RANGE',
			field: 'pay'
		});
	});
});
