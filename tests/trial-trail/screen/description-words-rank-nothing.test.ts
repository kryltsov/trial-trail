import { describe, it, expect } from 'vitest';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { exampleCharts } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { BARRED, DASHES } from '../lib/words.js';
import { CAPPED_RUN, example, GOAL_RUN, LOW_PAY_RUN, NOTHING_RUN, OFFSET_FIRST_RUN, PAID_OFF_RUN, ran, SHORT_RUN, stringsIn } from '../lib/screen.js';

/**
 * The words under the charts (step 4, NEW) report figures and describe them: none ranks a trail
 * (the plan, section 11, first row; RG 36.24). Besides the barred list, the brief bars "better off",
 * "earlier" and "sooner": A and B are named by their months, never as one before the other in
 * those words. No em or en dash. Read for the four examples and for real runs of every shape.
 */
const ALSO_BARRED = /\b(better off|earlier|sooner)\b/i;
const RUNS = [example(), GOAL_RUN, CAPPED_RUN, SHORT_RUN, LOW_PAY_RUN, PAID_OFF_RUN, NOTHING_RUN, OFFSET_FIRST_RUN, example({ retirementAge: 63 }), example({ superReturn: -0.02 })];

describe('The words under the charts rank nothing', () => {
	const words = [
		...stringsIn(TEXT.charts.simple.describe.intro(FACTS)),
		...stringsIn(TEXT.charts.simple.describe.shows(FACTS)),
		TEXT.charts.simple.describe.heading,
		...exampleCharts().flatMap((chart) => stringsIn(chart.description)),
		...RUNS.flatMap((inputs) => stringsIn(describeChart(ran(inputs).chart, inputs, 'own')))
	];

	it('there are words to read', () => {
		expect(words.length).toBeGreaterThan(60);
	});

	it('no barred word, and none of "better off", "earlier" or "sooner"', () => {
		for (const text of words) {
			expect(BARRED.exec(text)?.[0], text).toBeUndefined();
			expect(ALSO_BARRED.exec(text)?.[0], text).toBeUndefined();
		}
	});

	it('no em dash or en dash', () => {
		for (const text of words) expect(DASHES.test(text), text).toBe(false);
	});

	it('the A and B lines are built alike: the same words around their figures', () => {
		const { lines } = exampleCharts()[0].description;
		const shape = (text: string) => text.replace(/\$\d[\d,]*\d/g, '$').replace(/^Point ● [AB], [A-Za-z]+ \d{4}, at [\w ]+?:/, '');
		const a = shape(lines.find((line) => line.id === 'A')!.text);
		const b = shape(lines.find((line) => line.id === 'B')!.text);
		expect(a.startsWith(' the super from the extra amount, $, reaches what the super trail still owes, $.')).toBe(true);
		expect(b.startsWith(' the money in the offset, $, reaches what the offset trail still owes, $.')).toBe(true);
	});
});
