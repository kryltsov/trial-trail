import { describe, it, expect } from 'vitest';
import { charted } from '../lib/chart.js';
import { cushionOf, EXAMPLE_SALARY, expectWorked, workOut } from '../lib/cushion.js';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/** Point D before B, with no point A by then: the third example with a $100,000 cushion. */
describe('Point D before point B on a chart with no point A', () => {
	const inputs = exampleWith(3, { cushion: 100_000 });
	const run = charted(inputs);

	it('D in November 2039, B in February 2040', () => {
		expect(cushionOf(run).goal?.date).toEqual({ year: 2039, month: 11 });
		expect(run.goal?.date).toEqual({ year: 2040, month: 2 });
		expectWorked(cushionOf(run), workOut(inputs, EXAMPLE_SALARY, 100_000));
	});

	it('the chart has D, B and C, and says why it has no A', () => {
		const { model, ids } = onScreen(inputs);
		expect(model.markers.map((marker) => marker.letter)).toEqual(['D', 'B', 'C']);
		expect(ids[0]).toBe('noA');
	});
});
