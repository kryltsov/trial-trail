import { describe, it, expect } from 'vitest';
import { describeChart, scenarioLine } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { exampleCharts } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { TEXT, type ScenarioWords } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { example, ran, screenSource } from '../lib/screen.js';

/**
 * The scenario, in the second person (step 6 of the simple version, the owner's words, NEW, approved
 * 2026-11-22), over every chart: one function for the examples and the results, in place of
 * "The scenario:" and "Your scenario:". The age in whole years at the start month, which is the
 * run's own. Its variants: the salary in place of the take-home pay when a salary was entered; "You
 * already salary sacrifice $X a year." after the first sentence when that is not $0; ", and a
 * retirement age of {age}" at the end when one was entered (since step 11 the "and" before the wages
 * goes then, so the sentence has one "and"). Its styling is as it was.
 */
const TAIL = 'You look at putting an extra $20,500 a year before tax toward owning your home, through one trail or the other.';
const RATES = 'The figures assume a loan rate of 5.4%, a super return of 7.5% a year after fees and tax, and wages growing 3.7% a year';
/** With a retirement age, one "and", before it (step 11, the owner, 2026-11-23). */
const RATES_AND_AGE = 'The figures assume a loan rate of 5.4%, a super return of 7.5% a year after fees and tax, wages growing 3.7% a year, and a retirement age of 62';

const base: ScenarioWords = {
	age: 50,
	start: { year: 2026, month: 10 },
	pay: { kind: 'takeHome', amount: 6452.33, frequency: 'monthly' },
	loanBalance: 60_000,
	loanYearsLeft: 12,
	extraPerYear: 20_500,
	loanRate: 0.054,
	superReturn: 0.075,
	wageGrowth: 0.037,
	existingSacrificePerYear: 0,
	retirementAge: null
};
const say = (over: Partial<ScenarioWords>) => TEXT.charts.simple.describe.scenario({ ...base, ...over });

describe('The scenario, in the second person', () => {
	it("the second example, in the owner's words", () => {
		expect(exampleCharts()[1].description.scenario).toBe(
			'You are 50 in October 2026, and your take-home pay is $6,452.33 a month. You owe $60,000 on your home loan, with 12 years left. You look at putting an extra $20,500 a year before tax toward owning your home, through one trail or the other. The figures assume a loan rate of 5.4%, a super return of 7.5% a year after fees and tax, and wages growing 3.7% a year.'
		);
		expect(say({})).toBe(exampleCharts()[1].description.scenario);
	});

	it('the five examples', () => {
		expect(exampleCharts().map((chart) => chart.description.scenario)).toEqual([
			'You are 45 in October 2026, and your take-home pay is $6,452.33 a month. You owe $500,000 on your home loan, with 25 years left. You look at putting an extra $10,000 a year before tax toward owning your home, through one trail or the other. The figures assume a loan rate of 5.4%, a super return of 7.5% a year after fees and tax, and wages growing 3.7% a year.',
			`You are 50 in October 2026, and your take-home pay is $6,452.33 a month. You owe $60,000 on your home loan, with 12 years left. ${TAIL} ${RATES}.`,
			'You are 45 in October 2026, and your take-home pay is $6,452.33 a month. You owe $500,000 on your home loan, with 25 years left. You look at putting an extra $18,000 a year before tax toward owning your home, through one trail or the other. The figures assume a loan rate of 8.0%, a super return of 3.0% a year after fees and tax, and wages growing 3.7% a year.',
			'You are 45 in October 2026, and your take-home pay is $6,452.33 a month. You owe $500,000 on your home loan, with 25 years left. You look at putting an extra $5,000 a year before tax toward owning your home, through one trail or the other. The figures assume a loan rate of 5.4%, a super return of 7.5% a year after fees and tax, and wages growing 3.7% a year.',
			'You are 45 in October 2026, and your take-home pay is $6,452.33 a month. You owe $500,000 on your home loan, with 25 years left. You look at putting an extra $10,000 a year before tax toward owning your home, through one of three trails, one of them with an offset cushion of $50,000. The figures assume a loan rate of 5.4%, a super return of 7.5% a year after fees and tax, and wages growing 3.7% a year.'
		]);
	});

	it('a salary in place of the take-home pay', () => {
		expect(say({ pay: { kind: 'salary', amount: 90_000 } })).toBe(
			`You are 50 in October 2026, and your salary is $90,000 a year before tax. You owe $60,000 on your home loan, with 12 years left. ${TAIL} ${RATES}.`
		);
	});

	it('a fortnightly take-home pay, and 1 year left', () => {
		expect(say({ pay: { kind: 'takeHome', amount: 2977.69, frequency: 'fortnightly' }, loanYearsLeft: 1 })).toBe(
			`You are 50 in October 2026, and your take-home pay is $2,977.69 a fortnight. You owe $60,000 on your home loan, with 1 year left. ${TAIL} ${RATES}.`
		);
	});

	it('salary sacrifice already in place, after the first sentence', () => {
		expect(say({ existingSacrificePerYear: 2_000 })).toBe(
			`You are 50 in October 2026, and your take-home pay is $6,452.33 a month. You already salary sacrifice $2,000 a year. You owe $60,000 on your home loan, with 12 years left. ${TAIL} ${RATES}.`
		);
	});

	it('a retirement age, at the end of the last sentence', () => {
		expect(say({ retirementAge: 62 })).toBe(
			`You are 50 in October 2026, and your take-home pay is $6,452.33 a month. You owe $60,000 on your home loan, with 12 years left. ${TAIL} ${RATES_AND_AGE}.`
		);
	});

	it('all three together, through the results', () => {
		const inputs = { ...example({ age: 50, loanBalance: 60_000, loanYearsLeft: 12, extraPerYear: 20_500, retirementAge: 62, existingSacrificePerYear: 2_000 }), pay: { frequency: 'monthly' as const }, salaryBeforeTax: 90_000 };
		expect(describeChart(ran(inputs).chart, inputs, 'own').scenario).toBe(
			`You are 50 in October 2026, and your salary is $90,000 a year before tax. You already salary sacrifice $2,000 a year. You owe $60,000 on your home loan, with 12 years left. ${TAIL} ${RATES_AND_AGE}.`
		);
	});

	it('the age in whole years at the start month, and the month the run starts in', () => {
		expect(scenarioLine(example({ age: 45.5 })).startsWith('You are 45 in October 2026, ')).toBe(true);
		expect(scenarioLine(example({ age: 45 + 11 / 12 })).startsWith('You are 45 in October 2026, ')).toBe(true);
		expect(scenarioLine({ ...example({ age: 45 }), today: { year: 2027, month: 3 } }).startsWith('You are 45 in March 2027, ')).toBe(true);
	});

	it('one function for the examples and the results: the same inputs read the same', () => {
		for (const inputs of FOUR_EXAMPLES) {
			const own = describeChart(ran(inputs).chart, inputs, 'own').scenario;
			expect(own).toBe(scenarioLine(inputs));
			expect(own).not.toMatch(/^(Your|The) scenario/);
		}
	});

	it('keeps its styling: a paragraph of its own, in semi-bold, on the page and in the results', () => {
		for (const name of ['ExampleCharts.svelte', 'Results.svelte']) {
			const source = screenSource(name);
			expect(source).toMatch(/<p class="tt-scenario" data-line="scenario">\{[a-z.]+\.scenario\}<\/p>/);
			expect(source.replace(/\s+/g, ' ')).toMatch(/\.tt-scenario \{[^}]*font-weight: 600;/);
		}
	});
});
