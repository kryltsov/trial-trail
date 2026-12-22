import { describe, it, expect } from 'vitest';
import { charted } from '../lib/chart.js';
import { cushionOf, EXAMPLE_SALARY, expectWorked, workOut } from '../lib/cushion.js';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/** Point D can come after point B, and the chart then has none: the third example with a $20,000 cushion. */
describe('Point D after point B, by the separate arithmetic', () => {
	const inputs = exampleWith(3, { cushion: 20_000 });
	const run = charted(inputs);
	const worked = workOut(inputs, EXAMPLE_SALARY, 20_000);

	it('D is in August 2040, after B in February 2040', () => {
		expectWorked(cushionOf(run), worked);
		expect(run.goal!.row).toBe(worked.b);
		expect(worked.goal!).toBeGreaterThan(worked.b!);
		expect(worked.months[worked.goal!].date).toEqual({ year: 2040, month: 8 });
		expect(worked.months[worked.b!].date).toEqual({ year: 2040, month: 2 });
	});

	it('the chart has no D', () => {
		expect(onScreen(inputs).model.markers.map((marker) => marker.letter)).not.toContain('D');
	});
});
