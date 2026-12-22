import { describe, it, expect } from 'vitest';
import { exampleCharts } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { FACTS, factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { screenSource } from '../lib/screen.js';

/**
 * "Five examples" (step 4 of the simple version, the owner's drafts of 2026-11-19, NEW; the fifth, with an
 * offset cushion, since): the heading and the paragraphs above the example charts, then the today's-dollars line the examples
 * share (no retirement age, so 67; the baselines' 3.7% and 2.5%). 60 and 65 are read from the rules.
 */
describe('"Five examples": the words above the charts', () => {
	const words = TEXT.charts.simple.describe;

	it('the heading and the seven paragraphs (the shaded years two of their own since step 6, and one on the fifth example)', () => {
		expect(words.heading).toBe('Five examples');
		expect(words.intro(FACTS)).toEqual([
			'Each chart follows one extra amount a year, before tax, down two trails, and in Example 5 down a third, the cushion trail. In the super trail it is salary sacrificed into super. In the offset trail it is taken as pay and put in the mortgage offset. In the cushion trail it goes into the offset until the offset holds the cushion, then into super. Solid lines show what the extra amount has built in each trail. Dashes and dots show what each trail still owes on the loan.',
			'Point ● A is the month the super from the extra amount reaches what the super trail still owes. Point ● B is the month the money in the offset reaches what the offset trail still owes. Point ● C is the month the loan is paid off by its normal repayments alone.',
			'In the offset trail the money in the offset cuts the interest charged, so its loan falls faster and less money is needed to equal it.',
			'The two trails are set side by side at point ● B. Up to point ● B both have taken the same money from pay. From point ● B the extra amount goes into neither trail, and the offset trail is followed no further: its money could pay its loan out. The chart follows what the super trail still owes on to point ● C.',
			'Example 5 has an offset cushion, so its chart has two more marks. The diamond is the month the cushion is full. Point ● D is the month the money in the offset and the super from the extra amount together reach what the cushion trail still owes. The cushion trail is set beside the other two at point ● B: it has taken the same money from pay by then, and its lines stop there too.',
			'The shaded years are 60 to 65. From 60, super can be used on the loan once you stop working in a job. If you retire, or leave one of your jobs, the super built up to that day can be taken, all of it or in parts, then or later. Starting work again does not change that: only what a new job pays into super after that day stays locked, until you leave that job too or turn 65.',
			'If you keep working without leaving a job, super can be drawn only as a transition-to-retirement (TTR) pension: each year at least 4% and at most 10% of its balance. That is why 60 to 65 is shaded: drawn this way, paying off what the super trail still owes can take more than one year. The results count those payments, and give the month the loan would then be paid off. From 65 the limit ends, and super can be taken in any amount, whether you work or not.'
		]);
	});

	it('the shaded years follow the rules', () => {
		const moved = factsFrom({ ...RULES_2026_27, preservationAge: { ...RULES_2026_27.preservationAge, value: 61 }, unrestrictedAccessAge: { ...RULES_2026_27.unrestrictedAccessAge, value: 66 } });
		expect(words.intro(moved)[5]).toContain('The shaded years are 61 to 66');
	});

	it("the examples' today's-dollars line, the same for all five", () => {
		const lines = exampleCharts().map((chart) => chart.description.todaysDollars);
		expect(new Set(lines).size).toBe(1);
		expect(lines[0]).toBe(
			"Amounts are in today's dollars (present values): each is brought back to today at 3.7% a year up to 67, and at 2.5% a year after 67. 67 is the age ASIC's rules use when no retirement age is given."
		);
	});

	it('on the page: the heading, the paragraphs and the line, then each example\'s scenario, what it shows, the chart and its lines', () => {
		const source = screenSource('ExampleCharts.svelte').replace(/\s+/g, ' ');
		const order = ['{words.heading}', 'words.intro(FACTS)', 'charts[0].description.todaysDollars', 'chart.description.scenario', 'chart.description.shows', '<SimpleChart', '<ChartWords'];
		const at = order.map((piece) => source.indexOf(piece));
		expect(at.every((place) => place > 0)).toBe(true);
		expect([...at].sort((x, y) => x - y)).toEqual(at);
	});
});
