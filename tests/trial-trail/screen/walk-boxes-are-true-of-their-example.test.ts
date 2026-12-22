import { describe, it, expect } from 'vitest';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { cushionDrawn, dDrawn } from '$lib/trial-trail/mortgage-vs-super/screen/drawn.js';
import { walkBoxes, walkSteps } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { screenSource } from '../lib/screen.js';

/** Each tab's boxes say what is true of that tab's own example: whether it has a cushion, and where to see one. */
describe("Each tab's boxes are true of its own example", () => {
	const runs = exampleRuns();
	const wordsOf = (n: number) => {
		const { outcome } = runs[n];
		const boxes = walkBoxes(outcome.chart);
		return walkSteps(outcome).flatMap((step) => boxes[step]!.description).join(' ');
	};

	it.each([1, 2, 3, 4])('example %i has no cushion, and its boxes say so and point to Example 5', (n) => {
		expect(runs[n - 1].inputs.cushion).toBeUndefined();
		expect(cushionDrawn(runs[n - 1].outcome.chart)).toBeNull();
		expect(walkBoxes(runs[n - 1].outcome.chart)).toEqual(TEXT.walk.steps);
		const words = wordsOf(n - 1);
		expect(words).toContain('This example has no offset cushion.');
		expect(words.match(/as in Example 5\./g)).toHaveLength(2);
		expect(words).not.toMatch(/all three trails|just below/);
		expect(walkSteps(runs[n - 1].outcome)).not.toContain('cushion');
		expect(walkSteps(runs[n - 1].outcome)).not.toContain('payingOffCushion');
	});

	it('example 5 has one, and no box of its says otherwise or counts two trails', () => {
		const { chart } = runs[4].outcome;
		expect(cushionDrawn(chart)).not.toBeNull();
		const words = wordsOf(4);
		expect(words).not.toMatch(/no offset cushion|both trails|Example 5/);
		// "In this example it comes after point A and before point B."
		expect(dDrawn(chart)!.row).toBeGreaterThan(chart.superCoversLoan!.row);
		expect(dDrawn(chart)!.row).toBeLessThan(chart.goal!.row);
	});

	it('the drawer draws the boxes of the chosen example', () => {
		expect(screenSource('Explainer.svelte').replace(/\s+/g, ' ')).toContain('{#snippet note(step: WalkStep)} {@const box = runs?.[Number(example)].boxes[step]} {#if box}');
	});
});
