import { describe, it, expect } from 'vitest';
import { simpleChartWords } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/**
 * A cushion that is not full by point B: the third trail is the offset trail, so it is not drawn, and
 * the chart and its key are those of two trails. One line says so, with what the offset holds at B in
 * the account and in today's dollars. The fourth example with $100,000.
 */
describe('A cushion that never fills', () => {
	const { model, line, ids } = onScreen(exampleWith(4, { cushion: 100_000 }));
	const { cushion: _none, ...plain } = exampleWith(4, {});
	const before = onScreen(plain);

	it('the chart, its key and its marks are those of two trails', () => {
		expect(model).toEqual(before.model);
		expect(simpleChartWords(model, null)).toEqual(simpleChartWords(before.model, null));
	});

	it('one line says so, and the line at B stays as it was', () => {
		expect(ids).toEqual(['A', 'B', 'cushionNotFull', 'atB', 'C']);
		expect(line('cushionNotFull')).toBe(
			"The cushion is not full by point \u25CF B: the new money in the offset is then $91,996, or $44,348 in today's dollars, of the $100,000 you entered. Up to point \u25CF B the cushion trail is the same as the offset trail, so it is not drawn."
		);
		expect(line('atB')).toBe(before.line('atB'));
	});
});
