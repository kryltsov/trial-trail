import { describe, it, expect } from 'vitest';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { hintParts, partsText, walkHints } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';

/**
 * Each hint sits on words of its own line (step 5 of the simple version, 2026-11-22), and the line
 * reads the same with the hint as without it: the hint's words are a button among the others.
 * Which example has which hint, as step 5's plan listed it:
 * - "reaches" on A and B (A is "No A" in the third example, so only B there);
 * - "Before 60, super generally cannot be used on the loan." on A, in the first two examples (the
 *   fourth's A is after 60);
 * - "Money in the offset can be used on the loan at any time." on B, in all five;
 * - "At B" (since step 6 "At point ● B") and "today's dollars (present values)" in all five.
 * The fifth example has the first's, and none on the cushion's lines.
 */
describe('The hints sit on their own lines', () => {
	const runs = exampleRuns();
	const termsOn = (n: number) => {
		const { inputs, outcome } = runs[n];
		const hints = walkHints(outcome.chart);
		if (!hints) throw new Error('no B');
		const said = describeChart(outcome.chart, inputs, 'own');
		const byLine: Record<string, string[]> = {};
		for (const line of said.lines) {
			const parts = hintParts(
				line.text,
				hints.lines.filter((hint) => hint.lines.includes(line.id))
			);
			expect(partsText(parts)).toBe(line.text);
			byLine[line.id] = parts.flatMap((part) => ('term' in part ? [part.term] : []));
		}
		const dollars = hintParts(said.todaysDollars, [hints.todaysDollars]);
		expect(partsText(dollars)).toBe(said.todaysDollars);
		byLine.todaysDollars = dollars.flatMap((part) => ('term' in part ? [part.term] : []));
		return byLine;
	};
	const B = ['reaches', 'Money in the offset can be used on the loan at any time.'];

	it('the first and second examples: all five', () => {
		for (const n of [0, 1]) {
			expect(termsOn(n)).toEqual({
				A: ['reaches', 'Before 60, super generally cannot be used on the loan.'],
				B,
				atB: ['At point ● B'],
				C: [],
				todaysDollars: ["today's dollars (present values)"]
			});
		}
	});

	it("the fifth example: the first's, and none on the cushion's lines", () => {
		expect(termsOn(4)).toEqual({ ...termsOn(0), cushionFull: [], D: [] });
	});

	it('the third example: no A, so no hint on it', () => {
		expect(termsOn(2)).toEqual({ noA: [], B, atB: ['At point ● B'], C: [], todaysDollars: ["today's dollars (present values)"] });
	});

	it("the fourth example: A after 60, so only \"reaches\" on it", () => {
		expect(termsOn(3)).toEqual({ A: ['reaches'], B, atB: ['At point ● B'], C: [], todaysDollars: ["today's dollars (present values)"] });
	});
});
