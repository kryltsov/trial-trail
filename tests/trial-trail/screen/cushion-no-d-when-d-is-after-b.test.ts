import { describe, it, expect } from 'vitest';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/**
 * Point D follows point A's rule: it is drawn only at or before point B. The third example with $20,000
 * gets to its goal month in August 2040, six months after B, so the chart has no D and a line says what
 * the trail has and owes at B.
 */
describe('No point D when it comes after point B', () => {
	const { model, line, ids } = onScreen(exampleWith(3, { cushion: 20_000 }));

	it('the chart draws the third trail and no D', () => {
		expect(model.series.map((series) => series.trail)).toContain('cushion');
		expect(model.markers.map((marker) => marker.letter)).toEqual(['B', 'C']);
	});

	it('the line says so, with the figures at B', () => {
		expect(ids).toEqual(['noA', 'B', 'cushionFull', 'noD', 'atB', 'C']);
		expect(line('noD')).toBe(
			'No point \u25CF D: by point \u25CF B, the money in the offset, $12,284, and the super from the extra amount, $171,967, together have not reached what the cushion trail still owes, $193,158.'
		);
	});
});
