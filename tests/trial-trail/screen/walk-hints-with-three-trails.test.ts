import { describe, it, expect } from 'vitest';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { walkHints } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';

/**
 * The hints on the fifth example. Two trails have money in the offset at point B, so the hint on
 * today's dollars says whose; the hint on "At point B" says why the third is set beside the other two
 * there. The rest are the other tabs' own, and none sits on a line of the cushion's: its box explains it.
 */
describe('The hints with three trails', () => {
	const { inputs, outcome } = exampleRuns()[4];
	const hints = walkHints(outcome.chart)!;
	const on = (id: string) => hints.lines.filter((hint) => (hint.lines as string[]).includes(id));

	it('"At point B": the two trails\' words, then the cushion trail\'s', () => {
		expect(on('atB').flatMap((hint) => hint.paragraphs.map((paragraph) => paragraph.text))).toEqual([
			TEXT.walk.hints.atB.paragraphs[0].text,
			'The cushion trail is set beside the other two at point ● B: it has taken the same money from pay by then, and its lines stop there too.'
		]);
	});

	it('that sentence is true: the same out of pay up to B in all three', () => {
		const run = outcome.chart;
		for (let row = 0; row <= run.goal!.row; row++) {
			const third = run.cushionTrail!.months[row].outOfPay;
			expect(third).toBeCloseTo(run.months[row].offsetTrail.outOfPay, 6);
			expect(third).toBeCloseTo(run.months[row].superTrail.outOfPay, 6);
		}
	});

	it("today's dollars: whose money it is", () => {
		expect(hints.todaysDollars.paragraphs[0].text).toMatch(
			/ In this example, the \$81,156 the offset trail has in the offset at point ● B is \$150,507 in the dollars of September 2043\.$/
		);
	});

	it('the others are the first example\'s, and none sits on a line of the cushion\'s', () => {
		const first = walkHints(exampleRuns()[0].outcome.chart)!;
		for (const id of ['A', 'B']) expect(on(id)).toEqual(first.lines.filter((hint) => (hint.lines as string[]).includes(id)));
		const ids = describeChart(outcome.chart, inputs, 'own').lines.map((line) => line.id);
		expect(ids).toEqual(expect.arrayContaining(['cushionFull', 'D']));
		for (const id of ['cushionFull', 'D', 'C']) expect(on(id)).toEqual([]);
	});
});
