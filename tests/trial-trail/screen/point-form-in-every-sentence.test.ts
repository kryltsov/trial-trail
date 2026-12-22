import { describe, it, expect } from 'vitest';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { exampleCharts, exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { walkHints } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { simpleReadoutAt } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { mark, point, points, POINT_DOT, spoken, type PointLetter } from '$lib/trial-trail/mortgage-vs-super/screen/point.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { theWorkedExample } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { exampleWith } from '../lib/cushion-screen.js';
import { example, GOAL_RUN, NO_ROOM_RUN, NOTHING_RUN, OFFSET_FIRST_RUN, PAID_OFF_RUN, ran, stringsIn } from '../lib/screen.js';

/**
 * Wherever the words name a mark on the chart, they read "point ● A" (step 6 of the simple version,
 * the owner, 2026-11-22): "Point" capitalised only at the start of a sentence, and one way to write
 * it, `point.ts`. Checked in every place the owner listed: the "Five examples" paragraphs, "What it
 * shows", every line under every chart (the examples' and the results', in every shape), the hover
 * line, the walk's titles, descriptions and hints, "How this calculator works" and the limitations
 * (and "How the sums are done", which names B and C too).
 *
 * Since the third trail, point D too, in the lines of runs with a cushion.
 *
 * The rule read over all of them: B, C and D never stand alone, every dot is "point ● X", "Point ● X"
 * or "points ● X and ● Y", and A is never named alone (an "A" left is the article: "A person ...").
 */
const DOT = POINT_DOT;
const RUNS = [example(), GOAL_RUN, PAID_OFF_RUN, NOTHING_RUN, NO_ROOM_RUN, OFFSET_FIRST_RUN, example({ superReturn: -0.1, age: 50, loanBalance: 60_000, loanYearsLeft: 12, extraPerYear: 20_500 }),
	// With a cushion: D drawn, no D, never full, and full only in B's month.
	example({ cushion: 50_000 }), exampleWith(3, { cushion: 20_000 }), exampleWith(4, { cushion: 100_000 }), example({ cushion: 150_000 })];

const words = TEXT.charts.simple.describe;
const walk = TEXT.walk;
const hints = exampleRuns().map(({ outcome }) => walkHints(outcome.chart)!);
const limitations = TEXT.statements.limits.groups(FACTS).flatMap((group) => group.items);

const PLACES: Record<string, string[]> = {
	'"Five examples"': words.intro(FACTS),
	'"What it shows"': words.shows(FACTS),
	'the lines under the example charts': exampleCharts().flatMap((chart) => chart.description.lines.map((line) => line.text)),
	'the lines under the results chart': RUNS.flatMap((inputs) => describeChart(ran(inputs).chart, inputs, 'own').lines.map((line) => line.text)),
	'the hover line': ['A', 'B', 'C', 'D'].map((letter) => TEXT.charts.common.atMarker(letter as PointLetter)),
	"the walk's titles and descriptions": stringsIn([walk.steps, walk.cushionSteps]),
	// A hint's words: its term and its box. (Its `lines` are the ids of the lines it sits on, not words.)
	"the walk's hints": [...stringsIn(walk.hints), ...hints.flatMap((hint) => [...hint.lines, hint.todaysDollars].flatMap((one) => [one.term, ...stringsIn(one.paragraphs)]))],
	'"How this calculator works"': TEXT.how.steps(theWorkedExample(), FACTS).map((step) => step.text),
	'the limitations': limitations.flatMap((item) => [item.title, item.text]),
	'"How the sums are done"': TEXT.statements.assumptions.sums(FACTS)
};

describe('Every mark in the words is "point ● A"', () => {
	it('one way to write it', () => {
		expect(DOT).toBe('●');
		expect(mark('A')).toBe(`${DOT} A`);
		expect(point('B')).toBe(`point ${DOT} B`);
		expect(point('C', true)).toBe(`Point ${DOT} C`);
		expect(points('A', 'B', true)).toBe(`Points ${DOT} A and ${DOT} B`);
		expect(spoken(`At point ${DOT} B, then point ${DOT} C.`)).toBe('At point B, then point C.');
	});

	it.each(Object.entries(PLACES))('%s: no letter stands alone, and every dot is a point', (_place, sentences) => {
		expect(sentences.length).toBeGreaterThan(0);
		for (const text of sentences) {
			expect(/(?<!● )\b[BCD]\b/.exec(text)?.[0], text).toBeUndefined();
			expect(/(?<!● )\bA\b(?=[,.:)]| and | is the| comes)/.exec(text)?.[0], text).toBeUndefined();
			// Take out each written point: no dot is left.
			const left = text.replace(/\b[Pp]oints ● [ABCD] and ● [ABCD]\b/g, '').replace(/\b[Pp]oint ● [ABCD]\b/g, '');
			expect(left.includes(DOT), text).toBe(false);
			// "Point" with a capital only at the start of a sentence.
			for (const at of text.matchAll(/Points? ●/g)) expect(at.index === 0 || /[.:] $/.test(text.slice(0, at.index)), text).toBe(true);
		}
	});

	it('the places the owner listed have marks in them', () => {
		for (const [place, sentences] of Object.entries(PLACES)) {
			if (place === '"How the sums are done"' || place === 'the limitations') continue;
			expect(sentences.some((text) => text.includes(DOT)), place).toBe(true);
		}
		expect(limitations.find((item) => item.id === 'extraStops')!.text).toContain(`From the month after point ${DOT} B,`);
		expect(TEXT.statements.assumptions.sums(FACTS).some((text) => text.includes(`(point ${DOT} B)`) && text.includes(`(point ${DOT} C)`))).toBe(true);
	});

	it("the owner's examples, word for word", () => {
		expect(words.intro(FACTS)[1]).toBe(
			`Point ${DOT} A is the month the super from the extra amount reaches what the super trail still owes. Point ${DOT} B is the month the money in the offset reaches what the offset trail still owes. Point ${DOT} C is the month the loan is paid off by its normal repayments alone.`
		);
		const first = exampleCharts()[0].description.lines;
		expect(first[0].text.startsWith(`Point ${DOT} A, August 2041, at 59 and 11 months: the super from `)).toBe(true);
		expect(first[2].text.startsWith(`At point ${DOT} B: the offset trail has $81,156 in the offset`)).toBe(true);
		expect(exampleCharts()[2].description.lines[0].text.startsWith(`No point ${DOT} A: by point ${DOT} B, the super from the extra amount`)).toBe(true);
		expect(walk.steps.marks.title).toBe(`Points ${DOT} A and ${DOT} B`);
		expect(walk.steps.later.title).toBe(`At point ${DOT} B, then point ${DOT} C`);
		expect(walk.hints.atB.term).toBe(`At point ${DOT} B`);
		expect(simpleReadoutAt(exampleCharts()[0].model, 179).endsWith(`This is point ${DOT} A.`)).toBe(true);
	});
});
