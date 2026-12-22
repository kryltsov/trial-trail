import { describe, it, expect } from 'vitest';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { LINES_ON_STEP } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { aboutThisRun, payChange } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { screenSource } from '../lib/screen.js';

/**
 * Each step of the walk shows the part the calculator's results would show for that example, drawn
 * by the same code (step 5 of the simple version, 2026-11-22): `Results.svelte` draws each piece
 * from one snippet, in `head` and `more` for the page and with `part="one"` for the walk, from the
 * same run and the same functions (`describeChart(run, inputs, 'own')`, `payChange`,
 * `aboutThisRun`). So the figures in the walk are the calculator's, and the first example's are
 * pinned here as the plan listed them.
 */
describe("The walk's parts are the calculator's", () => {
	const results = screenSource('Results.svelte');

	it('each piece is one snippet, rendered by the page and by the walk', () => {
		for (const name of ['scenarioPart', 'chartPart', 'linesPart', 'dollarsPart', 'statementsPart', 'payPart', 'aboutPart']) {
			expect(results.match(new RegExp(`\\{#snippet ${name}\\(`, 'g')), name).toHaveLength(1);
			// Once for the page, once for the walk; the lines three times in the walk (A and B, the
			// cushion's, then At B and C, with a box between them), each line still drawn once.
			expect(results.match(new RegExp(`\\{@render ${name}\\(`, 'g')), name).toHaveLength(name === 'linesPart' ? 4 : 2);
		}
		expect(results).toContain("{@render linesPart('marks')}");
		expect(results).toContain("{@render linesPart('cushion')}");
		expect(results).toContain("{@render linesPart('later')}");
		// The cushion trail's part on paying off: the page's own call, made in both.
		expect(results.match(/\{@render loanPaidOff\(cushionPaying\)\}/g)).toHaveLength(2);
		expect(results).toContain("const described = $derived(outcome.ok ? describeChart(outcome.chart, inputs, 'own') : null);");
	});

	it('the walk draws each example from its own run, the run its chart is drawn from', () => {
		const walk = screenSource('Explainer.svelte');
		expect(walk).toContain('<Results part="walk" {note} entered={entry.run.inputs} outcome={entry.run.outcome} hints={entry.hints} />');
		expect(walk).toContain('runs ??= exampleRuns().map(');
		expect(screenSource('example-charts.ts')).toContain('examples ??= exampleRuns().map(');
	});

	it("the three lines steps between them show every line the calculator shows, once, in the calculator's order", () => {
		for (const { inputs, outcome } of exampleRuns()) {
			const lines = describeChart(outcome.chart, inputs, 'own').lines;
			const onSteps = (['marks', 'cushion', 'later'] as const).flatMap((step) => lines.filter((line) => LINES_ON_STEP[step].includes(line.id)));
			expect(onSteps).toEqual(lines);
		}
	});

	it("the first example's figures, as the calculator gives them", () => {
		const { inputs, outcome } = exampleRuns()[0];
		const said = describeChart(outcome.chart, inputs, 'own');
		expect(said.scenario.startsWith('You are 45 in October 2026, and your take-home pay is $6,452.33 a month. You owe $500,000')).toBe(true);
		expect(said.lines.map((line) => line.text)).toEqual([
			'Point ● A, August 2041, at 59 and 11 months: the super from the extra amount, $165,809, reaches what the super trail still owes, $164,728. Before 60, super generally cannot be used on the loan.',
			'Point ● B, September 2043, at 62: the money in the offset, $81,156, reaches what the offset trail still owes, $80,763. Money in the offset can be used on the loan at any time.',
			'At point ● B: the offset trail has $81,156 in the offset and owes $80,763. The super trail has $196,896 in super from the extra amount and owes $127,580.',
			'Point ● C, September 2051, at 70: the loan is paid off by its normal repayments alone.'
		]);
		expect(payChange(outcome.chart, inputs)[3]).toBe('Your minimum loan repayment is $3,040.65 a month, the same in both trails.');
		expect(aboutThisRun(outcome.flags, outcome.chart, FACTS)).toHaveLength(1);
	});

	it('the third example shows "No A" in place of A, and the second two notes in About', () => {
		const [, second, third] = exampleRuns();
		expect(describeChart(third.outcome.chart, third.inputs, 'own').lines.map((line) => line.id)).toEqual(['noA', 'B', 'atB', 'C']);
		expect(aboutThisRun(second.outcome.flags, second.outcome.chart, FACTS)).toHaveLength(2);
	});
});
