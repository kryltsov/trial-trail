import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { aboutThisRun, factsFrom, problemSentences } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { example, GOAL_RUN, ran } from '../lib/screen.js';

/**
 * The engine returns codes and the screen turns each into a sentence. A code with no sentence
 * would reach a visitor as a blank or as the code itself.
 *
 * The codes are read from the engine's own `types.ts`, so a code added there fails this test
 * until its sentence is written.
 *
 * Since step 4 of the simple version (2026-11-19) the engine has nine flag codes: the eight about
 * the comparison, the clearing, the break-even and the months A, B and C went with those parts; the
 * words under the chart say A, B and C.
 */
const TYPES = readFileSync(join(process.cwd(), 'src', 'lib', 'trial-trail', 'mortgage-vs-super', 'types.ts'), 'utf8');

function codesOf(typeName: string): string[] {
	const body = new RegExp(`export type ${typeName} =([^;]+);`).exec(TYPES);
	if (!body) throw new Error(`${typeName} was not found in types.ts`);
	return [...body[1].matchAll(/'([A-Z0-9_]+)'/g)].map((m) => m[1]).sort();
}

describe('Every problem code and every flag code has a sentence', () => {
	const facts = factsFrom();

	it('the engine has four problem codes and nine flag codes', () => {
		expect(codesOf('ProblemCode')).toHaveLength(4);
		expect(codesOf('FlagCode')).toHaveLength(9);
	});

	it('every problem code has a sentence, and no sentence is for a code that does not exist', () => {
		expect(Object.keys(TEXT.problems).sort()).toEqual(codesOf('ProblemCode'));
	});

	it('every flag code has a sentence, and no sentence is for a code that does not exist', () => {
		expect(Object.keys(TEXT.flags).sort()).toEqual(codesOf('FlagCode'));
	});

	it('a figure out of range gets a sentence for each of the engine\'s inputs', () => {
		const fields = ['today', 'pay', 'retirementAge', 'existingSacrificePerYear', 'loanBalance', 'loanYearsLeft', 'extraPerYear', 'cushion', 'loanRate', 'superReturn', 'wageGrowth', 'priceGrowth', 'salaryBeforeTax'];
		expect(Object.keys(TEXT.problems.INPUT_OUT_OF_RANGE).sort()).toEqual([...fields].sort());
		// The month of birth has three sentences of its own, one for each way it can be out of range (step 5k).
		expect(Object.keys(TEXT.birthMonth.refused).sort()).toEqual(['afterToday', 'over', 'under']);
	});

	it('a refused run reads as sentences', () => {
		const inputs = example({ age: 61, loanRate: 2 });
		const outcome = runChart(inputs);
		expect(outcome.ok).toBe(false);
		if (outcome.ok) return;
		const sentences = problemSentences(outcome.problems, inputs, facts);
		expect(sentences).toEqual([
			'With that month and year of birth you reach 60 this month or before it, as a birthday counts from the first of its month. The calculator takes anyone aged 18 to 59 today.',
			'The loan rate has to be from 0% to 100%.'
		]);
		// The other two ways a month of birth is refused, from October 2026.
		const said = (birthMonth: { year: number; month: number }) => {
			const given = example({ birthMonth });
			const refused = runChart(given);
			return refused.ok ? [] : problemSentences(refused.problems, given, facts);
		};
		expect(said({ year: 2008, month: 11 })).toEqual(['With that month and year of birth you are under 18 today. The calculator takes anyone aged 18 to 59 today.']);
		expect(said({ year: 2026, month: 11 })).toEqual(['That month and year of birth is after this month.']);
		expect(said({ year: 1966, month: 10 })).toEqual([sentences[0]]);
	});

	it('a take-home pay no salary gives reads as a sentence', () => {
		expect(TEXT.problems.SALARY_NOT_FOUND(1234.5, 'fortnightly', facts)).toBe(
			"No salary gives a take-home pay of $1,234.50 a fortnight under the ATO's withholding formulas for 2026-27. Check the figure and how often you are paid, or enter your salary before tax yourself."
		);
		expect(TEXT.problems.START_BEFORE_RULES(facts)).toBe("This calculator's rules start on 1 July 2026. It cannot run from a month before that.");
	});

	it('the flags of a real run all come out as sentences', () => {
		const outcome = ran(GOAL_RUN);
		const codes = outcome.flags.map((flag) => flag.code);
		expect(codes).toEqual(['SALARY_BAND', 'CAP_REACHED']);

		const about = aboutThisRun(outcome.flags, outcome.chart, facts);
		expect(about).toHaveLength(2);
		expect(about[0]).toBe('More than one salary gives this take-home pay, from $99,940 to $100,000 a year, because tax is withheld in whole dollars. The calculator used the lowest. If you know your salary, enter it.');
		expect(about[1]).toContain('From 2027-28, the extra amount is more than the room left under the cap');
		expect(about[1]).toContain('In 2027-28 that is $20,063 of the $21,259 asked for.');
	});
});
