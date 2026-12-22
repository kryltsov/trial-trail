import { describe, it, expect } from 'vitest';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { walkBoxes, walkSteps } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';

/** The boxes on the fifth example's tab, word for word: the ones only it has, and the ones that differ. */
describe("Example 5's boxes in the walk", () => {
	const { outcome } = exampleRuns()[4];
	const boxes = walkBoxes(outcome.chart);
	const others = TEXT.walk.steps;

	it('all ten, in the order of the results', () => {
		expect(walkSteps(outcome).map((step) => boxes[step]!.title)).toEqual([
			'The scenario',
			'The chart',
			'Points ● A and ● B',
			'The cushion full, then point ● D',
			'At point ● B, then point ● C',
			'Three statements with the results',
			'Super toward the loan',
			'Super and the cushion toward the loan',
			'The cost in pay',
			'Notes on this run'
		]);
	});

	it('the scenario: the other tabs\' paragraph, then what is different', () => {
		expect(boxes.scenario!.description).toEqual([...others.scenario.description, 'This example is Example 1 with one more figure, an offset cushion. Nothing else is changed.']);
	});

	it('the chart: three trails, the diamond, then the shaded years as in the other tabs', () => {
		expect(boxes.chart!.description).toEqual([
			'Under it, the chart follows the extra amount down all three trails, month by month, from the start to point ● C. Solid lines show what the extra amount has built in each trail. Dashes and dots show what each trail still owes on the loan.',
			"The diamond is the month the cushion is full. Until then the cushion trail is the same as the offset trail, and one pair of lines shows both. From the diamond the cushion trail has its own two lines, up to point ● B, and its own point ● D. The chart is in today's dollars, so the diamond sits lower than the amount of the cushion, which is the balance in the account.",
			...TEXT.charts.simple.describe.intro(FACTS).slice(-2)
		]);
	});

	it('the cushion full, and point D: what it is, what it is not, and that its place depends on the figures', () => {
		expect(boxes.cushion!.description).toEqual([
			"The next two lines are the cushion trail's. The first, with the diamond as its bullet, gives the month the cushion is full, the age then, and the amount in the offset, in the dollars of that month and in today's dollars. From then on the extra amount goes into super.",
			'Point ● D is the month the money in the offset and the super from the extra amount together reach what the cushion trail still owes. It counts both, because this trail puts the extra amount in both. It is not the month the loan is paid off: paying it off then would use the cushion as well as the super, if the super can be used on the loan then.',
			'Where point ● D falls depends on the figures. In this example it comes after point ● A and before point ● B. With other figures it can come before both of them. It can also come after point ● B, and the chart then has no point ● D.'
		]);
	});

	it('at point B: three trails', () => {
		expect(boxes.later!.description).toEqual([
			'The last two lines: all three trails side by side at point ● B, then point ● C. Point ● C is the month the loan is paid off by its normal repayments alone.'
		]);
	});

	it('the two boxes on paying off', () => {
		expect(boxes.payingOff!.description).toEqual([
			'A part for the super trail, because only super has rules on when and how it can be taken out. From 60, or from the month after point ● A if that comes later, it counts the TTR payments that could pay off what the super trail still owes if you keep working, and gives the month the loan would then be paid off. It also gives the one payment that could do it if you retire or leave a job then. The cushion trail has a part like this of its own, just below.'
		]);
		expect(boxes.payingOffCushion!.description).toEqual([
			"The cushion trail's own part, by the same rules. It opens by saying what point ● D is not: the month the loan is paid off. From 60, or from the month after point ● D if that comes later, it counts the TTR payments that could bring what the cushion trail still owes down to what the offset holds, if you keep working, and gives that month. The cushion stays in the offset until then, and could pay the rest. It also gives the one payment that, with the money in the offset, could pay off the loan if you retire or leave a job then."
		]);
	});

	it('the cost in pay, with the cushion\'s lines', () => {
		expect(boxes.pay!.description).toEqual([
			'The next part of the results: what the extra amount takes out of pay in the super trail, what the offset trail puts in the offset from the same pay, which of those two ways the cushion trail follows before and after its cushion is full, and the loan repayment all three trails make. Its small chart shows what reaches super and the offset from each $1,000, after tax, and the line under it says which row the cushion trail follows.'
		]);
	});

	it('the other three are the other tabs\' own', () => {
		for (const step of ['marks', 'statements', 'about'] as const) expect(boxes[step], step).toBe(others[step]);
	});
});
