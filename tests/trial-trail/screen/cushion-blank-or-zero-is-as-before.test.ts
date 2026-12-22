import { describe, it, expect } from 'vitest';
import { simpleChartWords, simpleReadoutAt } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { assumptionRows } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { screenSource } from '../lib/screen.js';
import { entryWith, exampleWith, onScreen } from '../lib/cushion-screen.js';

/**
 * With the cushion blank or $0 the chart, its key, its hover line, the words under it and the
 * assumptions table are exactly those of a run that has no cushion at all, and the field does not print.
 */
describe('A cushion left blank, or at $0, changes nothing', () => {
	for (const n of [1, 2, 3, 4] as const) {
		it(`example ${n}: the same chart, key, hover line and words`, () => {
			const { cushion: _none, ...plain } = exampleWith(n, {});
			const before = onScreen(plain);
			const zero = onScreen(exampleWith(n, { cushion: 0 }));
			expect(zero.model).toEqual(before.model);
			expect(zero.said).toEqual(before.said);
			expect(simpleChartWords(zero.model, null)).toEqual(simpleChartWords(before.model, null));
			for (const index of [0, 60, 120, before.model.months]) expect(simpleReadoutAt(zero.model, index)).toBe(simpleReadoutAt(before.model, index));
			// Nothing of the third trail is even named.
			expect(before.model).not.toHaveProperty('cushion');
			expect(before.model.series.map((series) => series.trail)).not.toContain('cushion');
			expect(JSON.stringify([before.said, simpleChartWords(before.model, null)])).not.toMatch(/cushion/i);
		});
	}

	it('the first four examples themselves have no cushion, and the fifth has $50,000', () => {
		expect(exampleRuns().map(({ inputs }) => inputs.cushion)).toEqual([undefined, undefined, undefined, undefined, 50_000]);
	});

	it('the assumptions table has no row for it until it is more than $0', () => {
		const names = (cushion: number | null) => assumptionRows(entryWith(cushion)).map((row) => row.name);
		expect(names(null)).not.toContain('Offset cushion (optional)');
		expect(names(0)).toEqual(names(null));
		expect(names(50_000)).toHaveLength(names(null).length + 1);
		expect(assumptionRows(entryWith(50_000)).find((row) => row.name === 'Offset cushion (optional)')).toEqual({ name: 'Offset cushion (optional)', value: '$50,000', kind: 'Your input' });
	});

	it('the field stays off paper while it is blank or $0', () => {
		expect(screenSource('Field.svelte')).toContain("class:tt-screen={spec.id === 'cushion' && !value}");
	});
});
