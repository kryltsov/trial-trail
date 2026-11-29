import { describe, it, expect } from 'vitest';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { walkHints } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { dollars } from '$lib/trial-trail/mortgage-vs-super/screen/format.js';

/**
 * The hint on "today's dollars (present values)" carries each example's own figure (step 5 of the
 * simple version, 2026-11-22): the money in the offset at B, in today's dollars as the B line gives
 * it, and in the dollars of B's month, both read from the run, never typed in. The four, as step 5's
 * plan listed them, are pinned here and checked against the engine.
 */
describe("The today's-dollars hint's figures", () => {
	const expected = [
		{ today: '$81,156', then: '$150,507', month: 'September 2043' },
		{ today: '$39,794', then: '$44,781', month: 'December 2029' },
		{ today: '$126,120', then: '$205,344', month: 'February 2040' },
		{ today: '$44,348', then: '$91,996', month: 'October 2046' }
	];

	it.each(expected.map((figures, n) => [n + 1, figures] as const))('example %i', (n, figures) => {
		const run = exampleRuns()[n - 1].outcome.chart;
		const b = run.goal!;
		const atB = run.months[b.row].offsetTrail.offset;
		expect([dollars(atB.today), dollars(atB.ofTheDay)]).toEqual([figures.today, figures.then]);
		const text = walkHints(run)!.todaysDollars.paragraphs[0].text;
		expect(text).toContain(`In this example, the ${figures.today} in the offset at point ● B is ${figures.then} in the dollars of ${figures.month}.`);
	});
});
