import { describe, it, expect } from 'vitest';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { LINES_ON_STEP, WALK_STEPS, walkBoxes, walkSteps } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { screenSource } from '../lib/screen.js';

/**
 * The walk's steps follow the results' parts in the order the results show them (step 5 of the
 * simple version, 2026-11-22): the scenario line, the chart, A and B, At B and C, the three
 * statements, paying off the super trail's loan (step 17), what it takes out of pay, and "About this
 * run" when it has anything.
 *
 * Two parts are the cushion trail's, its lines and paying off its loan: Example 5 has all ten, and
 * Examples 1 to 4 the eight others. This test pins that: an example that loses a part fails here and
 * goes back to the owner, rather than being papered over.
 */
describe("The walk's steps", () => {
	it('are the ten parts in the results order', () => {
		expect([...WALK_STEPS]).toEqual(['scenario', 'chart', 'marks', 'cushion', 'later', 'statements', 'payingOff', 'payingOffCushion', 'pay', 'about']);
		// The order the calculator draws them in: `head`, then `more`.
		const results = screenSource('Results.svelte');
		const order = ['@render scenarioPart()', '@render chartPart()', '@render linesPart(null)', '@render statementsPart()', '@render payingOffPart()', '@render loanPaidOff(cushionPaying)', '@render payPart()', '@render aboutPart(about)'].map((call) =>
			results.indexOf(call)
		);
		expect(order.every((at) => at > 0)).toBe(true);
		expect([...order].sort((a, b) => a - b)).toEqual(order);
	});

	it("the three lines steps share the lines between them, A and B first, then the cushion's", () => {
		expect(LINES_ON_STEP.marks).toEqual(['A', 'noA', 'B', 'bPaidOff', 'nothing', 'noRoom']);
		expect(LINES_ON_STEP.cushion).toEqual(['cushionFull', 'D', 'noD', 'cushionNotFull', 'cushionFullAtB']);
		expect(LINES_ON_STEP.later).toEqual(['atB', 'C']);
	});

	it("examples 1 to 4 have the eight that are not the cushion trail's, and example 5 all ten", () => {
		const eight = WALK_STEPS.filter((step) => step !== 'cushion' && step !== 'payingOffCushion');
		expect(eight).toHaveLength(8);
		expect(exampleRuns().map((run) => walkSteps(run.outcome))).toEqual([eight, eight, eight, eight, [...WALK_STEPS]]);
	});

	it('every step an example has, has its title and description there', () => {
		for (const { outcome } of exampleRuns()) {
			const boxes = walkBoxes(outcome.chart);
			for (const step of walkSteps(outcome)) {
				expect(boxes[step]!.title.length, step).toBeGreaterThan(0);
				expect(boxes[step]!.description.length, step).toBeGreaterThan(0);
			}
			// And no box for a part it does not have.
			expect(Object.keys(boxes).sort()).toEqual([...walkSteps(outcome)].sort());
		}
	});
});
