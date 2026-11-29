import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { SALARY_FIELD, sliderRange } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import {
	assumptionRows,
	blankValues,
	factsFrom,
	figuresSet,
	missingName,
	salaryLine,
	stillToSet,
	toEntered,
	type Entry
} from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { workedExample, WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';

/**
 * The take-home field has two forms (the plan, F61 item 12, the owner's own idea, approved
 * 2026-11-04): "Take-home pay, each pay", worked back to a salary, and "Salary before tax, a year",
 * typed. Each hint links to the other form. How often the visitor is paid is asked in both: the
 * engine needs it for what the extra amount takes out of each pay.
 */
function full(over: Partial<Entry> = {}): Entry {
	const x = WORKED_EXAMPLE;
	return {
		today: x.today,
		birthMonth: { ...x.birthMonth },
		values: {
			...blankValues(),
			takeHome: x.pay.takeHome!,
			existingSacrificePerYear: x.existingSacrificePerYear,
			loanBalance: x.loanBalance,
			loanYearsLeft: x.loanYearsLeft,
			extraPerYear: x.extraPerYear,
			loanRate: x.loanRate * 100,
			superReturn: x.superReturn * 100,
			wageGrowth: x.wageGrowth * 100,
			priceGrowth: x.priceGrowth * 100
		},
		frequency: 'monthly',
		salary: null,
		...over
	};
}

describe('Take-home pay or salary', () => {
	const facts = factsFrom();
	const example = workedExample();

	it('the take-home form is the first, and hands the engine the take-home pay', () => {
		const entered = toEntered(full());
		expect(entered.pay).toEqual({ takeHome: WORKED_EXAMPLE.pay.takeHome, frequency: 'monthly' });
		expect(entered.salaryBeforeTax).toBeUndefined();
	});

	it('the salary form hands the engine the salary and how often, and no take-home pay', () => {
		const entered = toEntered(full({ payForm: 'salary', salary: 99_939.96 }));
		expect(entered.pay).toEqual({ frequency: 'monthly' });
		expect(entered.salaryBeforeTax).toBe(99_939.96);
	});

	it('the salary form runs, and gives the take-home run\'s figures for the same salary', () => {
		const fromSalary = runChart(toEntered(full({ payForm: 'salary', salary: example.salary.used })));
		const fromTakeHome = runChart(toEntered(full()));
		if (!fromSalary.ok || !fromTakeHome.ok) throw new Error('refused');
		expect(fromSalary.chart.months).toEqual(fromTakeHome.chart.months);
		expect(fromSalary.chart.takeHomeChange).toEqual(fromTakeHome.chart.takeHomeChange);
	});

	it('each form counts as one figure, set once its own figure and how often are set', () => {
		// Step 4: ten figures the results wait for (the super balance went); the retirement age may stay blank.
		expect(figuresSet(full())).toBe(10);
		expect(figuresSet(full({ payForm: 'salary', salary: null }))).toBe(9);
		expect(figuresSet(full({ payForm: 'salary', salary: 90_000 }))).toBe(10);
		expect(figuresSet(full({ payForm: 'salary', salary: 90_000, frequency: null }))).toBe(9);
	});

	it('the "still to set" list names the form that is shown', () => {
		const salaryEntry = full({ payForm: 'salary', salary: null });
		expect(stillToSet(salaryEntry)).toEqual(['takeHome']);
		expect(missingName('takeHome', salaryEntry)).toBe('your salary before tax');
		expect(missingName('takeHome', full())).toBe(TEXT.fields.takeHome.short);
	});

	it('the worked-back line shows only with the take-home form', () => {
		expect(salaryLine(full()).state).toBe('workedBack');
		expect(salaryLine(full({ payForm: 'salary', salary: 90_000 })).state).toBe('hidden');
	});

	it('the table of figures names the form and its figure', () => {
		// Step 4: the take-home field is the second row now that the target age is gone.
		const row = assumptionRows(full({ payForm: 'salary', salary: 90_000 }))[1];
		expect(row).toMatchObject({ name: 'Salary before tax, a year', value: '$90,000' });
		expect(assumptionRows(full())[1].name).toBe('Take-home pay, a month');
	});

	it('the salary form has its own slider, whatever the frequency', () => {
		const range = sliderRange(SALARY_FIELD, { frequency: 'fortnightly', preservationAge: 60, cap: 32_500, room: null });
		expect(range).toEqual({ min: 10_000, max: 300_000, step: 1_000 });
	});

	it('the two hints and their links, in the approved words', () => {
		expect(TEXT.fields.takeHome.hint).toBe('What lands in your account each pay, after tax.');
		expect(TEXT.payForm.toSalary).toEqual({ before: 'Or', link: 'enter your salary before tax instead' });
		const salary = TEXT.payForm.salary;
		expect(salary.label).toBe('Salary before tax, a year');
		expect(salary.hint).toBe("From your contract or payslip, before any salary sacrifice, not counting your employer's super.");
		expect(TEXT.payForm.toTakeHome).toEqual({ before: 'Or', link: 'enter your take-home pay instead' });
	});

	it("the salary form's drawer", () => {
		expect(TEXT.payForm.salary.short).toBe('your salary before tax');
		expect(TEXT.payForm.salary.drawer(facts, example).map((paragraph) => paragraph.text)).toEqual([
			'Your salary for a year, before tax and before any salary sacrifice is taken out. Your employment contract or payslip shows it. If your contract gives a package that includes super, take the super out first: a package of $112,000 with 12% super is a salary of $100,000.',
			'The calculator uses it as it is and works out the tax from it. It still asks how often you are paid, to show what the extra amount takes out of each pay.',
			"If you would rather start from what lands in your account, choose 'enter your take-home pay instead' in this field's hint."
		]);
	});

	it("the take-home drawer's last paragraph now names the way to the salary form", () => {
		const drawer = TEXT.fields.takeHome.drawer(facts, example);
		expect(drawer[drawer.length - 1].text).toBe(
			"The working back assumes nothing else is taken from your pay. The salary it finds will not match yours if your pay also has a study loan (HELP) repayment, extra tax withheld at your request, or deductions such as union fees or a novated lease, or if you have a second job. In those cases, choose 'enter your salary before tax instead' in this field's hint, and type your salary from your contract or payslip. If you keep the salary worked back, the calculator still runs, but its tax and super figures are for that salary, not yours."
		);
	});

	it('the old way to the salary, under the salary sacrifice field, is gone', () => {
		expect('enterInstead' in TEXT.salary).toBe(false);
		expect('boxHint' in TEXT.salary).toBe(false);
		expect('own' in TEXT.salary).toBe(false);
	});
});
