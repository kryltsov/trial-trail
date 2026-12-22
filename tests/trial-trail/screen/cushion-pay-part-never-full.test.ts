import { describe, it, expect } from 'vitest';
import { payChange } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { charted } from '../lib/chart.js';
import { exampleWith } from '../lib/cushion-screen.js';

/** A cushion not full before point B: up to there the cushion trail does what the offset trail does. */
describe('What it takes out of your pay, with a cushion not full before point B', () => {
	const WORDS = 'Up to point \u25CF B the cushion trail puts the extra amount in the offset, as the offset trail does: the cushion is not full before then.';

	it.each([
		['the fourth example with $100,000, never full', exampleWith(4, { cushion: 100_000 })],
		["the first with $150,000, full in B's own month", exampleWith(1, { cushion: 150_000 })]
	])('%s', (_name, inputs) => {
		const lines = payChange(charted(inputs), inputs);
		expect(lines).toHaveLength(5);
		expect(lines[1]).toBe(WORDS);
	});
});
