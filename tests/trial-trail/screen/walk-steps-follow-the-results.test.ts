import { describe, it, expect } from 'vitest';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { LINES_ON_STEP, WALK_STEPS, walkSteps } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { screenSource } from '../lib/screen.js';

/**
 * The walk's steps follow the results' parts in the order the results show them (step 5 of the
 * simple version, 2026-11-22): the scenario line, the chart, A and B, At B and C, the three
 * statements, paying off the super trail's loan (step 17), what it takes out of pay, and "About this
 * run" when it has anything.
 *
 * All four examples have all eight steps today, so the walk needs no words for a step only some
 * examples have. This test pins that: an example that loses a part fails here and goes back to the
 * owner, rather than being papered over.
 */
describe("The walk's steps", () => {
	it('are the eight parts in the results order', () => {
		expect([...WALK_STEPS]).toEqual(['scenario', 'chart', 'marks', 'later', 'statements', 'payingOff', 'pay', 'about']);
		// The order the calculator draws them in: `head`, then `more`.
		const results = screenSource('Results.svelte');
		const order = ['@render scenarioPart()', '@render chartPart()', '@render linesPart(null)', '@render statementsPart()', '@render payingOffPart()', '@render payPart()', '@render aboutPart(about)'].map((call) =>
			results.indexOf(call)
		);
		expect(order.every((at) => at > 0)).toBe(true);
		expect([...order].sort((a, b) => a - b)).toEqual(order);
	});

	it('the two lines steps share the lines between them, A and B first', () => {
		expect(LINES_ON_STEP.marks).toEqual(['A', 'noA', 'B', 'bPaidOff', 'nothing', 'noRoom']);
		expect(LINES_ON_STEP.later).toEqual(['atB', 'C']);
	});

	it('every example has all eight steps', () => {
		for (const run of exampleRuns()) expect(walkSteps(run.outcome)).toEqual([...WALK_STEPS]);
	});

	it('every step has its title and description', () => {
		for (const step of WALK_STEPS) {
			expect(TEXT.walk.steps[step].title.length, step).toBeGreaterThan(0);
			expect(TEXT.walk.steps[step].description.length, step).toBeGreaterThan(0);
		}
	});
});
