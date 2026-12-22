import { describe, it, expect } from 'vitest';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/**
 * A cushion that fills in point B's own month leaves the third trail no line to draw: it is said in one
 * line, and the chart is that of two trails. The first example with $150,000.
 */
describe("A cushion that fills in point B's own month", () => {
	const { model, line, ids } = onScreen(exampleWith(1, { cushion: 150_000 }));

	it('is not drawn', () => {
		const { cushion: _none, ...plain } = exampleWith(1, {});
		expect(model).toEqual(onScreen(plain).model);
	});

	it('one line says so', () => {
		expect(ids).toEqual(['A', 'B', 'cushionFullAtB', 'atB', 'C']);
		expect(line('cushionFullAtB')).toBe('The cushion is full only in the month of point \u25CF B, September 2043. Until then the cushion trail is the same as the offset trail, so it is not drawn.');
	});
});
