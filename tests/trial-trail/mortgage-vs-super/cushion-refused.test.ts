import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { inputs } from '../lib/inputs.js';

/** A cushion under nothing is refused with a code, never wording. 0 is not refused: it means no third trail (`cushion-blank`). */
describe('A cushion of less than zero is refused', () => {
	it.each([-1, -50_000, Infinity, '50000' as unknown as number])('%s', (cushion) => {
		expect(runChart(inputs({ cushion }))).toEqual({ ok: false, problems: [{ code: 'INPUT_OUT_OF_RANGE', field: 'cushion' }] });
	});

	it('one cent is a cushion: it fills in the first month', () => {
		const outcome = runChart(inputs({ cushion: 0.01 }));
		if (!outcome.ok) throw new Error('refused');
		expect(outcome.chart.cushionTrail?.cushionFull).toEqual({ date: { year: 2026, month: 7 }, row: 0 });
	});
});
