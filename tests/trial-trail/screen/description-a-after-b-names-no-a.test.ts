import { describe, it, expect } from 'vitest';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { goalMonthYearsEarly, inputs, run } from '../lib/inputs.js';

/**
 * An edge version of the words (step 4, NEW): A comes after B, so the chart has no A and the words
 * say "No A". The goal-month run at a super return of -10% (`goal-month-years-before-target`):
 * B is August 2029, A October 2032. Wage growth is nil, so today's dollars are dollars of the day.
 * Worked by hand: at B the super from the extra amount is 1,452.08 a month for 38 months, each
 * month first shrinking by 0.9^(1/12) = 0.99126: $47,124.14; the loan with no offset owes
 * $48,084.11, and the offset trail $43,744.76 against $44,143.33 in the offset.
 */
describe('The words when A comes after B', () => {
	const given = inputs(goalMonthYearsEarly({ superReturn: -0.1 }));
	const { chart } = run(goalMonthYearsEarly({ superReturn: -0.1 }));
	const { lines, scenario } = describeChart(chart, given, 'own');

	it('the engine has A after B', () => {
		expect(chart.superCoversLoan?.date).toEqual({ year: 2032, month: 10 });
		expect(chart.goal?.date).toEqual({ year: 2029, month: 8 });
	});

	it('"No A" first, with the two figures at B', () => {
		expect(lines.map((line) => line.id)).toEqual(['noA', 'B', 'atB', 'C']);
		expect(lines[0].text).toBe('No point ● A: by point ● B, the super from the extra amount, $47,124, has not reached what the super trail still owes, $48,084.');
		expect(lines[1].text).toBe(
			'Point ● B, August 2029, at 53 and 2 months: the money in the offset, $44,143, reaches what the offset trail still owes, $43,745. Money in the offset can be used on the loan at any time.'
		);
	});

	it('a loss reads as a loss in the scenario line', () => {
		// Step 11 (the owner, 2026-11-23): "super losing 10.0% a year", was "a super return of a loss of 10.0% a year".
		expect(scenario).toContain('super losing 10.0% a year after fees and tax');
	});
});
