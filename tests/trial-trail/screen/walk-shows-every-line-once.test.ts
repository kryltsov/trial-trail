import { describe, it, expect } from 'vitest';
import { describeChart, type LineId } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { LINES_ON_STEP } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { exampleWith, PAID_OFF_WITH_CUSHION } from '../lib/cushion-screen.js';
import { NO_ROOM_RUN, NOTHING_RUN, ran, screenSource } from '../lib/screen.js';

/**
 * The walk draws the lines under the chart in three lists, with a box between them. Every line a run
 * gives is in one list and one only, and the lists, one after the other, are the results' lines in the
 * results' order. The runs between them give all thirteen kinds of line.
 */
const KINDS: LineId[] = ['A', 'noA', 'B', 'bPaidOff', 'atB', 'C', 'nothing', 'noRoom', 'cushionFull', 'D', 'noD', 'cushionNotFull', 'cushionFullAtB'];
const RUNS = [
	...EXAMPLES,
	PAID_OFF_WITH_CUSHION,
	NOTHING_RUN,
	NO_ROOM_RUN,
	exampleWith(3, { cushion: 20_000 }),
	exampleWith(3, { cushion: 100_000 }),
	exampleWith(4, { cushion: 100_000 }),
	exampleWith(1, { cushion: 150_000 })
];
const linesOf = (inputs: (typeof RUNS)[number]) => describeChart(ran(inputs).chart, inputs, 'own').lines;

describe('The walk shows every line once, in the order of the results', () => {
	/** The lists, in the order the walk draws them. */
	const walk = /\{:else if part === 'walk' && outcome\.ok\}([\s\S]*?)<style>/.exec(screenSource('Results.svelte'))![1];
	const lists = [...walk.matchAll(/\{@render linesPart\('(\w+)'\)\}/g)].map((found) => found[1] as keyof typeof LINES_ON_STEP);

	it('the walk draws each list once', () => {
		expect(lists).toEqual(['marks', 'cushion', 'later']);
		expect([...lists].sort()).toEqual(Object.keys(LINES_ON_STEP).sort());
	});

	it('each kind of line is in one list', () => {
		expect(Object.values(LINES_ON_STEP).flat().sort()).toEqual([...KINDS].sort());
	});

	it('the runs give every kind of line', () => {
		expect([...new Set(RUNS.flatMap(linesOf).map((line) => line.id))].sort()).toEqual([...KINDS].sort());
	});

	it.each(RUNS.map((inputs, n) => [n + 1, inputs] as const))('run %i: the lists are the results\' lines', (_n, inputs) => {
		const lines = linesOf(inputs);
		expect(lists.flatMap((list) => lines.filter((line) => LINES_ON_STEP[list].includes(line.id)))).toEqual(lines);
	});

	it('the cushion\'s list is drawn whenever the run has one of its lines, not only with the third trail', () => {
		expect(walk).toMatch(/\{#if cushionLines\}\s*\{@render note\?\.\('cushion'\)\}\s*\{@render linesPart\('cushion'\)\}\s*\{\/if\}/);
		expect(screenSource('Results.svelte')).toContain('const cushionLines = $derived(described?.lines.some((line) => LINES_ON_STEP.cushion.includes(line.id)) ?? false);');
	});
});
