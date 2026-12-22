import { describe, it, expect } from 'vitest';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/**
 * A cushion with no extra amount: there is nothing to follow, so the words are the two they were.
 */
describe('A cushion with no extra amount', () => {
	it('the chart shows only the loan, and no line speaks of the cushion', () => {
		const { ids, model } = onScreen(exampleWith(1, { extraPerYear: 0, cushion: 50_000 }));
		expect(ids).toEqual(['nothing', 'C']);
		expect(model.series.map((series) => series.id)).toEqual(['superLoan']);
	});
});
