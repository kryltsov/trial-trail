import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { LIMITS } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import { factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import type { MortgageVsSuperInputs } from '$lib/trial-trail/mortgage-vs-super/types.js';
import { example } from '../lib/screen.js';

/**
 * The engine keeps its limits to itself (`check-inputs.ts`), and a sentence that tells a visitor
 * "from 18 to 59" states them a second time. This test holds the two together: the figure at each
 * stated limit runs, and the figure just past it is refused.
 */
describe("The limits the sentences state are the engine's", () => {
	const facts = factsFrom();
	const runs = (over: Partial<MortgageVsSuperInputs>) => runChart(example(over)).ok;
	const says = (field: keyof typeof TEXT.problems.INPUT_OUT_OF_RANGE) => TEXT.problems.INPUT_OUT_OF_RANGE[field](facts);
	const refused = TEXT.birthMonth.refused;

	// Step 5k: the month of birth, from the example's start month, October 2026. A birthday counts
	// from the first of its month.
	it('month of birth: anyone aged 18 to 59 this month', () => {
		expect(refused.under(facts)).toBe('With that month and year of birth you are under 18 today. The calculator takes anyone aged 18 to 59 today.');
		expect(refused.over(facts)).toBe(
			'With that month and year of birth you reach 60 this month or before it, as a birthday counts from the first of its month. The calculator takes anyone aged 18 to 59 today.'
		);
		expect(refused.afterToday()).toBe('That month and year of birth is after this month.');
		expect(LIMITS.youngestAge).toBe(18);
		// 18 this month runs; 18 next month does not.
		expect(runs({ birthMonth: { year: 2008, month: 10 } })).toBe(true);
		expect(runs({ birthMonth: { year: 2008, month: 11 } })).toBe(false);
		// 60 next month runs, for one month; 60 this month does not.
		expect(runs({ birthMonth: { year: 1966, month: 11 } })).toBe(true);
		expect(runs({ birthMonth: { year: 1966, month: 10 } })).toBe(false);
		// Born after this month.
		expect(runs({ birthMonth: { year: 2026, month: 11 } })).toBe(false);
	});

	// Step 4 of the simple version: the retirement age, optional, in place of the target age (NEW words).
	it('retirement age: blank, or from 60 to 100', () => {
		expect(says('retirementAge')).toBe('The retirement age has to be from 60 to 100.');
		expect(runs({})).toBe(true);
		expect(runs({ retirementAge: 60 })).toBe(true);
		expect(runs({ retirementAge: 59 })).toBe(false);
		expect(runs({ retirementAge: 100 })).toBe(true);
		expect(runs({ retirementAge: 101 })).toBe(false);
	});

	it('years left: more than 0 and no more than 50', () => {
		expect(says('loanYearsLeft')).toBe('The years left on the loan have to be more than 0 and no more than 50.');
		expect(runs({ loanYearsLeft: 50 })).toBe(true);
		expect(runs({ loanYearsLeft: 51 })).toBe(false);
		expect(runs({ loanYearsLeft: 0 })).toBe(false);
	});

	it('loan rate: from 0% to 100%', () => {
		expect(says('loanRate')).toBe('The loan rate has to be from 0% to 100%.');
		expect(runs({ loanRate: 0 })).toBe(true);
		expect(runs({ loanRate: 1 })).toBe(true);
		expect(runs({ loanRate: 1.001 })).toBe(false);
		expect(runs({ loanRate: -0.001 })).toBe(false);
	});

	it('super return: above a loss of 90% and no more than 100%', () => {
		expect(says('superReturn')).toBe('The super return has to be above a loss of 90% and no more than 100%.');
		expect(runs({ superReturn: -0.899 })).toBe(true);
		expect(runs({ superReturn: -0.9 })).toBe(false);
		expect(runs({ superReturn: 1 })).toBe(true);
		expect(runs({ superReturn: 1.001 })).toBe(false);
	});

	it('wage growth and price growth: above a fall of 50% and no more than 100%', () => {
		expect(says('wageGrowth')).toBe('Wage growth has to be above a fall of 50% and no more than 100%.');
		expect(says('priceGrowth')).toBe('Price growth has to be above a fall of 50% and no more than 100%.');
		expect(runs({ wageGrowth: -0.499 })).toBe(true);
		expect(runs({ wageGrowth: -0.5 })).toBe(false);
		expect(runs({ priceGrowth: -0.499 })).toBe(true);
		expect(runs({ priceGrowth: -0.5 })).toBe(false);
		expect(runs({ priceGrowth: 1.001 })).toBe(false);
	});

	it('the dollar fields', () => {

		expect(says('loanBalance')).toBe('The amount still owing has to be more than $0.');
		expect(runs({ loanBalance: 1 })).toBe(true);
		expect(runs({ loanBalance: 0 })).toBe(false);

		expect(says('existingSacrificePerYear')).toBe('Salary sacrifice already in place cannot be less than $0, and has to be less than your salary.');
		expect(runs({ existingSacrificePerYear: 0 })).toBe(true);
		expect(runs({ existingSacrificePerYear: -1 })).toBe(false);
		expect(runs({ salaryBeforeTax: 50_000, existingSacrificePerYear: 50_000, extraPerYear: 0 })).toBe(false);

		expect(says('extraPerYear')).toBe('The extra amount cannot be less than $0. Together with any salary sacrifice already in place, it has to be less than your salary.');
		expect(runs({ extraPerYear: 0 })).toBe(true);
		expect(runs({ extraPerYear: -1 })).toBe(false);
		expect(runs({ salaryBeforeTax: 50_000, existingSacrificePerYear: 20_000, extraPerYear: 30_000 })).toBe(false);

		expect(says('pay')).toBe('Take-home pay has to be more than $0, with monthly or fortnightly chosen.');
		expect(runs({ pay: { takeHome: 0, frequency: 'monthly' } })).toBe(false);

		expect(says('salaryBeforeTax')).toBe('The salary you entered has to be more than $0.');
		expect(runs({ salaryBeforeTax: 0 })).toBe(false);
	});

	it('a run from before the rules start is refused with its own code', () => {
		const outcome = runChart(example({ today: { year: 2026, month: 6 } }));
		expect(outcome.ok).toBe(false);
		if (!outcome.ok) expect(outcome.problems).toEqual([{ code: 'START_BEFORE_RULES', field: 'today' }]);
	});
});
