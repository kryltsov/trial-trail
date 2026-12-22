import { describe, it, expect } from 'vitest';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { walkHints } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { headStartCushion } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { aboutThisRun, payChange } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { theWorkedExample } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { paying, PAYING, sentencesOf } from '../lib/cushion-paying.js';
import { exampleWith } from '../lib/cushion-screen.js';
import { LOW_PAY_RUN, ran, stringsIn } from '../lib/screen.js';
import { BARRED, DASHES } from '../lib/words.js';

/**
 * The words around the chart that tell of the third trail: none is a word of advice, none calls a trail
 * safe or wise, none puts the third trail between the other two, and its part on paying off the loan
 * sets no other trail's dates or amounts beside its own (RG 36.24).
 */
describe('The words about the third trail around the page rank nothing', () => {
	const parts = Object.values(PAYING).map((inputs) => paying(inputs));
	const pay = [...Object.values(PAYING), exampleWith(4, { cushion: 100_000 }), { ...LOW_PAY_RUN, cushion: 5_000 }].flatMap((inputs) => {
		const { chart, flags } = ran(inputs);
		return [...payChange(chart, inputs), ...aboutThisRun(flags, chart), headStartCushion(chart) ?? ''];
	});
	const fixed = [
		...TEXT.page.trails.map((trail) => `${trail.lead} ${trail.text}`),
		TEXT.page.trailsBoth,
		...TEXT.page.before.items.map((item) => item.text),
		...TEXT.charts.simple.describe.intro(FACTS),
		...TEXT.walk.steps.chart.description,
		...TEXT.walk.steps.payingOff.description,
		...stringsIn(TEXT.walk.cushionSteps),
		...walkHints(exampleRuns()[4].outcome.chart)!.lines.flatMap((hint) => hint.paragraphs.map((paragraph) => paragraph.text)),
		TEXT.charts.simple.describe.shows(FACTS)[4],
		...TEXT.statements.assumptions.sums(FACTS),
		...TEXT.how.steps(theWorkedExample(), FACTS).map((step) => `${step.lead} ${step.text}`),
		...TEXT.statements.limits.groups(FACTS).flatMap((group) => group.items).map((item) => `${item.title} ${item.text}`)
	];
	const words = [...parts.flatMap(sentencesOf), ...pay, ...fixed];

	it('no word of advice, and none that calls a trail safe or wise', () => {
		for (const text of words) {
			expect(BARRED.exec(text)?.[0], text).toBeUndefined();
			expect(/\b(safe\w*|wise\w*|secure|smart|risky)\b/i.exec(text)?.[0], text).toBeUndefined();
		}
	});

	it('no sentence that names the cushion puts it between the other two', () => {
		const named = words.filter((text) => /cushion/i.test(text));
		expect(named.length).toBeGreaterThan(50);
		for (const text of named) expect(/\b(between|middle|halfway|in-between|compromise|mix|blend)\b/i.exec(text)?.[0], text).toBeUndefined();
	});

	it("the part on paying off its loan names no other trail", () => {
		for (const text of parts.flatMap(sentencesOf)) expect(text).not.toMatch(/super trail|offset trail|point \u25CF [AC]/);
	});

	it('no em dash or en dash', () => {
		for (const text of words) expect(DASHES.test(text), text).toBe(false);
	});
});
