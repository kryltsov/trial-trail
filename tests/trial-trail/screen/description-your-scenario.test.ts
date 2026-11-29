import { describe, it, expect } from 'vitest';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { example, PAID_OFF_RUN, ran } from '../lib/screen.js';

/**
 * The words over and under the results chart (step 4, NEW): the scenario, in the second person since
 * step 6 (the same function as the examples'; `scenario-second-person.test.ts` holds its variants),
 * names a salary in place of the take-home pay when the salary form is used, and adds the salary
 * sacrifice already in place when it is not $0. There is no "What it shows" for the visitor's own
 * chart. The today's-dollars line switches at 67, or at the retirement age the visitor entered.
 */
describe('The results chart: your scenario', () => {
	it('in the second person, with the take-home pay', () => {
		const inputs = example();
		const words = describeChart(ran(inputs).chart, inputs, 'own');
		expect(words.scenario).toBe(
			'You are 45 in October 2026, and your take-home pay is $6,452.33 a month. You owe $500,000 on your home loan, with 25 years left. You look at putting an extra $10,000 a year before tax toward owning your home, through one trail or the other. The figures assume a loan rate of 5.4%, a super return of 7.5% a year after fees and tax, and wages growing 3.7% a year.'
		);
		expect(words.shows).toBeNull();
	});

	it('a salary in place of the take-home pay, the salary sacrifice in place, and 1 year left', () => {
		const inputs = { ...PAID_OFF_RUN, pay: { frequency: 'monthly' as const }, salaryBeforeTax: 90_000, existingSacrificePerYear: 2_000 };
		const words = describeChart(ran(inputs).chart, inputs, 'own');
		expect(words.scenario).toBe(
			'You are 45 in October 2026, and your salary is $90,000 a year before tax. You already salary sacrifice $2,000 a year. You owe $100,000 on your home loan, with 1 year left. You look at putting an extra $10,000 a year before tax toward owning your home, through one trail or the other. The figures assume a loan rate of 5.4%, a super return of 7.5% a year after fees and tax, and wages growing 3.7% a year.'
		);
	});

	it("today's dollars at 67, and at an entered 62", () => {
		const blank = example();
		expect(describeChart(ran(blank).chart, blank, 'own').todaysDollars).toBe(
			"Amounts are in today's dollars (present values): each is brought back to today at 3.7% a year up to 67, and at 2.5% a year after 67. 67 is the age ASIC's rules use when no retirement age is given."
		);
		const entered = example({ retirementAge: 62 });
		expect(describeChart(ran(entered).chart, entered, 'own').todaysDollars).toBe(
			"Amounts are in today's dollars (present values): each is brought back to today at 3.7% a year up to 62, and at 2.5% a year after 62. 62 is the retirement age you entered."
		);
	});
});
