import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { inputs } from '../lib/inputs.js';

/**
 * With the cushion blank or 0 there is no third trail, and the result is the two-trail result in every
 * field: no new field appears, not even an empty one. With a cushion, the third trail is added
 * beside the others and moves none of their figures. (That the two-trail figures themselves have
 * not moved is what every other test in this folder checks.)
 */
describe('The cushion is optional', () => {
	const RUNS = [...FOUR_EXAMPLES, inputs(), inputs({ extraPerYear: 0 })];

	it.each(RUNS.map((given, n) => [n, given] as const))('run %i: left out, null, not a number and 0 all mean no third trail', (_n, given) => {
		const without = runChart(given);
		if (!without.ok) throw new Error('refused');
		expect(Object.keys(without.chart)).not.toContain('cushionTrail');
		for (const blank of [undefined, null, NaN, 0]) expect(runChart({ ...given, cushion: blank })).toStrictEqual(without);
	});

	it.each(RUNS.map((given, n) => [n, given] as const))('run %i: a cushion moves no figure of the other two trails, and no flag', (_n, given) => {
		const without = runChart(given);
		const withOne = runChart({ ...given, cushion: 20_000 });
		if (!without.ok || !withOne.ok) throw new Error('refused');
		const { cushionTrail, ...rest } = withOne.chart;
		expect(cushionTrail).toBeDefined();
		expect(rest).toStrictEqual(without.chart);
		expect(withOne.flags).toStrictEqual(without.flags);
	});
});
